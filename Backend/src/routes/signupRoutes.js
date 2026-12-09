import { Router } from 'express';
import pool from '../config/database.js';
import { hashPassword } from '../config/bootstrapAuth.js';
import { createHash, randomBytes } from 'node:crypto';
import { pageSections } from '../config/adminPages.js';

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
  let connection;
  try {
    const { name, email, password } = validateSignup(req.body);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    // The browser cannot choose the role or the system-admin flag.
    const [roles] = await connection.execute("SELECT name FROM admin_roles WHERE LOWER(name)='student' AND is_system=FALSE LIMIT 1");
    if (!roles.length) throw Object.assign(new Error('Student registration is not configured. Please contact halsan Academy support.'), { status: 503 });
    const [existing] = await connection.execute('SELECT id FROM portal_accounts WHERE email=? LIMIT 1', [email]);
    if (existing.length) throw Object.assign(new Error('That email is already registered.'), { status: 409 });
    const [result] = await connection.execute('INSERT INTO admin_accounts(name,email,password_hash,role,is_system_admin) VALUES(?,?,?,?,FALSE)', [name, email, hashPassword(password), roles[0].name]);
    await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)', [name, email]);
    const token = randomBytes(32).toString('hex');
    await connection.execute("INSERT INTO portal_sessions(token_hash,account_type,account_id,expires_at) VALUES(?,'admin',?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))", [createHash('sha256').update(token).digest('hex'), result.insertId]);
    const [grants] = await connection.execute('SELECT p.page_key FROM admin_role_pages p JOIN admin_roles r ON r.id=p.role_id WHERE r.name=?', [roles[0].name]);
    await connection.commit();
    attempts.delete(req.ip);
    res.status(201).json({ message: 'Student account created successfully.', token,
      account: { id: result.insertId, name, email, type: 'admin', role: roles[0].name, is_system_admin: false, page_permissions: grants.map(row => row.page_key), page_sections: pageSections },
      user: { id: result.insertId, name, email, role: roles[0].name, is_system_admin: false } });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That email is already registered.' });
    next(error);
  } finally { connection?.release(); }
});
export default router;
