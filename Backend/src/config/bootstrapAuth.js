import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import pool from './database.js';

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, encodedHash) {
  const [algorithm, salt, expectedHex] = String(encodedHash || '').split('$');
  if (algorithm !== 'scrypt' || !salt || !expectedHex) return false;
  if (!/^[a-f0-9]{128}$/i.test(expectedHex) || !/^[a-f0-9]{32}$/i.test(salt)) return false;

  const expected = Buffer.from(expectedHex, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function bootstrapMainAdmin() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS admin_accounts (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'Main Admin',
      is_system_admin BOOLEAN NOT NULL DEFAULT FALSE,
      password_setup_pending BOOLEAN NOT NULL DEFAULT FALSE,
      system_admin_guard TINYINT
        GENERATED ALWAYS AS (CASE WHEN is_system_admin = TRUE THEN 1 ELSE NULL END) STORED,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY one_system_admin (system_admin_guard)
    )
  `);

  const [pendingColumn] = await pool.execute("SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='admin_accounts' AND COLUMN_NAME='password_setup_pending'");
  if (!pendingColumn.length) await pool.execute('ALTER TABLE admin_accounts ADD COLUMN password_setup_pending BOOLEAN NOT NULL DEFAULT FALSE');

  await pool.query('DROP TRIGGER IF EXISTS protect_main_admin_update');
  await pool.query(`
    CREATE TRIGGER protect_main_admin_update
    BEFORE UPDATE ON admin_accounts
    FOR EACH ROW
    BEGIN
      IF OLD.is_system_admin = TRUE THEN
        IF NOT (NEW.name <=> OLD.name)
          OR NOT (NEW.email <=> OLD.email)
          OR NOT (NEW.role <=> OLD.role)
          OR NOT (NEW.is_system_admin <=> OLD.is_system_admin) THEN
          SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'The default Main Admin identity cannot be changed.';
        END IF;
      END IF;
    END
  `);

  await pool.query('DROP TRIGGER IF EXISTS protect_main_admin_delete');
  await pool.query(`
    CREATE TRIGGER protect_main_admin_delete
    BEFORE DELETE ON admin_accounts
    FOR EACH ROW
    BEGIN
      IF OLD.is_system_admin = TRUE THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = 'The default Main Admin cannot be deleted.';
      END IF;
    END
  `);

  const [existingAdmins] = await pool.execute(
    'SELECT id FROM admin_accounts WHERE is_system_admin = TRUE LIMIT 1',
  );

  if (existingAdmins.length > 0) {
    return { created: false, id: existingAdmins[0].id };
  }

  const name = process.env.MAIN_ADMIN_NAME?.trim();
  const email = process.env.MAIN_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.MAIN_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error('MAIN_ADMIN_NAME, MAIN_ADMIN_EMAIL, and MAIN_ADMIN_PASSWORD are required.');
  }

  const passwordHash = hashPassword(password);
  const [result] = await pool.execute(
    `INSERT INTO admin_accounts (name, email, password_hash, role, is_system_admin)
     VALUES (?, ?, ?, 'Super Admin', TRUE)`,
    [name, email, passwordHash],
  );

  return { created: true, id: result.insertId };
}
