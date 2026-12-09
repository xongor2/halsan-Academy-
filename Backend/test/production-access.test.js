import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';

test('database management endpoints require a session', async () => {
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const [url, method] of [['/api/users','GET'], ['/api/admins','POST'], ['/api/admin/roles','GET'], ['/api/admin/roles','POST'], ['/api/admin/individual-courses','GET'], ['/api/admin/individual-course-categories','POST']]) {
      const response = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, ...(method !== 'GET' ? { body: '{}' } : {}) });
      assert.equal(response.status, 401, url);
    }
    const unknown = await fetch(base + '/api/unknown');
    assert.equal(unknown.status, 404);
    assert.match(unknown.headers.get('content-type'), /json/);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
