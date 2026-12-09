import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';

test('public catalog exposes only published public metadata and protects images', async () => {
  const original = pool.execute;
  pool.execute = async (sql, params) => {
    assert.match(sql, /status='published' AND (?:c\.)?visibility='public'/);
    if (sql.includes('feature_image_mime')) return [params[0] === '1' ? [{ feature_image: Buffer.from('image'), feature_image_mime: 'image/png' }] : []];
    assert.doesNotMatch(sql, /i\.content|email|password|SELECT \*/i);
    return [[{ id: 1, title: 'Public course', price: '49.00', hasImage: 1 }]];
  };
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api/courses`;
  try {
    const response = await fetch(base); assert.equal(response.status, 200);
    const { courses } = await response.json();
    assert.equal(courses[0].price, 49); assert.equal(courses[0].imageUrl, '/courses/1/image');
    assert.equal((await fetch(base + '/1/image')).headers.get('content-type'), 'image/png');
    assert.equal((await fetch(base + '/2/image')).status, 404);
    assert.equal((await fetch(base + '/invalid/image')).status, 404);
  } finally { pool.execute = original; server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
