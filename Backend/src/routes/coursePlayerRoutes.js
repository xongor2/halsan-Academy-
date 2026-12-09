import { Router } from 'express';
import pool from '../config/database.js';
import { adminAccess } from '../middleware/adminAccess.js';
const router = Router();
async function enrolled(accountId, slug) {
  const [rows] = await pool.execute(`SELECT c.id,c.title,c.level,u.id AS studentId FROM individual_courses c
    JOIN individual_course_enrollments e ON e.course_id=c.id AND e.active=TRUE
    JOIN users u ON u.id=e.student_id JOIN admin_accounts a ON a.email=u.email
    WHERE a.id=? AND c.slug=? AND NOT EXISTS(SELECT 1 FROM course_orders o WHERE o.account_id=a.id AND o.course_id=c.id AND o.status<>'completed') LIMIT 1`, [accountId, slug]);
  if (!rows.length) throw Object.assign(new Error('You are not enrolled in this course.'), {status:403});
  return rows[0];
}
router.use(...adminAccess);
router.get('/:slug', async (req, res) => {
  const course = await enrolled(req.account.id, req.params.slug);
  const [rows] = await pool.execute(`SELECT t.id AS topicId,t.title AS topicTitle,i.id,i.item_type AS type,i.title,i.lesson_format AS format,i.content,i.duration_minutes AS durationMinutes,
    EXISTS(SELECT 1 FROM individual_course_lesson_progress p WHERE p.item_id=i.id AND p.student_id=?) AS completed
    FROM individual_course_topics t LEFT JOIN individual_course_items i ON i.topic_id=t.id WHERE t.course_id=? ORDER BY t.sort_order,t.id,i.sort_order,i.id`, [course.studentId,course.id]);
  const topics = new Map();
  for (const row of rows) {
    if (!topics.has(row.topicId)) topics.set(row.topicId,{id:row.topicId,title:row.topicTitle,items:[]});
    if (!row.id) continue;
    let questions=[];
    if (row.type === 'quiz' && row.content) questions=JSON.parse(row.content).questions.map(({text,options})=>({text,options}));
    topics.get(row.topicId).items.push({id:row.id,title:row.title,type:row.type,format:row.format,content:row.type === 'lesson' ? row.content : null,durationMinutes:row.durationMinutes,completed:Boolean(row.completed),questions});
  }
  res.json({course:{id:course.id,title:course.title,level:course.level,topics:[...topics.values()]}});
});
router.post('/:slug/items/:id/complete', async (req,res) => {
  const course=await enrolled(req.account.id,req.params.slug);
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.status(400).json({message:'Invalid lesson.'});
  const [result]=await pool.execute(`INSERT IGNORE INTO individual_course_lesson_progress(student_id,item_id)
    SELECT ?,i.id FROM individual_course_items i JOIN individual_course_topics t ON t.id=i.topic_id WHERE i.id=? AND t.course_id=? AND i.item_type='lesson'`,[course.studentId,req.params.id,course.id]);
  // An existing completion is also a successful idempotent request.
  if (!result.affectedRows) {
    const [items]=await pool.execute("SELECT i.id FROM individual_course_items i JOIN individual_course_topics t ON t.id=i.topic_id WHERE i.id=? AND t.course_id=? AND i.item_type='lesson'",[req.params.id,course.id]);
    if (!items.length) return res.status(404).json({message:'Lesson not found.'});
  }
  res.json({completed:true});
});
router.post('/:slug/items/:id/quiz', async (req,res) => {
  const course=await enrolled(req.account.id,req.params.slug);
  const [items]=await pool.execute("SELECT i.content FROM individual_course_items i JOIN individual_course_topics t ON t.id=i.topic_id WHERE i.id=? AND t.course_id=? AND i.item_type='quiz'",[req.params.id,course.id]);
  if (!items[0]?.content) return res.status(404).json({message:'Quiz not available.'});
  const questions=JSON.parse(items[0].content).questions;
  const answers=req.body.answers;
  if (!Array.isArray(answers) || answers.length!==questions.length || answers.some((answer,index)=>!Number.isInteger(answer)||answer<0||answer>=questions[index].options.length)) return res.status(400).json({message:'Answer every question.'});
  res.json({correct:questions.filter((question,index)=>question.correctIndex===answers[index]).length,total:questions.length});
});
export default router;
