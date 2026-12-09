import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';

test('student listing excludes other roles, paginates at 50 and enforces page access', async () => {
  const original = pool.execute;
  let allowed = true;
  let students = Array.from({ length: 51 }, (_, index) => ({ id: index + 1, name: 'Student ' + index, email: `student${index}@example.test`, role: 'Student' }));
  const others = [{ id: 100, role: 'Admin' }, { id: 101, role: 'Teacher' }];
  pool.execute = async (sql, params = []) => {
    if (sql.includes('portal_sessions')) return [[{ account_type: 'admin', account_id: 1 }]];
    if (sql.includes('WHERE id=?')) return [[{ id: 1, role: 'Registrar', is_system_admin: 0 }]];
    if (sql.includes('admin_permissions')) return [[]];
    if (sql.includes('JOIN admin_roles')) return [allowed ? [{ page_key: 'istudents' }] : []];
    assert.match(sql, /WHERE LOWER\(role\)='student'/);
    let rows = [...students, ...others].filter(row => row.role === 'Student');
    if (params.length) { assert.deepEqual(params, ['%Student 1%', '%Student 1%']); rows = rows.filter(row => row.name.includes('Student 1')); }
    if (sql.includes('COUNT(*)')) return [[{ total: rows.length }]];
    assert.match(sql, /ORDER BY created_at DESC,id DESC LIMIT 50 OFFSET \d+$/);
    const offset = Number(sql.match(/OFFSET (\d+)$/)[1]);
    return [rows.slice(offset, offset + 50)];
  };
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/admin/students';
  const headers = { Authorization: 'Bearer test-students' };
  try {
    assert.equal((await fetch(base)).status, 401);
    const first = await (await fetch(base, { headers })).json();
    assert.equal(first.total, 51); assert.equal(first.students.length, 50); assert.equal(first.totalPages, 2);
    assert.ok(first.students.every(row => row.role === 'Student'));
    const second = await (await fetch(base + '?page=2', { headers })).json();
    assert.equal(second.students.length, 1); assert.equal(second.students[0].id, 51);
    assert.equal(second.pageSize, 50);
    const oversized = await (await fetch(base + '?page=999', { headers })).json();
    assert.equal(oversized.page, 2);
    assert.equal((await fetch(base + '?page=0', { headers })).status, 400);
    assert.equal((await fetch(base + '?page=1%20OR%201=1', { headers })).status, 400);
    const searched = await (await fetch(base + '?search=Student%201', { headers })).json();
    assert.equal(searched.total, 11); assert.equal(searched.totalPages, 1);
    students[50].role = 'Teacher';
    const changed = await (await fetch(base, { headers })).json();
    assert.equal(changed.total, 50); assert.equal(changed.totalPages, 1);
    students = [];
    const empty = await (await fetch(base, { headers })).json();
    assert.equal(empty.total, 0); assert.deepEqual(empty.students, []);
    allowed = false;
    assert.equal((await fetch(base, { headers })).status, 403);
  } finally {
    pool.execute = original;
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});
