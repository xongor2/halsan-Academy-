import pool from '../config/database.js';

export async function getUsers(_request, response, next) {
  try {
    const [users] = await pool.execute(
      'SELECT id, name, email, created_at FROM users ORDER BY created_at DESC',
    );
    response.json({ users });
  } catch (error) {
    next(error);
  }
}

export async function createUser(request, response, next) {
  try {
    const name = request.body.name?.trim();
    const email = request.body.email?.trim().toLowerCase();

    if (!name || !email) {
      return response.status(400).json({ message: 'Name and email are required.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO users (name, email) VALUES (?, ?)',
      [name, email],
    );

    return response.status(201).json({
      message: 'User created successfully.',
      user: { id: result.insertId, name, email },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ message: 'That email is already registered.' });
    }
    return next(error);
  }
}

