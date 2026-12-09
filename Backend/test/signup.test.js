import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import nodemailer from 'nodemailer';
import app from '../src/app.js';
import pool from '../src/config/database.js';

test('public signup creates a Student session only after email verification', async t => {
  const config = { SMTP_HOST: 'mail.example.com', SMTP_USER: 'info@halsanacademy.com', SMTP_PASSWORD: 'mock', SMTP_FROM: 'info@halsanacademy.com', APP_URL: 'https://halsanacademy.com' };
  const previous = Object.fromEntries(Object.keys(config).map(key => [key, process.env[key]]));
  Object.assign(process.env, config);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  let sent;
  let pending;
  let sessionHash;
  let registered;
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async message => {
      sent = message;
      return { accepted: [message.to] };
    },
  }));
  t.mock.method(pool, 'execute', async (sql, params) => {
    if (sql.includes('FROM admin_roles')) return [[{ name: 'Student' }]];
    if (sql.includes('UNION ALL')) return [[]];
    if (sql.startsWith('DELETE FROM pending_student_signups')) return [{}];
    if (sql.startsWith('INSERT INTO pending_student_signups')) {
      const [token_hash, name, email, password_hash] = params;
      pending = { token_hash, name, email, password_hash };
      return [{}];
    }
    assert.fail(sql);
  });
  t.mock.method(pool, 'getConnection', async () => ({
    async beginTransaction() {},
    async commit() {},
    async rollback() {},
    release() {},
    async execute(sql, params) {
      if (sql.startsWith('SELECT name,email,password_hash FROM pending_student_signups')) {
        return [pending?.token_hash === params[0] ? [pending] : []];
      }
      if (sql.includes('FROM admin_roles')) return [[{ name: 'Student' }]];
      if (sql.includes('FROM portal_accounts')) return [[]];
      if (sql.startsWith('INSERT INTO admin_accounts')) {
        registered = params;
        assert.match(sql, /FALSE/);
        return [{ insertId: 7 }];
      }
      if (sql.startsWith('INSERT IGNORE INTO users')) return [{}];
      if (sql.startsWith('INSERT INTO portal_sessions')) {
        assert.equal(params[1], 7);
        sessionHash = params[0];
        return [{}];
      }
      if (sql.startsWith('DELETE FROM pending_student_signups')) {
        assert.equal(params[0], pending.token_hash);
        pending = undefined;
        return [{}];
      }
      assert.fail(sql);
    },
  }));

  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/auth/signup';
  const post = (path, body) => fetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  const password = 'Example-Test-123';
  const signup = await post('', { firstName: 'Amina', lastName: 'Hassan', email: 'AMINA@example.com', password, role: 'Super Admin', is_system_admin: true });
  assert.equal(signup.status, 202);
  assert.equal((await signup.json()).token, undefined);
  assert.equal(registered, undefined);
  assert.equal(sent.from, 'Halsan Academy <info@halsanacademy.com>');
  assert.equal(sent.to, 'amina@example.com');
  const token = sent.text.match(/https:\/\/halsanacademy\.com\/verify-email#token=([a-f0-9]{64})/)[1];
  assert.equal(pending.token_hash, createHash('sha256').update(token).digest('hex'));
  assert.notEqual(pending.password_hash, password);

  assert.equal((await post('/verify', { token: 'a'.repeat(64) })).status, 400);
  const verified = await post('/verify', { token });
  assert.equal(verified.status, 200);
  assert.equal(registered[3], 'Student');
  assert.equal(sessionHash, createHash('sha256').update((await verified.json()).token).digest('hex'));
  assert.equal((await post('/verify', { token })).status, 400);
});
