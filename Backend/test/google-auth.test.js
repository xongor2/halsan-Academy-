import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { OAuth2Client } from 'google-auth-library';
import app from '../src/app.js';
import { hashPassword } from '../src/config/bootstrapAuth.js';
import pool from '../src/config/database.js';

test('Google creates and links student accounts while preserving account boundaries', async (t) => {
  const priorClientId = process.env.GOOGLE_CLIENT_ID;
  const clientId = 'local-test.apps.googleusercontent.com';
  process.env.GOOGLE_CLIENT_ID = clientId;
  t.after(() => {
    if (priorClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = priorClientId;
  });

  const existingPassword = 'LocalExample$1';
  const student = { id: 2, email: 'student@gmail.com', role: 'Student', is_system_admin: 0, password_setup_pending: 0, password_hash: hashPassword(existingPassword) };
  const admin = { id: 1, role: 'Super Admin', is_system_admin: 1, password_setup_pending: 0 };
  const accounts = new Map([['student@gmail.com', student], ['owner@gmail.com', admin]]);
  const linked = new Map();
  const sessionOwners = [];

  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async ({ idToken, audience }) => {
    assert.equal(audience, clientId);
    if (idToken === 'invalid') throw new Error('Rejected');
    const email = idToken.split(':')[0] + '@gmail.com';
    return { getPayload: () => ({ sub: idToken, email, email_verified: true, name: 'Test Student' }) };
  });

  t.mock.method(pool, 'getConnection', async () => ({
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release() {},
    async execute(sql, params = []) {
      if (sql.includes('WHERE g.google_subject=?')) {
        const account = linked.get(params[0]);
        return [account ? [account] : []];
      }
      if (sql.includes('FROM admin_accounts WHERE email=?')) {
        const account = accounts.get(params[0]);
        return [account ? [account] : []];
      }
      if (sql.includes('FROM student_google_identities WHERE account_id=?')) {
        return [[...linked].filter(([, account]) => account.id === params[0]).map(([google_subject]) => ({ google_subject }))];
      }
      if (sql.includes('FROM portal_accounts')) return [[]];
      if (sql.includes('FROM admin_roles')) return [[{ name: 'Student' }]];
      if (sql.startsWith('INSERT INTO admin_accounts')) {
        accounts.set(params[1], { id: 3, email: params[1], role: params[3], is_system_admin: 0, password_setup_pending: 0 });
        return [{ insertId: 3 }];
      }
      if (sql.startsWith('INSERT IGNORE INTO users')) return [{}];
      if (sql.startsWith('INSERT INTO student_google_identities')) {
        linked.set(params[0], [...accounts.values()].find(account => account.id === params[1]));
        return [{}];
      }
      if (sql.startsWith('INSERT INTO portal_sessions')) {
        assert.match(params[0], /^[a-f0-9]{64}$/);
        sessionOwners.push(params[1]);
        return [{}];
      }
      assert.fail('Unexpected SQL: ' + sql);
    },
  }));

  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/settings/auth/google';
  const signIn = (credential, password) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential, existingPassword: password }),
  });

  assert.deepEqual(await (await fetch(url)).json(), { clientId });
  assert.equal((await signIn('invalid')).status, 401);
  assert.equal((await signIn('owner:main')).status, 403);

  const linkRequired = await signIn('student:first');
  assert.equal(linkRequired.status, 409);
  assert.equal((await linkRequired.json()).field, 'existingPassword');
  assert.equal((await signIn('student:first', 'incorrect')).status, 401);
  assert.equal((await signIn('student:first', existingPassword)).status, 200);
  assert.equal((await signIn('student:first')).status, 200);
  assert.equal((await signIn('student:other', existingPassword)).status, 409);

  const registered = await signIn('new:student');
  assert.equal(registered.status, 200);
  assert.match((await registered.json()).token, /^[a-f0-9]{64}$/);
  assert.deepEqual(sessionOwners, [2, 2, 3]);

  const promoted = accounts.get('new@gmail.com');
  promoted.role = 'Admin';
  assert.equal((await signIn('new:student')).status, 200);
  assert.equal((await signIn('new:unlinked')).status, 403);
  assert.equal(sessionOwners.at(-1), promoted.id);

  promoted.is_system_admin = 1;
  assert.equal((await signIn('new:student')).status, 403);
  promoted.is_system_admin = 0;
  promoted.password_setup_pending = 1;
  assert.equal((await signIn('new:student')).status, 403);
  promoted.password_setup_pending = 0;
  promoted.email = 'updated@gmail.com';
  assert.equal((await signIn('new:student')).status, 403);
});
