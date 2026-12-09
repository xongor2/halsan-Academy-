import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
import { allowedPage, firstAllowedPage } from '../../Frontend/src/services/pageAccess.js';
import { pageSections } from '../src/config/adminPages.js';

test('role grants enforce API access and sidebar/direct-route access consistently', async () => {
  let grants = ['profile'];
  const original = pool.execute;
  pool.execute = async sql => {
    if (sql.includes('portal_sessions')) return [[{ account_type: 'admin', account_id: 9 }]];
    if (sql.includes('WHERE id=?')) return [[{ id: 9, role: 'Registrar', is_system_admin: 0 }]];
    if (sql.includes('admin_permissions')) return [[]];
    if (sql.includes('JOIN admin_roles')) return [grants.map(page_key => ({ page_key }))];
    if (sql.includes('FROM admin_accounts ORDER')) return [[]];
    throw new Error('Unapproved data access');
  };
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const headers = { Authorization: 'Bearer role-test', 'Content-Type': 'application/json' };
  try {
    assert.equal((await fetch(base + '/api/admins', { headers })).status, 403);
    assert.equal((await fetch(base + '/api/alumni/no-access', { method: 'PUT', headers, body: '{}' })).status, 404);
    grants = ['users'];
    assert.equal((await fetch(base + '/api/admins', { headers })).status, 200);
    assert.equal((await fetch(base + '/api/admin/roles', { method: 'POST', headers, body: '{}' })).status, 403);
    const account = { page_permissions: ['allumni','news','profile'], page_sections: pageSections };
    assert.equal(allowedPage(account, '/admin/dashboard'), false);
    assert.equal(allowedPage(account, '/admin/news/new'), true);
    assert.equal(firstAllowedPage(account), '/admin/news');
  } finally {
    pool.execute = original;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
