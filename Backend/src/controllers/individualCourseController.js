import { normalizeQuiz } from '../config/quizContent.js';
import pool from '../config/database.js';

const imageTypes = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const videoTypes = new Set(['video/mp4', 'video/webm', 'video/ogg']);
const levels = new Set(['all', 'beginner', 'intermediate', 'expert']);
const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

function positiveId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function text(value, max = Infinity) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function parseDataUrl(file, allowedTypes, maxBytes, label) {
  if (!file?.dataUrl) return null;
  const match = /^data:([^;]+);base64,(.+)$/s.exec(file.dataUrl);
  if (!match || !allowedTypes.has(match[1])) throw Object.assign(new Error(`${label} file type is not supported.`), { status: 400 });
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > maxBytes) throw Object.assign(new Error(`${label} is too large.`), { status: 400 });
  return { buffer, mime: match[1], name: text(file.name, 255) || label };
}

function validYoutubeUrl(value) {
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) && youtubeHosts.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function normalizeTopics(input) {
  if (!Array.isArray(input)) return [];
  const topics = [];
  for (const [topicIndex, rawTopic] of input.slice(0, 100).entries()) {
    const title = text(rawTopic?.title, 220);
    if (!title) continue;
    const items = [];
    for (const [itemIndex, rawItem] of (Array.isArray(rawTopic.items) ? rawTopic.items : []).slice(0, 200).entries()) {
      const itemTitle = text(rawItem?.title, 220);
      if (!itemTitle) continue;
      const itemType = rawItem?.type === 'quiz' ? 'quiz' : 'lesson';
      if (itemType === 'quiz') {
        const questions = rawItem.questions == null || (Array.isArray(rawItem.questions) && rawItem.questions.length === 0) ? [] : normalizeQuiz(rawItem.questions);
        items.push({ type: 'quiz', title: itemTitle, lessonFormat: null, content: questions.length ? JSON.stringify({ version: 1, questions }) : null, durationMinutes: null, freePreview: false, sortOrder: itemIndex });
        continue;
      }

      const lessonFormat = rawItem?.lessonFormat;
      if (!lessonFormat) {
        items.push({ type: 'lesson', title: itemTitle, lessonFormat: null, content: null, durationMinutes: null, freePreview: false, sortOrder: itemIndex });
        continue;
      }
      if (!['youtube', 'text'].includes(lessonFormat)) throw Object.assign(new Error(`Invalid lesson type for "${itemTitle}".`), { status: 400 });
      const content = text(rawItem.content, lessonFormat === 'text' ? 200000 : 2048);
      const durationMinutes = Number(rawItem.durationMinutes);
      if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 10000) {
        throw Object.assign(new Error(`Lesson duration for "${itemTitle}" must be between 1 and 10,000 minutes.`), { status: 400 });
      }
      if (!content) throw Object.assign(new Error(`Lesson content is required for "${itemTitle}".`), { status: 400 });
      if (lessonFormat === 'youtube' && !validYoutubeUrl(content)) {
        throw Object.assign(new Error(`Enter a valid YouTube URL for "${itemTitle}".`), { status: 400 });
      }
      items.push({
        type: 'lesson',
        title: itemTitle,
        lessonFormat,
        content,
        durationMinutes,
        freePreview: Boolean(rawItem.freePreview),
        sortOrder: itemIndex,
      });
    }
    topics.push({ title, sortOrder: topicIndex, items });
  }
  return topics;
}

