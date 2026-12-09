import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';

test('role actions preserve system roles and assigned users and atomically update grants', async () => {
  const originalExecute = pool.execute;
  const originalConnection = pool.getConnection;
  let system = false, inUse = false;
  let queries = [];
  pool.execute = async sql => {
    if (sql.includes('portal_sessions')) return [[{ account_type: 'admin', account_id: 1 }]];
    if (sql.includes('admin_accounts')) return [[{ id: 1, is_system_admin: 1 }]];
    if (sql.includes('admin_permissions')) return [[]];
    throw new Error('Unexpected query');
  };
  pool.getConnection = async () => ({
    beginTransaction: async () => {}, release: () => {},
    commit: async () => { queries.push(['COMMIT']); }, rollback: async () => { queries.push(['ROLLBACK']); },
    execute: async (sql, params) => {
      queries.push([sql, params]);
      if (sql.includes('FROM admin_roles')) return [[{ id: 2, name: 'Student', is_system: system }]];
      if (sql.includes('SELECT id FROM admin_accounts')) return [inUse ? [{ id: 7 }] : []];
      return [{ affectedRows: 1 }];
    },
  });
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/admin/roles/2';
  const request = method => fetch(url, { method, headers: { Authorization: 'Bearer action-test', 'Content-Type': 'application/json' }, ...(method === 'PUT' ? { body: JSON.stringify({ name: 'Learner', pages: ['profile'] }) } : {}) });
  try {
    assert.equal((await request('PUT')).status, 200);
    assert.ok(queries.some(([sql, params]) => sql.startsWith('UPDATE admin_accounts') && params[0] === 'Learner' && params[1] === 'Student'));
    assert.ok(queries.some(([sql, params]) => sql.startsWith('INSERT INTO admin_role_pages') && params[1] === 'profile'));
    assert.equal(queries.at(-1)[0], 'COMMIT');
    system = true; queries = [];
    assert.equal((await request('PUT')).status, 403);
    assert.equal((await request('DELETE')).status, 403);
    assert.ok(!queries.some(([sql]) => sql.startsWith('UPDATE') || sql.startsWith('DELETE')));
    system = false; inUse = true; queries = [];
    assert.equal((await request('DELETE')).status, 409);
    assert.equal(queries.at(-1)[0], 'ROLLBACK');
    inUse = false; queries = [];
    assert.equal((await request('DELETE')).status, 200);
    assert.ok(queries.some(([sql]) => sql.startsWith('DELETE FROM admin_roles')));
    assert.equal(queries.at(-1)[0], 'COMMIT');
  } finally {
    pool.execute = originalExecute; pool.getConnection = originalConnection;
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});
