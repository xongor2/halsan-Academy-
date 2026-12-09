import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('reports validate period, fill empty dates, separate revenue and require permission',async()=>{
 const original=pool.execute;let allowed=true;const today=new Date().toISOString().slice(0,10);
 pool.execute=async(sql,params)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:1}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:1,is_system_admin:0,role:'Registrar'}]];
  if(sql.includes('admin_permissions'))return [[]];
  if(sql.includes('JOIN admin_roles'))return [allowed?[{page_key:'reports'}]:[]];
  assert.ok(params.length===2||params.length===6);assert.ok(params.every(value=>typeof value==='string'));
  if(sql.includes('FROM course_orders WHERE'))return [[{bucket:today,status:'completed',count:2,amount:'49'},{bucket:today,status:'pending_payment',count:1,amount:'59'}]];
  if(sql.includes('GROUP BY bucket ORDER'))return [[{bucket:today,count:3}]];
  if(sql.includes('FROM admin_accounts'))return [[{count:1}]];
  return [[{id:1,title:'Course',enrollments:3,lessons:4,completedLessons:6,revenue:49}]];
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/admin/reports`;const headers={Authorization:'Bearer test'};
 try{
  assert.equal((await fetch(base)).status,401);assert.equal((await fetch(base+'?days=31',{headers})).status,400);
  const response=await fetch(base+'?days=30',{headers});assert.equal(response.status,200);const body=await response.json();assert.equal(body.series.length,30);assert.equal(body.summary.revenue,49);assert.equal(body.summary.pendingAmount,59);assert.equal(body.summary.orders,3);assert.equal(body.summary.enrollments,3);assert.equal(body.series.at(-1).revenue,49);assert.equal(body.series[0].orders,0);
  allowed=false;assert.equal((await fetch(base,{headers})).status,403);
 }finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
