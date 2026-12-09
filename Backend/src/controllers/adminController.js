import { randomBytes } from 'node:crypto';
import { invitationEmailConfigured, sendPasswordInvitation, sendRoleChangeNotice } from '../services/invitationMail.js';
import { invitationHash } from '../routes/passwordSetupRoutes.js';
import { validateSignup } from '../routes/signupRoutes.js';
import pool from '../config/database.js';
import { hashPassword, verifyPassword } from '../config/bootstrapAuth.js';

const strongPassword = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

export async function getAdmins(_request, response, next) {
  try {
    const [users] = await pool.execute(
      `SELECT a.id, a.name, a.email, a.role, a.is_system_admin, a.created_at, p.image AS avatar
       FROM admin_accounts a
       LEFT JOIN account_profile_images p ON p.account_id = a.id
       ORDER BY a.is_system_admin DESC, a.created_at DESC`,
    );
    response.json({ users });
  } catch (error) {
    next(error);
  }
}

export async function userCreationOptions(_req, res) {
  const [roles] = await pool.execute('SELECT id,name FROM admin_roles WHERE is_system=FALSE ORDER BY name');
  res.json({ roles, emailConfigured: invitationEmailConfigured() });
}

export async function createAdmin(request, response, next) {
  let connection;
  try {
    const mode = request.body.passwordMode;
    if (!['manual','invite'].includes(mode)) return response.status(400).json({ message: 'Choose a password setup option.' });
    if (mode === 'invite' && !invitationEmailConfigured()) return response.status(503).json({ message: 'Outgoing email is not configured. Choose Set password now or ask the administrator to configure email.' });
    const { name, email, password } = validateSignup({ ...request.body, password: mode === 'invite' ? randomBytes(32).toString('hex') + 'Aa1!' : request.body.password });
    const roleId = Number(request.body.roleId);
    if (!Number.isSafeInteger(roleId) || roleId < 1) return response.status(400).json({ message: 'Select a role.' });
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [roles] = await connection.execute('SELECT name FROM admin_roles WHERE id=? AND is_system=FALSE FOR UPDATE', [roleId]);
    if (!roles.length) throw Object.assign(new Error('Select an available custom role.'), { status: 400 });
    const [existing] = await connection.execute('SELECT id FROM portal_accounts WHERE email=? LIMIT 1', [email]);
    if (existing.length) throw Object.assign(new Error('That email is already registered.'), { status: 409 });
    const [result] = await connection.execute(`INSERT INTO admin_accounts(name,email,password_hash,role,is_system_admin,password_setup_pending)
      VALUES(?,?,?,?,FALSE,?)`, [name, email, hashPassword(password), roles[0].name, mode === 'invite']);
    if (roles[0].name.toLowerCase() === 'student') await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)', [name,email]);
    const token = mode === 'invite' ? randomBytes(32).toString('hex') : null;
    if (token) await connection.execute('INSERT INTO admin_password_setups(token_hash,admin_id,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 24 HOUR))', [invitationHash(token),result.insertId]);
    await connection.commit();
    connection.release(); connection = null;
    let emailSent = false;
    if (token) {
      try { await sendPasswordInvitation(email, token); emailSent = true; }
      catch { /* The account remains pending; the admin can resend the invitation. */ }
    }
    return response.status(201).json({
      message: mode === 'manual' ? 'User created successfully.' : emailSent ? 'User created. Password setup invitation sent.' : 'User created, but the invitation could not be sent. Use Resend invitation to try again.',
      emailSent, user: { id: result.insertId, name, email, role: roles[0].name, is_system_admin: false, password_setup_pending: mode === 'invite' },
    });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ message: 'That email is already registered.' });
    next(error);
  } finally { connection?.release(); }
}

export async function resendInvitation(req, res, next) {
  let connection;
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid user.' });
    if (!invitationEmailConfigured()) return res.status(503).json({ message: 'Outgoing email is not configured.' });
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [users] = await connection.execute('SELECT email FROM admin_accounts WHERE id=? AND is_system_admin=FALSE AND password_setup_pending=TRUE FOR UPDATE', [id]);
    if (!users.length) throw Object.assign(new Error('This user does not have a pending invitation.'), { status: 400 });
    const [recent] = await connection.execute('SELECT 1 FROM admin_password_setups WHERE admin_id=? AND created_at>DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 MINUTE) LIMIT 1', [id]);
    if (recent.length) throw Object.assign(new Error('Please wait a minute before resending.'), { status: 429 });
    const token = randomBytes(32).toString('hex');
    await connection.execute('DELETE FROM admin_password_setups WHERE admin_id=?', [id]);
    await connection.execute('INSERT INTO admin_password_setups(token_hash,admin_id,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 24 HOUR))', [invitationHash(token),id]);
    await connection.commit(); connection.release(); connection = null;
    try { await sendPasswordInvitation(users[0].email, token); }
    catch { return res.status(502).json({ message: 'The email could not be sent. Check outgoing email settings and try again.' }); }
    res.json({ message: 'Password setup invitation sent.' });
  } catch (error) { if (connection) await connection.rollback(); next(error); }
  finally { connection?.release(); }
}

