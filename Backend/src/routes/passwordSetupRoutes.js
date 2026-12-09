import { Router } from 'express';
import { createHash } from 'node:crypto';
import pool from '../config/database.js';
import { hashPassword } from '../config/bootstrapAuth.js';

export async function ensurePasswordSetupSchema() {
  await pool.execute(`CREATE TABLE IF NOT EXISTS admin_password_setups (
    token_hash CHAR(64) PRIMARY KEY, admin_id INT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL, used_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(admin_id) REFERENCES admin_accounts(id) ON DELETE CASCADE,
    INDEX(admin_id)
  )`);
}
export const invitationHash = token => createHash('sha256').update(token).digest('hex');
const router = Router();
const attempts = new Map();
router.post('/', async (req, res, next) => {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.expires < now) attempts.delete(key);
  const attempt = attempts.get(req.ip) || { count: 0, expires: now + 900000 };
  if (attempt.count >= 20 || attempts.size > 10000) return res.status(429).json({ message: 'Too many attempts. Please try again later.' });
  attempt.count++; attempts.set(req.ip, attempt);
  const { token, password } = req.body;
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ message: 'This password link is invalid or has expired.' });
  if (typeof password !== 'string' || password.length > 128 || !/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/.test(password)) return res.status(400).json({ message: 'Use at least 8 characters, including an uppercase letter, a number and a symbol.' });
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [tokens] = await connection.execute(`SELECT t.admin_id FROM admin_password_setups t JOIN admin_accounts a ON a.id=t.admin_id
      WHERE t.token_hash=? AND t.used_at IS NULL AND t.expires_at>UTC_TIMESTAMP() AND a.password_setup_pending=TRUE AND a.is_system_admin=FALSE FOR UPDATE`, [invitationHash(token)]);
    if (!tokens.length) throw Object.assign(new Error('This password link is invalid or has expired.'), { status: 400 });
    const id = tokens[0].admin_id;
    await connection.execute('UPDATE admin_accounts SET password_hash=?,password_setup_pending=FALSE WHERE id=?', [hashPassword(password), id]);
    await connection.execute('UPDATE admin_password_setups SET used_at=UTC_TIMESTAMP() WHERE admin_id=? AND used_at IS NULL', [id]);
    await connection.execute("DELETE FROM portal_sessions WHERE account_type='admin' AND account_id=?", [id]);
    await connection.commit();
    attempts.delete(req.ip);
    res.json({ message: 'Your password is ready. You can now log in.' });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally { connection?.release(); }
});
export default router;
