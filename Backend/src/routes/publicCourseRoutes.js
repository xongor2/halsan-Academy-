import { Router } from 'express';
import pool from '../config/database.js';

const router = Router();
router.get('/', async (_req, res) => {
  const [courses] = await pool.execute(`SELECT c.id,c.title,c.slug,c.description,c.pricing_model AS pricingModel,c.price,c.original_price AS originalPrice,c.total_minutes AS totalMinutes,c.author_name AS authorName,c.level,c.category_name AS category,
    c.feature_image IS NOT NULL AS hasImage,
    (SELECT COUNT(*) FROM individual_course_topics t WHERE t.course_id=c.id) AS chapters,
    (SELECT COUNT(*) FROM individual_course_items i JOIN individual_course_topics t ON t.id=i.topic_id WHERE t.course_id=c.id AND i.item_type='lesson') AS lessons
    FROM individual_courses c WHERE c.status='published' AND c.visibility='public' ORDER BY c.published_at DESC,c.id DESC`);
  res.json({ courses: courses.map(({ hasImage, ...course }) => ({ ...course, price: Number(course.price), imageUrl: hasImage ? `/courses/${course.id}/image` : null })) });
});
router.get('/:id/image', async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.status(404).end();
  const [rows] = await pool.execute("SELECT feature_image,feature_image_mime FROM individual_courses WHERE id=? AND status='published' AND visibility='public'", [req.params.id]);
  if (!rows[0]?.feature_image) return res.status(404).end();
  res.set('X-Content-Type-Options', 'nosniff').type(rows[0].feature_image_mime).send(rows[0].feature_image);
});
router.get('/:slug', async (req, res) => {
  const [rows] = await pool.execute(`SELECT id,title,slug,description,pricing_model AS pricingModel,price,original_price AS originalPrice,
    total_minutes AS totalMinutes,author_name AS authorName,level,category_name AS category,what_learn AS whatLearn,target_audience AS targetAudience,materials,requirements,
    feature_image IS NOT NULL AS hasImage FROM individual_courses WHERE slug=? AND status='published' AND visibility='public' LIMIT 1`, [req.params.slug]);
  if (!rows.length) return res.status(404).json({ message: 'Course not found.' });
  const { hasImage, ...course } = rows[0];
  const [items] = await pool.execute(`SELECT t.id AS topicId,t.title AS topicTitle,i.id,i.title,i.item_type AS type,i.duration_minutes AS durationMinutes
    FROM individual_course_topics t LEFT JOIN individual_course_items i ON i.topic_id=t.id WHERE t.course_id=? ORDER BY t.sort_order,t.id,i.sort_order,i.id`, [course.id]);
  const topics = new Map();
  for (const item of items) {
    if (!topics.has(item.topicId)) topics.set(item.topicId, { id: item.topicId, title: item.topicTitle, items: [] });
    if (item.id) topics.get(item.topicId).items.push({ id: item.id, title: item.title, type: item.type, durationMinutes: item.durationMinutes });
  }
  res.json({ course: { ...course, price: Number(course.price), imageUrl: hasImage ? `/courses/${course.id}/image` : null, topics: [...topics.values()] } });
});
export default router;
