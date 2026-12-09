import { Router } from 'express';
import pool from '../config/database.js';
import { pageAccess } from '../middleware/adminAccess.js';

const router = Router();
router.get('/', ...pageAccess('istudents'), async (req, res) => {
  const rawPage = req.query.page ?? '1';
  const search = req.query.search ?? '';
  if (typeof rawPage !== 'string' || !/^[1-9]\d{0,6}$/.test(rawPage) || typeof search !== 'string' || search.length > 100)
    return res.status(400).json({ message: 'Invalid page or search query.' });
  const query = search.trim();
  const pattern = '%' + query.replace(/[!%_]/g, character => '!' + character) + '%';
  const where = "LOWER(role)='student'" + (query ? " AND (name LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!')" : '');
  const params = query ? [pattern, pattern] : [];
  const [[count]] = await pool.execute('SELECT COUNT(*) AS total FROM admin_accounts WHERE ' + where, params);
  const total = Number(count.total);
  const pageSize = 50;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Number(rawPage), totalPages);
  const offset = (page - 1) * pageSize;
  const [students] = await pool.execute(`SELECT id,name,email,role,password_setup_pending,created_at
    FROM admin_accounts WHERE ${where} ORDER BY created_at DESC,id DESC LIMIT 50 OFFSET ${offset}`, params);
  res.json({ students, total, page, pageSize, totalPages });
});
router.patch('/:id', ...pageAccess('istudents'), async (req, res, next) => {
  const id = Number(req.params.id);
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!Number.isSafeInteger(id) || id < 1 || !name || name.length > 100 || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ message: 'Enter a valid name and email address.' });
  let connection;
  try {
    connection = await pool.getConnection(); await connection.beginTransaction();
    const [students] = await connection.execute("SELECT id,email FROM admin_accounts WHERE id=? AND LOWER(role)='student' AND is_system_admin=FALSE FOR UPDATE", [id]);
    if (!students.length) throw Object.assign(new Error('Student not found.'), { status: 404 });
    const [other] = await connection.execute('SELECT id FROM portal_accounts WHERE email=? LIMIT 1', [email]);
    if (other.length) throw Object.assign(new Error('That email is already registered.'), { status: 409 });
    await connection.execute('UPDATE admin_accounts SET name=?,email=? WHERE id=?', [name,email,id]);
    await connection.execute('UPDATE users SET name=?,email=? WHERE email=?', [name,email,students[0].email]);
    if (email !== students[0].email) {
      await connection.execute("DELETE FROM portal_sessions WHERE account_type='admin' AND account_id=?", [id]);
      await connection.execute('DELETE FROM admin_password_setups WHERE admin_id=?', [id]);
    }
    await connection.commit(); res.json({ message: 'Student updated successfully.' });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'That email is already registered.' });
    next(error);
  } finally { connection?.release(); }
});
router.delete('/:id', ...pageAccess('istudents'), async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid student.' });
  if (id === req.account.id) return res.status(403).json({ message: 'You cannot delete your own account.' });
  let connection;
  try {
    connection = await pool.getConnection(); await connection.beginTransaction();
    const [students] = await connection.execute("SELECT id,email FROM admin_accounts WHERE id=? AND LOWER(role)='student' AND is_system_admin=FALSE FOR UPDATE", [id]);
    if (!students.length) throw Object.assign(new Error('Student not found.'), { status: 404 });
    await connection.execute("DELETE FROM portal_sessions WHERE account_type='admin' AND account_id=?", [id]);
    await connection.execute('DELETE FROM admin_accounts WHERE id=?', [id]);
    await connection.execute('DELETE FROM users WHERE email=?', [students[0].email]);
    await connection.commit(); res.json({ message: 'Student deleted successfully.' });
  } catch (error) { if (connection) await connection.rollback(); next(error); }
  finally { connection?.release(); }
});
export default router;
