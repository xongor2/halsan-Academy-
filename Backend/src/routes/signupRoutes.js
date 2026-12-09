import { Router } from 'express';
import pool from '../config/database.js';
import { hashPassword } from '../config/bootstrapAuth.js';
import { createHash, randomBytes } from 'node:crypto';
import { invitationEmailConfigured, sendSignupVerification } from '../services/invitationMail.js';

const digest = token => createHash('sha256').update(token).digest('hex');
const studentRoleQuery = "SELECT name FROM admin_roles WHERE LOWER(name)='student' AND is_system=FALSE LIMIT 1";

export async function ensureSignupVerificationSchema() {
  await pool.execute(`CREATE TABLE IF NOT EXISTS pending_student_signups (
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX pending_signup_expiry (expires_at)
  )`);
}

export function validateSignup(body) {
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  if (!firstName || !lastName || (firstName + ' ' + lastName).length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255)
    throw Object.assign(new Error('Enter your first name, last name and a valid email address.'), { status: 400 });
  if (typeof password !== 'string' || password.length > 128 || !/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/.test(password))
    throw Object.assign(new Error('Password does not meet the security requirements.'), { status: 400 });
  return { name: firstName + ' ' + lastName, email, password };
}

const router = Router();
const attempts = new Map();
router.post('/', async (req, res, next) => {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.expires < now) attempts.delete(key);
  const attempt = attempts.get(req.ip) || { count: 0, expires: now + 15 * 60 * 1000 };
  if (attempt.count >= 20 || attempts.size > 10000) return res.status(429).json({ message: 'Too many registration attempts. Please try again later.' });
  attempt.count++; attempts.set(req.ip, attempt);
  try {
    const { name, email, password } = validateSignup(req.body);
    if (!invitationEmailConfigured()) return res.status(503).json({ message: 'Verification email is temporarily unavailable.' });
    const [roles] = await pool.execute(studentRoleQuery);
    if (!roles.length) return res.status(503).json({ message: 'Student registration is currently unavailable.' });
    const [existing] = await pool.execute(
      'SELECT id FROM admin_accounts WHERE email=? UNION ALL SELECT id FROM portal_accounts WHERE email=? LIMIT 1', [email, email],
    );
    if (existing.length) return res.status(409).json({ message: 'That email is already registered.' });
    const token = randomBytes(32).toString('hex');
    const tokenHash = digest(token);
    await pool.execute('DELETE FROM pending_student_signups WHERE expires_at<=UTC_TIMESTAMP()');
    await pool.execute(
      'INSERT INTO pending_student_signups (token_hash,name,email,password_hash,expires_at) VALUES (?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 24 HOUR))',
      [tokenHash, name, email, hashPassword(password)],
    );
    try {
      await sendSignupVerification(email, token, req.body.firstName.trim());
    } catch {
      // The SMTP server may have accepted the message before the connection failed.
      return res.status(502).json({ message: 'We could not confirm delivery. Check your inbox or try registering again.' });
    }
    return res.status(202).json({ message: 'Check your email for the link to verify your account and open your dashboard.' });
  } catch (error) {
    next(error);
  }
});

router.post('/verify', async (req, res, next) => {
  const { token } = req.body ?? {};
  const invalidMessage = 'This verification link is invalid, expired, or already used.';
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ message: invalidMessage });
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const tokenHash = digest(token);
    const [pending] = await connection.execute(
      'SELECT name,email,password_hash FROM pending_student_signups WHERE token_hash=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE', [tokenHash],
    );
    if (!pending.length) throw Object.assign(new Error(invalidMessage), { status: 400 });
    const { name, email, password_hash: passwordHash } = pending[0];
    const [roles] = await connection.execute(studentRoleQuery);
    if (!roles.length) throw Object.assign(new Error('Student registration is currently unavailable.'), { status: 503 });
    const [existing] = await connection.execute('SELECT id FROM portal_accounts WHERE email=? LIMIT 1', [email]);
    if (existing.length) throw Object.assign(new Error('That email is already registered.'), { status: 409 });
    const [result] = await connection.execute('INSERT INTO admin_accounts(name,email,password_hash,role,is_system_admin) VALUES(?,?,?,?,FALSE)', [name, email, passwordHash, roles[0].name]);
    await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)', [name, email]);
    const sessionToken = randomBytes(32).toString('hex');
    await connection.execute("INSERT INTO portal_sessions(token_hash,account_type,account_id,expires_at) VALUES(?,'admin',?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))", [digest(sessionToken), result.insertId]);
    await connection.execute('DELETE FROM pending_student_signups WHERE token_hash=?', [tokenHash]);
    await connection.commit();
    res.set('Cache-Control', 'no-store').json({ token: sessionToken });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That email is already registered.' });
    if (error.status) return res.status(error.status).json({ message: error.message });
    next(error);
  } finally { connection?.release(); }
});
export default router;
