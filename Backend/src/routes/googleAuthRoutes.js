import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import pool from '../config/database.js';
import { hashPassword, verifyPassword } from '../config/bootstrapAuth.js';

const router = Router();
const google = new OAuth2Client();
const attempts = new Map();
const attemptWindow = 15 * 60 * 1000;

function fail(status, message, field) {
  throw Object.assign(new Error(message), { status, field });
}

function isStudent(account) {
  return account?.role?.toLowerCase() === 'student' && !account.is_system_admin && !account.password_setup_pending;
}

export async function ensureGoogleIdentitySchema() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS student_google_identities (
      google_subject VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
      account_id INT UNSIGNED NOT NULL UNIQUE,
      FOREIGN KEY (account_id) REFERENCES admin_accounts(id) ON DELETE CASCADE
    )
  `);
}

router.get('/', (_request, response) => {
  response.set('Cache-Control', 'no-store').json({ clientId: process.env.GOOGLE_CLIENT_ID?.trim() || null });
});

router.post('/', async (request, response, next) => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) return response.status(503).json({ message: 'Google sign-in is unavailable.' });
  if (!request.is('application/json')) return response.status(415).json({ message: 'Use JSON to continue with Google.' });

  const now = Date.now();
  if (attempts.size >= 10000) {
    for (const [ip, attempt] of attempts) if (attempt.expires <= now) attempts.delete(ip);
  }
  const previous = attempts.get(request.ip);
  const attempt = previous?.expires > now ? previous : { count: 0, expires: now + attemptWindow };
  if (attempt.count >= 20 || (!previous && attempts.size >= 10000)) {
    return response.status(429).json({ message: 'Too many Google sign-in attempts. Try again later.' });
  }
  attempt.count++;
  attempts.set(request.ip, attempt);

  const { credential, existingPassword } = request.body ?? {};
  if (typeof credential !== 'string' || !credential || credential.length > 8192) {
    return response.status(400).json({ message: 'Google sign-in did not provide a valid credential.' });
  }

  let profile;
  try {
    const ticket = await google.verifyIdToken({ idToken: credential, audience: clientId });
    profile = ticket.getPayload();
  } catch {
    return response.status(401).json({ message: 'Google sign-in could not be verified. Select your Google account again.' });
  }

  const subject = profile?.sub;
  const email = profile?.email?.trim().toLowerCase();
  if (typeof subject !== 'string' || !/^[\x21-\x7e]{1,255}$/.test(subject) || !email || email.length > 255 || !profile.email_verified) {
    return response.status(401).json({ message: 'Choose a Google account with a verified email address.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [linked] = await connection.execute(
      'SELECT a.id, a.email, a.is_system_admin, a.password_setup_pending FROM student_google_identities g JOIN admin_accounts a ON a.id=g.account_id WHERE g.google_subject=? FOR UPDATE',
      [subject],
    );
    let accountId = linked[0]?.id;

    if (accountId) {
      const account = linked[0];
      if (account.is_system_admin || account.password_setup_pending || account.email.toLowerCase() !== email) {
        fail(403, 'Use the regular login for this account.');
      }
    } else {
      const [existing] = await connection.execute(
        'SELECT id, role, is_system_admin, password_setup_pending, password_hash FROM admin_accounts WHERE email=? FOR UPDATE',
        [email],
      );
      const account = existing[0];

      if (account) {
        if (!isStudent(account)) fail(403, 'Use the regular login for this account.');
        const [identities] = await connection.execute('SELECT google_subject FROM student_google_identities WHERE account_id=? FOR UPDATE', [account.id]);
        if (identities.length) fail(409, 'This student account is already linked to a different Google account.');
        if (existingPassword === undefined) fail(409, 'Enter your existing Halsan Academy password to link your Google account.', 'existingPassword');
        if (typeof existingPassword !== 'string' || !existingPassword || existingPassword.length > 1024 || !verifyPassword(existingPassword, account.password_hash)) {
          fail(401, 'Your Halsan Academy password is incorrect.', 'existingPassword');
        }
        accountId = account.id;
      } else {
        const [legacy] = await connection.execute('SELECT id FROM portal_accounts WHERE email=? LIMIT 1', [email]);
        if (legacy.length) fail(409, 'Use the regular login for this account.');
        if (!email.endsWith('@gmail.com') && !profile.hd) {
          fail(403, 'Use a Gmail or Google Workspace account to register with Google.');
        }
        const [roles] = await connection.execute("SELECT name FROM admin_roles WHERE LOWER(name)='student' AND is_system=FALSE LIMIT 1");
        if (!roles.length) fail(503, 'Student registration is currently unavailable.');
        const name = (typeof profile.name === 'string' && profile.name.trim()) || email.split('@')[0];
        const displayName = [...name].slice(0, 100).join('');
        const [created] = await connection.execute(
          'INSERT INTO admin_accounts(name,email,password_hash,role,is_system_admin) VALUES(?,?,?,?,FALSE)',
          [displayName, email, hashPassword(randomBytes(32).toString('hex')), roles[0].name],
        );
        accountId = created.insertId;
        await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)', [displayName, email]);
      }

      await connection.execute('INSERT INTO student_google_identities(google_subject,account_id) VALUES(?,?)', [subject, accountId]);
    }

    const token = randomBytes(32).toString('hex');
    await connection.execute(
      "INSERT INTO portal_sessions(token_hash,account_type,account_id,expires_at) VALUES(?,'admin',?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))",
      [createHash('sha256').update(token).digest('hex'), accountId],
    );
    await connection.commit();
    attempts.delete(request.ip);
    response.set('Cache-Control', 'no-store').json({ token });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY' || error.code === 'ER_LOCK_DEADLOCK') {
      return response.status(409).json({ message: 'Another sign-in updated this account. Select your Google account again.' });
    }
    if (error.status) return response.status(error.status).json({ message: error.message, field: error.field });
    next(error);
  } finally {
    connection?.release();
  }
});

export default router;
