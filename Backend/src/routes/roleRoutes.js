import { Router } from 'express';
import pool from '../config/database.js';
import { superAdminAccess, pageAccess } from '../middleware/adminAccess.js';
import { pageSections, pageKeys } from '../config/adminPages.js';

export async function ensureRoleSchema() {
  await pool.execute(`CREATE TABLE IF NOT EXISTS admin_roles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(500) NOT NULL DEFAULT '',
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.execute(`CREATE TABLE IF NOT EXISTS admin_role_pages (
    role_id INT UNSIGNED NOT NULL, page_key VARCHAR(80) NOT NULL,
    PRIMARY KEY(role_id,page_key), FOREIGN KEY(role_id) REFERENCES admin_roles(id) ON DELETE CASCADE
  )`);
  await pool.execute(`INSERT IGNORE INTO admin_roles(name,is_system)
    SELECT role, MAX(is_system_admin) FROM admin_accounts GROUP BY role`);
}

export function validateRole(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 50 || /[<>\x00-\x1f]/.test(name))
    throw Object.assign(new Error('Enter a role name of 1–50 characters.'), { status: 400 });
  if (!Array.isArray(body.pages) || !body.pages.length || body.pages.some(key => !pageKeys.includes(key)))
    throw Object.assign(new Error('Select at least one valid page.'), { status: 400 });
  return { name, pages: [...new Set(body.pages)] };
}

const router = Router();
router.get('/', ...pageAccess('roles'), async (_req, res) => {
  const [roles] = await pool.execute(`SELECT r.*, (SELECT COUNT(*) FROM admin_accounts a WHERE a.role=r.name) AS user_count
    FROM admin_roles r ORDER BY r.is_system DESC,r.created_at DESC,r.id DESC`);
  const [grants] = await pool.execute('SELECT role_id,page_key FROM admin_role_pages');
  res.json({ roles: roles.map(role => ({ ...role, pages: role.is_system ? pageKeys : grants.filter(row => row.role_id === role.id).map(row => row.page_key).filter(key => pageKeys.includes(key)) })), sections: pageSections });
});
router.post('/', ...superAdminAccess, async (req, res, next) => {
  let connection;
  try {
    const { name, pages } = validateRole(req.body);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.execute('INSERT INTO admin_roles(name) VALUES(?)', [name]);
    for (const key of pages) await connection.execute('INSERT INTO admin_role_pages(role_id,page_key) VALUES(?,?)', [result.insertId, key]);
    await connection.commit();
    res.status(201).json({ id: result.insertId, message: 'Role created successfully.' });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A role with this name already exists.' });
    next(error);
  } finally { connection?.release(); }
});
router.put('/:id', ...superAdminAccess, async (req, res, next) => {
  let connection;
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid role.' });
    const { name, pages } = validateRole(req.body);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [roles] = await connection.execute('SELECT * FROM admin_roles WHERE id=? FOR UPDATE', [id]);
    if (!roles.length) throw Object.assign(new Error('Role not found.'), { status: 404 });
    if (roles[0].is_system) throw Object.assign(new Error('The system role cannot be edited.'), { status: 403 });
    await connection.execute('UPDATE admin_roles SET name=? WHERE id=?', [name, id]);
    await connection.execute('UPDATE admin_accounts SET role=? WHERE role=? AND is_system_admin=FALSE', [name, roles[0].name]);
    await connection.execute('DELETE FROM admin_role_pages WHERE role_id=?', [id]);
    for (const key of pages) await connection.execute('INSERT INTO admin_role_pages(role_id,page_key) VALUES(?,?)', [id, key]);
    await connection.commit();
    res.json({ message: 'Role updated successfully.' });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A role with this name already exists.' });
    next(error);
  } finally { connection?.release(); }
});

router.delete('/:id', ...superAdminAccess, async (req, res, next) => {
  let connection;
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid role.' });
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [roles] = await connection.execute('SELECT * FROM admin_roles WHERE id=? FOR UPDATE', [id]);
    if (!roles.length) throw Object.assign(new Error('Role not found.'), { status: 404 });
    if (roles[0].is_system) throw Object.assign(new Error('The system role cannot be deleted.'), { status: 403 });
    const [users] = await connection.execute('SELECT id FROM admin_accounts WHERE role=? FOR UPDATE', [roles[0].name]);
    if (users.length) throw Object.assign(new Error('Reassign the users in this role before deleting it.'), { status: 409 });
    await connection.execute('DELETE FROM admin_roles WHERE id=?', [id]);
    await connection.commit();
    res.json({ message: 'Role deleted successfully.' });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally { connection?.release(); }
});
export default router;
