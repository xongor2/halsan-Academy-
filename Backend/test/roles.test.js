import assert from 'node:assert/strict';
import test from 'node:test';
import { validateRole } from '../src/routes/roleRoutes.js';
test('roles accept only selected known pages and deduplicate grants', () => {
  assert.deepEqual(validateRole({ name: ' Registrar ', pages: ['users','users','profile'] }), { name: 'Registrar', pages: ['users','profile'] });
  for (const body of [{}, { name: ' ' }, { name: '<script>', pages: ['users'] }, { name: 'x'.repeat(51), pages: ['users'] }, { name: 'Registrar', pages: [] }, { name: 'Registrar', pages: ['unknown'] }]) assert.throws(() => validateRole(body), { status: 400 });
});
