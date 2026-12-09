import { Router } from 'express';
import pool from '../config/database.js';
import { pageAccess } from '../middleware/adminAccess.js';
const router=Router();
router.get('/',...pageAccess('dashboard'),async(req,res)=>{
  if (!req.account.is_system_admin && req.account.role?.toLowerCase() === 'student') return res.status(403).json({message:'Administrator dashboard access required.'});
  const results=await Promise.all([
    pool.execute(`SELECT COUNT(*) AS students,SUM(created_at>=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 30 DAY)) AS newStudents FROM admin_accounts WHERE LOWER(role)='student'`),
    pool.execute(`SELECT COUNT(*) AS courses,SUM(status='published') AS published,SUM(status='draft') AS drafts FROM individual_courses`),
    pool.execute(`SELECT COUNT(*) AS enrollments FROM individual_course_enrollments WHERE active=TRUE`),
    pool.execute(`SELECT COUNT(*) AS orders,COALESCE(SUM(CASE WHEN status='completed' THEN amount ELSE 0 END),0) AS revenue,SUM(status='pending_payment') AS pending,COALESCE(SUM(CASE WHEN status='pending_payment' THEN amount ELSE 0 END),0) AS pendingAmount FROM course_orders`),
    pool.execute(`SELECT DATE_FORMAT(created_at,'%Y-%m') AS month,COUNT(*) AS orders,COALESCE(SUM(CASE WHEN status='completed' THEN amount ELSE 0 END),0) AS revenue FROM course_orders WHERE created_at>=DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(),INTERVAL 5 MONTH),'%Y-%m-01') GROUP BY month ORDER BY month`),
    pool.execute(`SELECT c.id,c.title,c.status,c.pricing_model AS pricingModel,c.price,COUNT(e.id) AS enrollments FROM individual_courses c LEFT JOIN individual_course_enrollments e ON e.course_id=c.id AND e.active=TRUE GROUP BY c.id ORDER BY enrollments DESC,c.id DESC LIMIT 5`),
    pool.execute(`SELECT id,course_title AS courseTitle,customer_name AS customerName,amount,currency,status,created_at AS createdAt FROM course_orders ORDER BY created_at DESC,id DESC LIMIT 6`),
    pool.execute(`SELECT name,role,created_at AS createdAt FROM admin_accounts WHERE LOWER(role)='student' ORDER BY created_at DESC,id DESC LIMIT 5`),
  ]);
  res.json({summary:{...results[0][0][0],...results[1][0][0],...results[2][0][0],...results[3][0][0]},trend:results[4][0],topCourses:results[5][0],recentOrders:results[6][0],recentStudents:results[7][0],asOf:new Date().toISOString()});
});
export default router;
