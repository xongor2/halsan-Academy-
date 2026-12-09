import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('student dashboard scopes course progress and recent orders to signed-in account',async()=>{
 const original=pool.execute;let personalQueries=0;
 pool.execute=async(sql,params)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:6}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:6,role:'Student'}]];
  if(sql.includes('admin_permissions')||sql.includes('JOIN admin_roles'))return [[]];
  assert.deepEqual(params,[6]);personalQueries++;
  if(sql.includes('course_orders')){assert.match(sql,/WHERE account_id=\?/);assert.match(sql,/LIMIT 5/);return [[{id:1,courseTitle:'Mine'}]];}
  assert.match(sql,/WHERE a.id=\? AND e.active=TRUE/);assert.match(sql,/p.student_id=u.id/);
  return [[{id:7,title:'Mine',lessons:4,completed:2}]];
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/learning/dashboard`;
 try{assert.equal((await fetch(base)).status,401);const response=await fetch(base,{headers:{Authorization:'Bearer test'}});assert.equal(response.status,200);const body=await response.json();assert.equal(body.courses[0].completed,2);assert.equal(body.orders.length,1);assert.equal(personalQueries,2);}finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
