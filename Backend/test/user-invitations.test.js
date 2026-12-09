import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import nodemailer from 'nodemailer';
import app from '../src/app.js';
import pool from '../src/config/database.js';
import { invitationHash } from '../src/routes/passwordSetupRoutes.js';
import { verifyPassword } from '../src/config/bootstrapAuth.js';

test('new users receive the selected role; email tokens are hashed, expire and are single-use', async () => {
  const originalExecute = pool.execute, originalConnection = pool.getConnection, originalTransport = nodemailer.createTransport;
  const env = { SMTP_HOST: 'smtp.example.test', SMTP_PORT: '465', SMTP_USER: 'sender@example.test', SMTP_PASSWORD: 'test-only', SMTP_FROM: 'sender@example.test', APP_URL: 'https://learning.example.test' };
  const oldEnv = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  Object.assign(process.env, env);
  let inserted, storedHash, emailText, used = false, expired = false, configured = true;
  pool.execute = async sql => {
    if (sql.includes('portal_sessions')) return [[{ account_type: 'admin', account_id: 1 }]];
    if (sql.includes('WHERE id=?')) return [[{ id: 1, is_system_admin: 1 }]];
    if (sql.includes('admin_permissions')) return [[]];
    throw new Error('Unexpected nontransactional query');
  };
  pool.getConnection = async () => ({
    beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release: () => {},
    execute: async (sql, params) => {
      if (sql.includes('FROM admin_roles')) return [[{ name: 'Student' }]];
      if (sql.includes('FROM portal_accounts')) return [[]];
      if (sql.includes('INSERT INTO admin_accounts')) { inserted = { sql, params }; return [{ insertId: 7 }]; }
      if (sql.includes('INSERT IGNORE INTO users')) return [{ insertId: 8 }];
      if (sql.includes('INSERT INTO admin_password_setups')) { storedHash = params[0]; return [{ affectedRows: 1 }]; }
      if (sql.includes('SELECT t.admin_id')) { assert.match(sql, /expires_at>UTC_TIMESTAMP/); return [!used && !expired && params[0] === storedHash ? [{ admin_id: 7 }] : []]; }
      if (sql.includes('UPDATE admin_accounts SET password_hash')) { assert.ok(verifyPassword('New-password-123', params[0])); return [{ affectedRows: 1 }]; }
      if (sql.includes('UPDATE admin_password_setups')) { used = true; return [{ affectedRows: 1 }]; }
      if (sql.includes('DELETE FROM portal_sessions')) return [{ affectedRows: 0 }];
      throw new Error('Unexpected transactional query');
    },
  });
  nodemailer.createTransport = () => ({ sendMail: async data => { emailText = data.text; return { accepted: ['user@example.test'] }; } });
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const create = mode => fetch(base + '/api/admins', { method: 'POST', headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' }, body: JSON.stringify({ firstName: 'Test', lastName: 'User', email: 'user@example.test', roleId: 2, role: 'Super Admin', is_system_admin: true, passwordMode: mode, password: 'Manual-password-123' }) });
  try {
    assert.equal((await create('manual')).status, 201);
    assert.equal(inserted.params[3], 'Student');
    assert.equal(inserted.params[4], false);
    assert.ok(verifyPassword('Manual-password-123', inserted.params[2]));
    const invitation = await create('invite');
    assert.equal(invitation.status, 201);
    const result = await invitation.json();
    assert.equal(result.emailSent, true);
    assert.equal(inserted.params[4], true);
    const token = emailText.match(/#token=([a-f0-9]{64})/)[1];
    assert.equal(storedHash, invitationHash(token));
    assert.ok(!JSON.stringify(result).includes(token));
    const setPassword = () => fetch(base + '/api/auth/set-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password: 'New-password-123' }) });
    expired = true; assert.equal((await setPassword()).status, 400);
    expired = false; assert.equal((await setPassword()).status, 200);
    assert.equal((await setPassword()).status, 400);
    delete process.env.SMTP_HOST;
    assert.equal((await create('invite')).status, 503);
  } finally {
    pool.execute = originalExecute; pool.getConnection = originalConnection; nodemailer.createTransport = originalTransport;
    for (const [key, value] of Object.entries(oldEnv)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});