export async function updateAdmin(request, response, next) {
  let connection;
  try {
    const id = Number(request.params.id);
    const name = request.body.name?.trim();
    const email = request.body.email?.trim().toLowerCase();
    const role = request.body.role?.trim() || 'Administrator';

    if (!Number.isInteger(id) || !name || !email) {
      return response.status(400).json({ message: 'Valid user, name, and email are required.' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [roles] = await connection.execute('SELECT name FROM admin_roles WHERE name=? AND is_system=FALSE FOR UPDATE', [role]);
    const [accounts] = await connection.execute(
      'SELECT role, is_system_admin FROM admin_accounts WHERE id = ? FOR UPDATE',
      [id],
    );
    const account = accounts[0];
    if (!account) throw Object.assign(new Error('User not found.'), { status: 404 });
    if (account.is_system_admin) throw Object.assign(new Error('The Main Admin cannot be changed.'), { status: 403 });
    if (!roles.length) throw Object.assign(new Error('Select an available custom role.'), { status: 400 });

    const newRole = roles[0].name;
    await connection.execute(
      'UPDATE admin_accounts SET name = ?, email = ?, role = ? WHERE id = ?',
      [name, email, newRole, id],
    );
    await connection.commit();
    connection.release();
    connection = null;

    if (account.role.toLowerCase() === newRole.toLowerCase()) {
      return response.json({ message: 'User updated successfully.' });
    }

    try {
      await sendRoleChangeNotice({ email, name, previousRole: account.role, role: newRole });
      return response.json({ message: 'User role updated and notification email sent.' });
    } catch {
      return response.json({ message: 'User role updated, but we could not send the notification email.' });
    }
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ message: 'That email is already registered.' });
    }
    if (error.status) return response.status(error.status).json({ message: error.message });
    return next(error);
  } finally { connection?.release(); }
}

export async function deleteAdmin(request, response, next) {
  try {
    const id = Number(request.params.id);
    if (!Number.isInteger(id)) return response.status(400).json({ message: 'A valid user is required.' });

    const [accounts] = await pool.execute(
      'SELECT is_system_admin FROM admin_accounts WHERE id = ? LIMIT 1',
      [id],
    );
    if (accounts.length === 0) return response.status(404).json({ message: 'User not found.' });
    if (accounts[0].is_system_admin) return response.status(403).json({ message: 'The Main Admin cannot be deleted.' });

    await pool.execute('DELETE FROM admin_accounts WHERE id = ?', [id]);
    return response.json({ message: 'User deleted successfully.' });
  } catch (error) {
    return next(error);
  }
}

export async function changeAdminPassword(request, response, next) {
  try {
    const id = Number(request.params.id);
    const currentPassword = request.body.currentPassword;
    const newPassword = request.body.newPassword;

    if (!Number.isInteger(id) || !currentPassword || !newPassword) {
      return response.status(400).json({ message: 'Current password and new password are required.' });
    }
    if (!strongPassword.test(newPassword)) {
      return response.status(400).json({ message: 'The new password does not meet the security requirements.' });
    }
    if (currentPassword === newPassword) {
      return response.status(400).json({ message: 'The new password must be different from the current password.' });
    }

    const [accounts] = await pool.execute(
      'SELECT password_hash FROM admin_accounts WHERE id = ? LIMIT 1',
      [id],
    );
    if (accounts.length === 0) return response.status(404).json({ message: 'User not found.' });
    if (!verifyPassword(currentPassword, accounts[0].password_hash)) {
      return response.status(403).json({ message: 'The current password is incorrect.' });
    }

    await pool.execute(
      'UPDATE admin_accounts SET password_hash = ? WHERE id = ?',
      [hashPassword(newPassword), id],
    );

    return response.json({ message: 'Password updated successfully.' });
  } catch (error) {
    return next(error);
  }
}
