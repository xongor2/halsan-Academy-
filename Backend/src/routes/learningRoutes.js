import { Router } from 'express';
import pool from '../config/database.js';
import {loadCoupon,discountCents} from './couponRoutes.js';
import { saveBilling } from '../services/billing.js';
import { adminAccess, pageAccess } from '../middleware/adminAccess.js';

export async function ensureOrderSchema() {
  await pool.execute(`CREATE TABLE IF NOT EXISTS course_orders (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    account_id INT UNSIGNED NOT NULL,
    course_id INT UNSIGNED NOT NULL,
    course_title VARCHAR(220) NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY course_order_account_course (account_id,course_id)
  )`);
  await pool.execute(`CREATE TABLE IF NOT EXISTS course_order_payment_details (
    order_id INT UNSIGNED PRIMARY KEY, method VARCHAR(30) NOT NULL, phone VARCHAR(20) NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);
  await pool.execute(`CREATE TABLE IF NOT EXISTS course_order_billing (
    order_id INT UNSIGNED PRIMARY KEY, full_name VARCHAR(100) NOT NULL, country VARCHAR(80) NOT NULL, city VARCHAR(80) NOT NULL
  )`);
}
const router = Router();
router.get('/order-options', ...pageAccess('orders'), async(req,res)=>{
  const search=String(req.query.search||'').trim().slice(0,100);
  const [students]=await pool.execute("SELECT id,name,email FROM admin_accounts WHERE LOWER(role)='student' AND (name LIKE ? OR email LIKE ?) ORDER BY name LIMIT 50",['%'+search+'%','%'+search+'%']);
  const [courses]=await pool.execute("SELECT id,title,pricing_model AS pricingModel,price FROM individual_courses WHERE status='published' ORDER BY title");
  res.json({students,courses});
});
router.post('/orders', ...pageAccess('orders'), async(req,res,next)=>{
  const {accountId,courseId,status}=req.body;
  if(!Number.isSafeInteger(accountId)||accountId<1||!Number.isSafeInteger(courseId)||courseId<1||!['completed','pending_payment'].includes(status))return res.status(400).json({message:'Choose a student, course and valid status.'});
  const connection=await pool.getConnection();
  try{
    await connection.beginTransaction();
    const [accounts]=await connection.execute("SELECT name,email FROM admin_accounts WHERE id=? AND LOWER(role)='student' FOR UPDATE",[accountId]);
    const [courses]=await connection.execute("SELECT id,title,pricing_model,price FROM individual_courses WHERE id=? AND status='published' FOR UPDATE",[courseId]);
    if(!accounts.length||!courses.length)throw Object.assign(new Error('Student or published course not found.'),{status:404});
    const [existing]=await connection.execute('SELECT id FROM course_orders WHERE account_id=? AND course_id=?',[accountId,courseId]);
    if(existing.length)throw Object.assign(new Error('This student already has an order for this course. Use its Actions menu.'),{status:409});
    const account=accounts[0],course=courses[0];
    const [result]=await connection.execute('INSERT INTO course_orders(account_id,course_id,course_title,customer_name,customer_email,amount,status) VALUES(?,?,?,?,?,?,?)',[accountId,courseId,course.title,account.name,account.email,course.pricing_model==='free'?0:course.price,status]);
    if(status==='completed'){
      await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)',[account.name,account.email]);
      const [students]=await connection.execute('SELECT id FROM users WHERE email=?',[account.email]);
      await connection.execute('INSERT INTO individual_course_enrollments(course_id,student_id,active,enrolled_by) VALUES(?,?,TRUE,?) ON DUPLICATE KEY UPDATE active=TRUE',[courseId,students[0].id,req.account.name]);
    }
    await connection.commit();res.status(201).json({id:result.insertId,message:'Order created successfully.'});
  }catch(error){await connection.rollback();if(error.code==='ER_DUP_ENTRY')return res.status(409).json({message:'This student already has an order for this course.'});next(error);}finally{connection.release();}
});
router.patch('/orders/:id/status', ...pageAccess('orders'), async(req,res,next)=>{
  if(!/^[1-9]\d*$/.test(req.params.id)||!['completed','cancelled','pending_payment'].includes(req.body.status))return res.status(400).json({message:'Choose a valid order and status.'});
  const connection=await pool.getConnection();
  try{
    await connection.beginTransaction();
    const [orders]=await connection.execute('SELECT * FROM course_orders WHERE id=? FOR UPDATE',[req.params.id]);
    if(!orders.length)throw Object.assign(new Error('Order not found.'),{status:404});
    const order=orders[0];
    const [accounts]=await connection.execute('SELECT name,email FROM admin_accounts WHERE id=?',[order.account_id]);
    if(!accounts.length)throw Object.assign(new Error('Customer account no longer exists.'),{status:409});
    const account=accounts[0];
    if(req.body.status==='completed'){
      const [courses]=await connection.execute('SELECT id FROM individual_courses WHERE id=?',[order.course_id]);
      if(!courses.length)throw Object.assign(new Error('Course no longer exists.'),{status:409});
      await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)',[account.name,account.email]);
      const [students]=await connection.execute('SELECT id FROM users WHERE email=?',[account.email]);
      await connection.execute('INSERT INTO individual_course_enrollments(course_id,student_id,active,enrolled_by) VALUES(?,?,TRUE,?) ON DUPLICATE KEY UPDATE active=TRUE',[order.course_id,students[0].id,req.account.name]);
    }else{
      await connection.execute('UPDATE individual_course_enrollments e JOIN users u ON u.id=e.student_id SET e.active=FALSE WHERE e.course_id=? AND u.email=?',[order.course_id,account.email]);
    }
    await connection.execute('UPDATE course_orders SET status=? WHERE id=?',[req.body.status,order.id]);
    await connection.commit();res.json({message:req.body.status==='completed'?'Order completed and course access granted.':req.body.status==='pending_payment'?'Order set to pending payment and course access locked.':'Order cancelled and course access removed.'});
  }catch(error){await connection.rollback();next(error);}finally{connection.release();}
});
router.post('/coupon-preview', ...adminAccess, async(req,res)=>{
  const ids=req.body.courseIds;
  if(!Array.isArray(ids)||!ids.length||ids.length>50||ids.some(id=>!Number.isSafeInteger(id)||id<1)||new Set(ids).size!==ids.length)return res.status(400).json({message:'Choose valid courses.'});
  const coupon=await loadCoupon(pool,req.body.code);
  const [courses]=await pool.execute(`SELECT id,price,pricing_model FROM individual_courses WHERE id IN (${ids.map(()=>'?').join(',')}) AND status='published' AND visibility='public'`,ids);
  if(courses.length!==ids.length)return res.status(409).json({message:'Some courses are unavailable.'});
  const paid=courses.filter(course=>Number(course.price)>0&&course.pricing_model!=='free');
  if(!paid.length||coupon.usage_limit!==null&&coupon.used+paid.length>coupon.usage_limit)return res.status(400).json({message:'Coupon has no eligible courses or its usage limit is reached.'});
  const [existing]=await pool.execute(`SELECT id FROM course_orders WHERE account_id=? AND course_id IN (${ids.map(()=>'?').join(',')})`,[req.account.id,...ids]);
  if(existing.length)return res.status(409).json({message:'A coupon cannot change an existing order. Remove courses already ordered.'});
  res.json({code:coupon.code,discount:courses.reduce((sum,course)=>sum+discountCents(course,coupon).discount,0)});
});
router.post('/checkout', ...adminAccess, async(req,res,next)=>{
  const billing=req.body.billing;
  if(!billing||[['fullName',100],['country',80],['city',80]].some(([key,max])=>typeof billing[key]!=='string'||!billing[key].trim()||billing[key].trim().length>max))return res.status(400).json({message:'Full name, country and city are required.'});
  if(req.body.paymentType && req.body.paymentType!=='local')return res.status(400).json({message:'Online payment is coming soon.'});
  const ids=req.body.courseIds;
  if(!Array.isArray(ids)||!ids.length||ids.length>50||ids.some(id=>!Number.isSafeInteger(id)||id<1)||new Set(ids).size!==ids.length)return res.status(400).json({message:'Choose 1–50 distinct courses.'});
  if(!['EVC Plus','ZAAD','Sahal'].includes(req.body.method)||!/^\+?[0-9]{7,15}$/.test(req.body.phone||''))return res.status(400).json({message:'Choose a provider and enter a valid phone number.'});
  const connection=await pool.getConnection();
  try{
    await connection.beginTransaction();
    const [accounts]=await connection.execute('SELECT name,email FROM admin_accounts WHERE id=?',[req.account.id]);
    if(!accounts.length)throw Object.assign(new Error('Please log in.'),{status:401});
    const [courses]=await connection.execute(`SELECT id,title,price,pricing_model FROM individual_courses WHERE id IN (${ids.map(()=>'?').join(',')}) AND status='published' AND visibility='public' ORDER BY id FOR UPDATE`,ids);
    if(courses.length!==ids.length)throw Object.assign(new Error('Some courses are unavailable. Review your cart.'),{status:409});
    const coupon=req.body.couponCode?await loadCoupon(connection,req.body.couponCode,true):null;
    if(coupon){
      const paid=courses.filter(course=>course.pricing_model!=='free'&&Number(course.price)>0);
      if(!paid.length||coupon.usage_limit!==null&&coupon.used+paid.length>coupon.usage_limit)throw Object.assign(new Error('Coupon usage limit reached or no eligible courses.'),{status:400});
      const [existing]=await connection.execute(`SELECT id FROM course_orders WHERE account_id=? AND course_id IN (${ids.map(()=>'?').join(',')})`,[req.account.id,...ids]);
      if(existing.length)throw Object.assign(new Error('A coupon cannot change an existing order.'),{status:409});
    }
    const account=accounts[0];
    await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)',[account.name,account.email]);
    const [students]=await connection.execute('SELECT id FROM users WHERE email=?',[account.email]);
    const orders=[];
    for(const course of courses){
      const pricing=discountCents(course,coupon);
      const free=pricing.amount===0;
      await connection.execute('INSERT IGNORE INTO course_orders(account_id,course_id,course_title,customer_name,customer_email,amount,status) VALUES(?,?,?,?,?,?,?)',[req.account.id,course.id,course.title,account.name,account.email,coupon?pricing.amount/100:(free?0:course.price),free?'completed':'pending_payment']);
      const [existing]=await connection.execute('SELECT id,status FROM course_orders WHERE account_id=? AND course_id=?',[req.account.id,course.id]);
      orders.push(existing[0]);
      if(coupon&&pricing.discount>0)await connection.execute('INSERT INTO coupon_redemptions(order_id,coupon_id,account_id,discount_amount) VALUES(?,?,?,?)',[existing[0].id,coupon.id,req.account.id,pricing.discount/100]);
      await connection.execute('INSERT IGNORE INTO course_order_billing(order_id,full_name,country,city) VALUES(?,?,?,?)',[existing[0].id,billing.fullName.trim(),billing.country.trim(),billing.city.trim()]);
      if(existing[0].status!=='completed')await connection.execute('INSERT INTO course_order_payment_details(order_id,method,phone) VALUES(?,?,?) ON DUPLICATE KEY UPDATE method=VALUES(method),phone=VALUES(phone)',[existing[0].id,req.body.method,req.body.phone]);
      if(free||existing[0].status==='completed')await connection.execute('INSERT INTO individual_course_enrollments(course_id,student_id,active,enrolled_by) VALUES(?,?,TRUE,?) ON DUPLICATE KEY UPDATE active=TRUE',[course.id,students[0].id,account.name]);
    }
    await saveBilling(connection,req.account.id,billing);
    await connection.commit();
    res.json({orders,destination:!req.account.is_system_admin&&req.account.role?.toLowerCase()==='student'?'/student/my-orders':'/admin/my-orders'});
  }catch(error){await connection.rollback();next(error);}finally{connection.release();}
});
router.get('/dashboard', ...adminAccess, async (req,res) => {
  const [courses]=await pool.execute(`SELECT c.id,c.title,c.slug,c.level,
    (SELECT COUNT(*) FROM individual_course_items i JOIN individual_course_topics t ON t.id=i.topic_id WHERE t.course_id=c.id AND i.item_type='lesson') AS lessons,
    (SELECT COUNT(*) FROM individual_course_lesson_progress p JOIN individual_course_items i ON i.id=p.item_id JOIN individual_course_topics t ON t.id=i.topic_id WHERE t.course_id=c.id AND i.item_type='lesson' AND p.student_id=u.id) AS completed
    FROM individual_course_enrollments e JOIN users u ON u.id=e.student_id JOIN admin_accounts a ON a.email=u.email JOIN individual_courses c ON c.id=e.course_id
    WHERE a.id=? AND e.active=TRUE AND NOT EXISTS(SELECT 1 FROM course_orders o WHERE o.account_id=a.id AND o.course_id=c.id AND o.status<>'completed') ORDER BY e.enrolled_at DESC,c.id DESC`,[req.account.id]);
  const [orders]=await pool.execute('SELECT id,course_title AS courseTitle,amount,currency,status,created_at AS createdAt FROM course_orders WHERE account_id=? ORDER BY created_at DESC,id DESC LIMIT 5',[req.account.id]);
  res.json({courses,orders});
});
router.post('/enroll/:slug', ...adminAccess, async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [courses] = await connection.execute("SELECT id,title,price,pricing_model FROM individual_courses WHERE slug=? AND status='published' AND visibility='public' FOR UPDATE", [req.params.slug]);
    if (!courses.length) throw Object.assign(new Error('Course not found.'), { status: 404 });
    const course = courses[0];
    if (course.pricing_model === 'paid') throw Object.assign(new Error('Paid courses must be purchased through checkout.'), {status:409});
    // Identity and price come from authenticated/server records, never the request body.
    const [accounts] = await connection.execute('SELECT name,email FROM admin_accounts WHERE id=?', [req.account.id]);
    if (!accounts.length) throw Object.assign(new Error('Account not found.'), { status: 401 });
    const account = accounts[0];
    await connection.execute('INSERT IGNORE INTO users(name,email) VALUES(?,?)', [account.name, account.email]);
    const [students] = await connection.execute('SELECT id FROM users WHERE email=?', [account.email]);
    await connection.execute(`INSERT INTO individual_course_enrollments(course_id,student_id,active,enrolled_by) VALUES(?,?,TRUE,?) ON DUPLICATE KEY UPDATE active=TRUE`, [course.id, students[0].id, account.name]);
    await connection.execute(`INSERT IGNORE INTO course_orders(account_id,course_id,course_title,customer_name,customer_email,amount,status) VALUES(?,?,?,?,?,?,?)`, [req.account.id,course.id,course.title,account.name,account.email,course.pricing_model === 'free' ? 0 : course.price,course.pricing_model === 'free' ? 'completed' : 'pending_payment']);
    const [orders] = await connection.execute('SELECT id,status FROM course_orders WHERE account_id=? AND course_id=?', [req.account.id, course.id]);
    await connection.commit();
    res.json({ order: orders[0], destination: !req.account.is_system_admin && req.account.role?.toLowerCase() === 'student' ? '/student/my-courses' : '/admin/my-courses', message: 'Course added to My Courses.' });
  } catch (error) { await connection.rollback(); next(error); } finally { connection.release(); }
});
router.get('/my-courses', ...adminAccess, async (req, res) => {
  const [courses] = await pool.execute(`SELECT c.id,c.title,c.slug,c.description,c.level,c.total_minutes AS totalMinutes,c.category_name AS category,c.feature_image IS NOT NULL AS hasImage,e.enrolled_at AS enrolledAt,
    CASE WHEN o.id IS NOT NULL AND o.status<>'completed' THEN TRUE WHEN e.active=TRUE THEN FALSE ELSE TRUE END AS locked,o.status AS orderStatus,
    (SELECT COUNT(*) FROM individual_course_items i JOIN individual_course_topics t ON t.id=i.topic_id WHERE t.course_id=c.id AND i.item_type='lesson') AS lessons
    FROM admin_accounts a JOIN individual_courses c
    LEFT JOIN users u ON u.email=a.email LEFT JOIN individual_course_enrollments e ON e.course_id=c.id AND e.student_id=u.id
    LEFT JOIN course_orders o ON o.account_id=a.id AND o.course_id=c.id
    WHERE a.id=? AND (e.active=TRUE OR o.status IN ('pending_payment','completed')) ORDER BY COALESCE(o.created_at,e.enrolled_at) DESC`, [req.account.id]);
  res.json({ courses: courses.map(({hasImage,...course}) => ({...course,imageUrl:hasImage ? `/learning/my-courses/${course.id}/image` : null})) });
});
router.get('/my-courses/:id/image', ...adminAccess, async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.status(404).end();
  const [images] = await pool.execute(`SELECT c.feature_image,c.feature_image_mime FROM individual_courses c
    JOIN admin_accounts a ON a.id=?
    LEFT JOIN users u ON u.email=a.email LEFT JOIN individual_course_enrollments e ON e.course_id=c.id AND e.student_id=u.id
    LEFT JOIN course_orders o ON o.account_id=a.id AND o.course_id=c.id
    WHERE c.id=? AND (e.active=TRUE OR o.status IN ('pending_payment','completed')) LIMIT 1`, [req.account.id,req.params.id]);
  if (!images[0]?.feature_image) return res.status(404).end();
  res.set('X-Content-Type-Options','nosniff').type(images[0].feature_image_mime).send(images[0].feature_image);
});
router.get('/my-orders', ...adminAccess, async (req, res) => {
  const [orders] = await pool.execute('SELECT id,course_title AS courseTitle,amount,currency,status,created_at AS createdAt FROM course_orders WHERE account_id=? ORDER BY created_at DESC,id DESC', [req.account.id]);
  res.json({ orders });
});
router.get('/orders', ...pageAccess('orders'), async (_req, res) => {
  const [orders] = await pool.execute('SELECT id,course_title AS courseTitle,customer_name AS customerName,customer_email AS customerEmail,amount,currency,status,created_at AS createdAt FROM course_orders ORDER BY created_at DESC,id DESC');
  res.json({ orders });
});
export default router;
