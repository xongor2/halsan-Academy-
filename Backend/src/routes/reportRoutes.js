import { Router } from 'express';
import pool from '../config/database.js';
import { pageAccess } from '../middleware/adminAccess.js';
const router=Router();
router.get('/',...pageAccess('reports'),async(req,res)=>{
  if (!req.account.is_system_admin && req.account.role?.toLowerCase()==='student') return res.status(403).json({message:'Report access required.'});
  const days=Number(req.query.days||30);
  if(![30,90,365].includes(days))return res.status(400).json({message:'Choose 30, 90 or 365 days.'});
  const end=new Date();const start=new Date(end);start.setUTCDate(start.getUTCDate()-days+1);start.setUTCHours(0,0,0,0);
  const from=start.toISOString().slice(0,19).replace('T',' '),to=end.toISOString().slice(0,19).replace('T',' ');
  const bucket=days===365?'%Y-%m':'%Y-%m-%d';
  const [orders,enrollments,students,performance]=await Promise.all([
    pool.execute(`SELECT DATE_FORMAT(created_at,'${bucket}') AS bucket,status,COUNT(*) AS count,COALESCE(SUM(amount),0) AS amount FROM course_orders WHERE created_at BETWEEN ? AND ? GROUP BY bucket,status ORDER BY bucket`,[from,to]),
    pool.execute(`SELECT DATE_FORMAT(enrolled_at,'${bucket}') AS bucket,COUNT(*) AS count FROM individual_course_enrollments WHERE active=TRUE AND enrolled_at BETWEEN ? AND ? GROUP BY bucket ORDER BY bucket`,[from,to]),
    pool.execute("SELECT COUNT(*) AS count FROM admin_accounts WHERE LOWER(role)='student' AND created_at BETWEEN ? AND ?",[from,to]),
    pool.execute(`SELECT c.id,c.title,c.status,c.pricing_model AS pricingModel,
      (SELECT COUNT(*) FROM individual_course_enrollments e WHERE e.course_id=c.id AND e.active=TRUE AND e.enrolled_at BETWEEN ? AND ?) AS enrollments,
      (SELECT COUNT(*) FROM individual_course_items i JOIN individual_course_topics t ON t.id=i.topic_id WHERE t.course_id=c.id AND i.item_type='lesson') AS lessons,
      (SELECT COUNT(*) FROM individual_course_lesson_progress p JOIN individual_course_items i ON i.id=p.item_id JOIN individual_course_topics t ON t.id=i.topic_id JOIN individual_course_enrollments e ON e.course_id=c.id AND e.student_id=p.student_id AND e.active=TRUE WHERE t.course_id=c.id AND i.item_type='lesson' AND e.enrolled_at BETWEEN ? AND ?) AS completedLessons,
      (SELECT COALESCE(SUM(o.amount),0) FROM course_orders o WHERE o.course_id=c.id AND o.status='completed' AND o.created_at BETWEEN ? AND ?) AS revenue
      FROM individual_courses c ORDER BY enrollments DESC,c.id DESC`,[from,to,from,to,from,to]),
  ]);
  const series=new Map();
  for(let date=new Date(start);date<=end;date.setUTCDate(date.getUTCDate()+1)){
    const key=date.toISOString().slice(0,days===365?7:10);
    if(!series.has(key))series.set(key,{date:key,orders:0,enrollments:0,revenue:0});
  }
  let totalOrders=0,revenue=0,pending=0,pendingAmount=0,completed=0;
  for(const row of orders[0]){
    totalOrders+=Number(row.count);
    const entry=series.get(row.bucket);if(entry)entry.orders+=Number(row.count);
    if(row.status==='completed'){completed+=Number(row.count);revenue+=Number(row.amount);if(entry)entry.revenue+=Number(row.amount);}
    if(row.status==='pending_payment'){pending+=Number(row.count);pendingAmount+=Number(row.amount);}
  }
  let totalEnrollments=0;
  for(const row of enrollments[0]){totalEnrollments+=Number(row.count);const entry=series.get(row.bucket);if(entry)entry.enrollments+=Number(row.count);}
  res.json({days,from:start.toISOString(),to:end.toISOString(),summary:{students:Number(students[0][0].count),enrollments:totalEnrollments,orders:totalOrders,revenue,pending,pendingAmount,completed},series:[...series.values()],courses:performance[0]});
});
export default router;
