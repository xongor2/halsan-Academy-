import pool from '../config/database.js';

function validId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function readCategory(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';

  if (!name) return { error: 'Category name is required.' };
  if (name.length > 120) return { error: 'Category name must be 120 characters or fewer.' };
  if (description.length > 500) return { error: 'Description must be 500 characters or fewer.' };

  return { name, description: description || null };
}

async function updateLegacyCategoryName(connection, oldName, newName) {
  const [columns] = await connection.execute(
    `SELECT COUNT(*) AS count
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'individual_courses'
       AND COLUMN_NAME = 'category_name'`,
  );

  if (Number(columns[0]?.count) > 0) {
    await connection.execute(
      'UPDATE individual_courses SET category_name = ? WHERE category_name = ?',
      [newName, oldName],
    );
  }
}

export async function getCourseCategories(_request, response, next) {
  try {
    const [categories] = await pool.execute(`
      SELECT
        c.id,
        c.name,
        c.description,
        c.created_at AS createdAt,
        COUNT(DISTINCT links.course_id) AS courseCount
      FROM individual_course_categories AS c
      LEFT JOIN individual_course_category_links AS links
        ON links.category_id = c.id
      GROUP BY c.id, c.name, c.description, c.created_at
      ORDER BY c.name ASC
    `);

    response.json({
      categories: categories.map((category) => ({
        ...category,
        courseCount: Number(category.courseCount || 0),
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function createCourseCategory(request, response, next) {
  const category = readCategory(request.body);
  if (category.error) return response.status(400).json({ message: category.error });

  try {
    const [result] = await pool.execute(
      'INSERT INTO individual_course_categories (name, description) VALUES (?, ?)',
      [category.name, category.description],
    );

    return response.status(201).json({
      message: 'Category created successfully.',
      category: {
        id: result.insertId,
        name: category.name,
        description: category.description,
        courseCount: 0,
      },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ message: 'A category with that name already exists.' });
    }
    return next(error);
  }
}

export async function updateCourseCategory(request, response, next) {
  const id = validId(request.params.id);
  if (!id) return response.status(400).json({ message: 'A valid category is required.' });

  const category = readCategory(request.body);
  if (category.error) return response.status(400).json({ message: category.error });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      'SELECT name FROM individual_course_categories WHERE id = ? FOR UPDATE',
      [id],
    );
    if (existing.length === 0) {
      await connection.rollback();
      return response.status(404).json({ message: 'Category not found.' });
    }

    await connection.execute(
      'UPDATE individual_course_categories SET name = ?, description = ? WHERE id = ?',
      [category.name, category.description, id],
    );
    await updateLegacyCategoryName(connection, existing[0].name, category.name);
    await connection.commit();
    return response.json({ message: 'Category updated successfully.' });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ message: 'A category with that name already exists.' });
    }
    return next(error);
  } finally {
    connection.release();
  }
}

export async function deleteCourseCategory(request, response, next) {
  const id = validId(request.params.id);
  if (!id) return response.status(400).json({ message: 'A valid category is required.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      'SELECT name FROM individual_course_categories WHERE id = ? FOR UPDATE',
      [id],
    );
    if (existing.length === 0) {
      await connection.rollback();
      return response.status(404).json({ message: 'Category not found.' });
    }

    await updateLegacyCategoryName(connection, existing[0].name, 'Uncategorized');
    await connection.execute('DELETE FROM individual_course_categories WHERE id = ?', [id]);
    await connection.commit();
    return response.json({ message: 'Category deleted successfully.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
}