async function normalizeCourse(connection, body, existing = null) {
  const title = text(body.title, 220);
  if (!title) throw Object.assign(new Error('Course title is required.'), { status: 400 });
  const description = text(body.description, 30000);
  const pricingModel = body.pricingModel === 'paid' ? 'paid' : 'free';
  const price = pricingModel === 'paid' ? Number(body.price) : 0;
  const originalPrice = pricingModel === 'paid' && body.originalPrice !== '' && body.originalPrice != null ? Number(body.originalPrice) : null;
  if (pricingModel === 'paid' && (!Number.isFinite(price) || price <= 0 || price > 9999999999.99)) {
    throw Object.assign(new Error('Paid courses require a valid current price greater than zero.'), { status: 400 });
  }
  if (originalPrice != null && (!Number.isFinite(originalPrice) || originalPrice <= price || originalPrice > 9999999999.99)) {
    throw Object.assign(new Error('Original price must be greater than the current price.'), { status: 400 });
  }
  const level = levels.has(body.level) ? body.level : 'all';
  const visibility = body.visibility === 'private' ? 'private' : 'public';
  const status = body.status === 'published' ? 'published' : 'draft';
  const introVideoUrl = text(body.introVideoUrl, 2048);
  if (introVideoUrl && !/^https?:\/\//i.test(introVideoUrl)) {
    throw Object.assign(new Error('Intro video URL must start with http:// or https://.'), { status: 400 });
  }
  const categoryIds = [...new Set((Array.isArray(body.categoryIds) ? body.categoryIds : []).map(Number).filter((id) => Number.isInteger(id) && id > 0))];
  if (categoryIds.length > 30) throw Object.assign(new Error('Select no more than 30 categories.'), { status: 400 });
  let categoryNames = [];
  if (categoryIds.length) {
    const placeholders = categoryIds.map(() => '?').join(',');
    const [rows] = await connection.query(`SELECT id, name FROM individual_course_categories WHERE id IN (${placeholders})`, categoryIds);
    if (rows.length !== categoryIds.length) throw Object.assign(new Error('One or more selected categories do not exist.'), { status: 400 });
    const namesById = new Map(rows.map((row) => [Number(row.id), row.name]));
    categoryNames = categoryIds.map((id) => namesById.get(id));
  }
  const topics = normalizeTopics(body.topics);
  const totalMinutes = topics.flatMap((topic) => topic.items).reduce((sum, item) => sum + (item.type === 'lesson' ? Number(item.durationMinutes || 0) : 0), 0);
  if (Math.floor(totalMinutes / 60) > 9999) throw Object.assign(new Error('Total course duration is too long.'), { status: 400 });

  const featureUpload = parseDataUrl(body.featureImage, imageTypes, 5 * 1024 * 1024, 'Featured image');
  const videoUpload = parseDataUrl(body.introVideo, videoTypes, 25 * 1024 * 1024, 'Intro video');
  return {
    title,
    description: description || null,
    pricingModel,
    price,
    originalPrice,
    level,
    visibility,
    status,
    introVideoUrl: introVideoUrl || null,
    categoryIds,
    categoryName: categoryNames[0] || 'Uncategorized',
    topics,
    totalMinutes,
    whatLearn: text(body.whatLearn) || null,
    targetAudience: text(body.targetAudience) || null,
    materials: text(body.materials) || null,
    requirements: text(body.requirements) || null,
    featureImage: body.clearImage ? null : featureUpload || (existing?.feature_image ? { buffer: existing.feature_image, mime: existing.feature_image_mime, name: existing.feature_image_name } : null),
    introVideo: body.clearVideo ? null : videoUpload || (existing?.intro_video ? { buffer: existing.intro_video, mime: existing.intro_video_mime, name: existing.intro_video_name } : null),
  };
}

function slugBase(title) {
  return title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '') || 'course';
}

