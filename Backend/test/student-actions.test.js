import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';

test('student actions keep the role fixed, synchronize student data and reject other roles', async () => {
  const originalExecute = pool.execute, originalConnection = pool.getConnection;
  let exists = true;
  let operations = [];
  pool.execute = async sql => {
    if (sql.includes('portal_sessions')) return [[{ account_type: 'admin', account_id: 1 }]];
    if (sql.includes('WHERE id=?')) return [[{ id: 1, is_system_admin: 1 }]];
    if (sql.includes('admin_permissions')) return [[]];
    throw new Error('Unexpected query');
  };
  pool.getConnection = async () => ({
    beginTransaction: async () => {}, release: () => {}, commit: async () => operations.push(['COMMIT']), rollback: async () => operations.push(['ROLLBACK']),
    execute: async (sql, params) => {
      operations.push([sql, params]);
      if (sql.startsWith('SELECT id,email FROM admin_accounts')) {
        assert.match(sql, /LOWER\(role\)='student' AND is_system_admin=FALSE FOR UPDATE/);
        return [exists ? [{ id: 2, email: 'old@example.test' }] : []];
      }
      if (sql.includes('FROM portal_accounts')) return [[]];
      return [{ affectedRows: 1 }];
    },
  });
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/admin/students/';
  const headers = { Authorization: 'Bearer action-test', 'Content-Type': 'application/json' };
  const update = () => fetch(base + '2', { method: 'PATCH', headers, body: JSON.stringify({ name: 'Updated Student', email: 'new@example.test', role: 'Super Admin' }) });
  try {
    assert.equal((await fetch(base + '2', { method: 'DELETE' })).status, 401);
    assert.equal((await update()).status, 200);
    assert.ok(operations.some(([sql, params]) => sql === 'UPDATE users SET name=?,email=? WHERE email=?' && params[2] === 'old@example.test'));
    assert.ok(!operations.some(([sql]) => sql.includes('SET role')));
    assert.ok(operations.some(([sql]) => sql.includes('DELETE FROM portal_sessions')));
    assert.equal(operations.at(-1)[0], 'COMMIT');
    operations = []; exists = false;
    assert.equal((await update()).status, 404);
    assert.equal((await fetch(base + '2', { method: 'DELETE', headers })).status, 404);
    assert.ok(!operations.some(([sql]) => /^(UPDATE|DELETE)/.test(sql)));
    exists = true; operations = [];
    assert.equal((await fetch(base + '1', { method: 'DELETE', headers })).status, 403);
    assert.equal((await fetch(base + '2', { method: 'DELETE', headers })).status, 200);
    assert.ok(operations.some(([sql]) => sql === 'DELETE FROM users WHERE email=?'));
    assert.equal(operations.at(-1)[0], 'COMMIT');
  } finally {
    pool.execute = originalExecute; pool.getConnection = originalConnection;
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});
