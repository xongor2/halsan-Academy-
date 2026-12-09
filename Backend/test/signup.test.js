import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
import { createHash } from 'node:crypto';
import { firstAllowedPage } from '../../Frontend/src/services/pageAccess.js';

test('public signup assigns the stored Student role and ignores injected privileges', async () => {
  const original = pool.getConnection;
  let roleAvailable = true;
  let inserted;
  let committed = 0;
  let rolledBack = 0;
  let sessionHash;
  pool.getConnection = async () => ({
    beginTransaction: async () => {}, commit: async () => { committed++; }, rollback: async () => { rolledBack++; }, release: () => {},
    execute: async (sql, params) => {
      if (sql.includes('FROM admin_roles')) return [roleAvailable ? [{ name: 'Student' }] : []];
      if (sql.includes('FROM portal_accounts')) return [[]];
      if (sql.includes('INSERT INTO admin_accounts')) { inserted = { sql, params }; return [{ insertId: 7 }]; }
      if (sql.includes('INSERT IGNORE INTO users')) return [{ insertId: 8 }];
      if (sql.includes('INSERT INTO portal_sessions')) { sessionHash = params[0]; assert.equal(params[1], 7); return [{ affectedRows: 1 }]; }
      if (sql.includes('FROM admin_role_pages')) return [[{ page_key: 'my-courses' }, { page_key: 'profile' }]];
      throw new Error('Unexpected query');
    },
  });
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/auth/signup';
  const body = { firstName: 'Amina', lastName: 'Hassan', email: 'AMINA@example.com', password: 'Example-Test-123', role: 'Super Admin', is_system_admin: true, pages: ['roles'] };
  try {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal(response.status, 201);
    const data = await response.json();
    assert.equal(data.user.role, 'Student');
    assert.equal(data.user.is_system_admin, false);
    assert.match(data.token, /^[a-f0-9]{64}$/);
    assert.equal(sessionHash, createHash('sha256').update(data.token).digest('hex'));
    assert.notEqual(sessionHash, data.token);
    assert.deepEqual(data.account.page_permissions, ['my-courses', 'profile']);
    assert.equal(firstAllowedPage(data.account), '/student/dashboard');
    assert.equal(inserted.params[3], 'Student');
    assert.match(inserted.sql, /FALSE/);
    assert.notEqual(inserted.params[2], body.password);
    assert.equal(committed, 1);
    roleAvailable = false;
    const unavailable = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal(unavailable.status, 503);
    assert.equal(committed, 1);
    assert.equal(rolledBack, 1);
  } finally {
    pool.getConnection = original;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