async function uniqueSlug(connection, title, excludeId = null) {
  const base = slugBase(title);
  let candidate = base;
  let suffix = 2;
  while (true) {
    const params = [candidate];
    let query = 'SELECT id FROM individual_courses WHERE slug = ?';
    if (excludeId) { query += ' AND id <> ?'; params.push(excludeId); }
    const [rows] = await connection.execute(query, params);
    if (!rows.length) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}

async function replaceCourseChildren(connection, courseId, course) {
  await connection.execute('DELETE FROM individual_course_category_links WHERE course_id = ?', [courseId]);
  for (const categoryId of course.categoryIds) {
    await connection.execute('INSERT INTO individual_course_category_links (course_id, category_id) VALUES (?, ?)', [courseId, categoryId]);
  }
  await connection.execute('DELETE FROM individual_course_topics WHERE course_id = ?', [courseId]);
  for (const topic of course.topics) {
    const [topicResult] = await connection.execute(
      'INSERT INTO individual_course_topics (course_id, title, sort_order) VALUES (?, ?, ?)',
      [courseId, topic.title, topic.sortOrder],
    );
    for (const item of topic.items) {
      await connection.execute(
        `INSERT INTO individual_course_items
          (topic_id, item_type, title, lesson_format, content, duration_minutes, free_preview, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [topicResult.insertId, item.type, item.title, item.lessonFormat, item.content, item.durationMinutes, item.freePreview, item.sortOrder],
      );
    }
  }
}

export async function getIndividualCourses(_request, response, next) {
  try {
    const [courses] = await pool.execute(`
      SELECT c.id, c.title, c.slug, c.price, c.original_price AS originalPrice,
        c.author_name AS authorName, c.status, c.created_at AS createdAt,
        c.feature_image IS NOT NULL AS hasFeatureImage,
        COALESCE(GROUP_CONCAT(DISTINCT cat.name ORDER BY cat.name SEPARATOR ', '), 'Uncategorized') AS categoryName,
        COUNT(DISTINCT topics.id) AS topicCount,
        COUNT(DISTINCT CASE WHEN items.item_type = 'lesson' THEN items.id END) AS lessonCount,
        COUNT(DISTINCT CASE WHEN items.item_type = 'quiz' THEN items.id END) AS quizCount
      FROM individual_courses c
      LEFT JOIN individual_course_category_links links ON links.course_id = c.id
      LEFT JOIN individual_course_categories cat ON cat.id = links.category_id
      LEFT JOIN individual_course_topics topics ON topics.course_id = c.id
      LEFT JOIN individual_course_items items ON items.topic_id = topics.id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `);
    response.json({ courses: courses.map((course) => ({
      ...course,
      price: Number(course.price || 0),
      originalPrice: course.originalPrice == null ? null : Number(course.originalPrice),
      topicCount: Number(course.topicCount || 0),
      lessonCount: Number(course.lessonCount || 0),
      quizCount: Number(course.quizCount || 0),
      featureImageUrl: course.hasFeatureImage ? `/admin/individual-courses/${course.id}/feature-image` : null,
    })) });
  } catch (error) { next(error); }
}

export async function getIndividualCourse(request, response, next) {
  const id = positiveId(request.params.id);
  if (!id) return response.status(400).json({ message: 'A valid course is required.' });
  try {
    const [rows] = await pool.execute(`
      SELECT id, title, description, pricing_model AS pricingModel, price,
        original_price AS originalPrice, level, visibility, intro_video_url AS introVideoUrl,
        what_learn AS whatLearn, target_audience AS targetAudience, materials, requirements,
        total_minutes AS totalMinutes, status,
        feature_image IS NOT NULL AS hasFeatureImage, feature_image_name AS featureImageName,
        intro_video IS NOT NULL AS hasIntroVideo, intro_video_name AS introVideoName
      FROM individual_courses WHERE id = ? LIMIT 1`, [id]);
    if (!rows.length) return response.status(404).json({ message: 'Course not found.' });
    const [categories] = await pool.execute('SELECT category_id AS id FROM individual_course_category_links WHERE course_id = ? ORDER BY category_id', [id]);
    const [items] = await pool.execute(`
      SELECT t.id AS topicId, t.title AS topicTitle, t.sort_order AS topicOrder,
        i.id, i.item_type AS type, i.title, i.lesson_format AS lessonFormat,
        i.content, i.duration_minutes AS durationMinutes, i.free_preview AS freePreview, i.sort_order AS itemOrder
      FROM individual_course_topics t
      LEFT JOIN individual_course_items i ON i.topic_id = t.id
      WHERE t.course_id = ? ORDER BY t.sort_order, i.sort_order`, [id]);
    const topicMap = new Map();
    for (const item of items) {
      if (!topicMap.has(item.topicId)) topicMap.set(item.topicId, { id: item.topicId, title: item.topicTitle, items: [] });
      if (item.id) topicMap.get(item.topicId).items.push({
        id: item.id, type: item.type, title: item.title, lessonFormat: item.lessonFormat,
        content: item.type === 'quiz' ? null : item.content, ...(item.type === 'quiz' ? { questions: item.content ? JSON.parse(item.content).questions : [] } : {}), durationMinutes: item.durationMinutes == null ? '' : Number(item.durationMinutes), freePreview: Boolean(item.freePreview),
      });
    }
    const course = rows[0];
    response.json({ course: {
      ...course,
      price: Number(course.price || 0),
      originalPrice: course.originalPrice == null ? '' : Number(course.originalPrice),
      categoryIds: categories.map((row) => Number(row.id)),
      topics: [...topicMap.values()],
      featureImageUrl: course.hasFeatureImage ? `/admin/individual-courses/${id}/feature-image` : null,
      introVideoUrlStored: course.hasIntroVideo ? `/admin/individual-courses/${id}/intro-video` : null,
    } });
  } catch (error) { next(error); }
}

export async function createIndividualCourse(request, response, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const course = await normalizeCourse(connection, request.body);
    const slug = await uniqueSlug(connection, course.title);
    const publishedAt = course.status === 'published' ? new Date() : null;
    const [result] = await connection.execute(`
      INSERT INTO individual_courses
        (title, slug, description, pricing_model, price, original_price, level, category_name, visibility,
         feature_image, feature_image_mime, feature_image_name, intro_video, intro_video_mime, intro_video_name,
         intro_video_url, what_learn, target_audience, materials, requirements, total_minutes, status, author_name, published_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [course.title, slug, course.description, course.pricingModel, course.price, course.originalPrice, course.level, course.categoryName, course.visibility,
        course.featureImage?.buffer || null, course.featureImage?.mime || null, course.featureImage?.name || null,
        course.introVideo?.buffer || null, course.introVideo?.mime || null, course.introVideo?.name || null,
        course.introVideoUrl, course.whatLearn, course.targetAudience, course.materials, course.requirements,
        course.totalMinutes, course.status, process.env.MAIN_ADMIN_NAME || 'Main Admin', publishedAt],
    );
    await replaceCourseChildren(connection, result.insertId, course);
    await connection.commit();
    response.status(201).json({ message: `Course ${course.status === 'published' ? 'published' : 'saved as draft'} successfully.`, id: result.insertId });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally { connection.release(); }
}

export async function updateIndividualCourse(request, response, next) {
  const id = positiveId(request.params.id);
  if (!id) return response.status(400).json({ message: 'A valid course is required.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM individual_courses WHERE id = ? FOR UPDATE', [id]);
    if (!rows.length) { await connection.rollback(); return response.status(404).json({ message: 'Course not found.' }); }
    const existing = rows[0];
    const course = await normalizeCourse(connection, request.body, existing);
    const slug = await uniqueSlug(connection, course.title, id);
    const publishedAt = course.status === 'published' ? existing.published_at || new Date() : null;
    await connection.execute(`
      UPDATE individual_courses SET title=?, slug=?, description=?, pricing_model=?, price=?, original_price=?, level=?, category_name=?, visibility=?,
        feature_image=?, feature_image_mime=?, feature_image_name=?, intro_video=?, intro_video_mime=?, intro_video_name=?, intro_video_url=?,
        what_learn=?, target_audience=?, materials=?, requirements=?, total_minutes=?, status=?, published_at=? WHERE id=?`,
      [course.title, slug, course.description, course.pricingModel, course.price, course.originalPrice, course.level, course.categoryName, course.visibility,
        course.featureImage?.buffer || null, course.featureImage?.mime || null, course.featureImage?.name || null,
        course.introVideo?.buffer || null, course.introVideo?.mime || null, course.introVideo?.name || null,
        course.introVideoUrl, course.whatLearn, course.targetAudience, course.materials, course.requirements,
        course.totalMinutes, course.status, publishedAt, id],
    );
    await replaceCourseChildren(connection, id, course);
    await connection.commit();
    response.json({ message: 'Course updated successfully.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
}

export async function updateIndividualCourseStatus(request, response, next) {
  const id = positiveId(request.params.id);
  const status = request.body.status === 'published' ? 'published' : request.body.status === 'draft' ? 'draft' : null;
  if (!id || !status) return response.status(400).json({ message: 'A valid course and status are required.' });
  try {
    const [result] = await pool.execute(
      `UPDATE individual_courses SET status = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, CURRENT_TIMESTAMP) ELSE NULL END WHERE id = ?`,
      [status, status, id],
    );
    if (!result.affectedRows) return response.status(404).json({ message: 'Course not found.' });
    response.json({ message: 'Course status updated.' });
  } catch (error) { next(error); }
}

export async function deleteIndividualCourse(request, response, next) {
  const id = positiveId(request.params.id);
  if (!id) return response.status(400).json({ message: 'A valid course is required.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM individual_course_category_links WHERE course_id = ?', [id]);
    const [result] = await connection.execute('DELETE FROM individual_courses WHERE id = ?', [id]);
    if (!result.affectedRows) { await connection.rollback(); return response.status(404).json({ message: 'Course not found.' }); }
    await connection.commit();
    response.json({ message: 'Course deleted successfully.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
}

async function sendMedia(request, response, next, kind) {
  const id = positiveId(request.params.id);
  if (!id) return response.status(400).json({ message: 'A valid course is required.' });
  const prefix = kind === 'image' ? 'feature_image' : 'intro_video';
  try {
    const [rows] = await pool.execute(`SELECT ${prefix} AS data, ${prefix}_mime AS mime, ${prefix}_name AS name FROM individual_courses WHERE id = ? LIMIT 1`, [id]);
    if (!rows.length || !rows[0].data) return response.status(404).json({ message: 'Media not found.' });
    const filename = (rows[0].name || `${kind}-${id}`).replace(/["\r\n]/g, '_');
    response.set('Content-Type', rows[0].mime || 'application/octet-stream');
    response.set('Content-Disposition', `inline; filename="${filename}"`);
    response.set('Cache-Control', 'private, max-age=3600');
    return response.send(rows[0].data);
  } catch (error) { return next(error); }
}

export const getFeatureImage = (request, response, next) => sendMedia(request, response, next, 'image');
export const getIntroVideo = (request, response, next) => sendMedia(request, response, next, 'video');

export async function getEnrollmentStudents(request, response, next) {
  const courseId = positiveId(request.params.id);
  const search = text(request.query.search, 120);
  if (!courseId) return response.status(400).json({ message: 'A valid course is required.' });
  try {
    const [course] = await pool.execute('SELECT id FROM individual_courses WHERE id = ? LIMIT 1', [courseId]);
    if (!course.length) return response.status(404).json({ message: 'Course not found.' });
    const like = `%${search}%`;
    const [students] = await pool.execute(`
      SELECT u.id, u.name, u.email,
        EXISTS(SELECT 1 FROM individual_course_enrollments e WHERE e.course_id = ? AND e.student_id = u.id AND e.active = TRUE) AS enrolled
      FROM users u
      WHERE (? = '' OR u.name LIKE ? OR u.email LIKE ? OR CAST(u.id AS CHAR) LIKE ?)
      ORDER BY u.name ASC LIMIT 40`, [courseId, search, like, like, like]);
    response.json({ students: students.map((student) => ({ ...student, studentId: null, enrolled: Boolean(student.enrolled) })) });
  } catch (error) { next(error); }
}

export async function enrollStudent(request, response, next) {
  const courseId = positiveId(request.params.id);
  const studentId = positiveId(request.body.studentId);
  if (!courseId || !studentId) return response.status(400).json({ message: 'A valid course and student are required.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [courses] = await connection.execute('SELECT status FROM individual_courses WHERE id = ? FOR UPDATE', [courseId]);
    if (!courses.length) { await connection.rollback(); return response.status(404).json({ message: 'Course not found.' }); }
    if (courses[0].status !== 'published') { await connection.rollback(); return response.status(400).json({ message: 'Publish this course before enrolling students.' }); }
    const [students] = await connection.execute('SELECT id FROM users WHERE id = ? LIMIT 1', [studentId]);
    if (!students.length) { await connection.rollback(); return response.status(404).json({ message: 'Student not found.' }); }
    await connection.execute(`
      INSERT INTO individual_course_enrollments (course_id, student_id, active, enrolled_by)
      VALUES (?, ?, TRUE, ?)
      ON DUPLICATE KEY UPDATE active = TRUE, enrolled_by = VALUES(enrolled_by), enrolled_at = CURRENT_TIMESTAMP`,
      [courseId, studentId, process.env.MAIN_ADMIN_NAME || 'Main Admin']);
    await connection.execute(
      `INSERT IGNORE INTO user_extra_permissions (user_id, permission_key) VALUES (?, 'individual-my-courses')`,
      [studentId],
    );
    await connection.commit();
    response.status(201).json({ message: 'Student enrolled successfully.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
}
