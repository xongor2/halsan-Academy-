import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('admin overview aggregates real records and blocks students',async()=>{
 const original=pool.execute;let student=false;let queries=0;
 pool.execute=async(sql)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:1}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:1,is_system_admin:student?0:1,role:student?'Student':'Main Admin'}]];
  if(sql.includes('admin_permissions'))return [[]];
  if(sql.includes('JOIN admin_roles'))return [[{page_key:'dashboard'}]];
  queries++;
  if(sql.includes('AS newStudents'))return [[{students:3,newStudents:1}]];
  if(sql.includes('AS drafts'))return [[{courses:2,published:1,drafts:1}]];
  if(sql.includes('COUNT(*) AS enrollments'))return [[{enrollments:4}]];
  if(sql.includes('AS pendingAmount')){assert.match(sql,/status='completed' THEN amount/);return [[{orders:3,revenue:'49.00',pending:1,pendingAmount:'59.00'}]];}
  return [[]];
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/admin/dashboard`;const headers={Authorization:'Bearer test'};
 try{assert.equal((await fetch(base)).status,401);const response=await fetch(base,{headers});assert.equal(response.status,200);const body=await response.json();assert.equal(body.summary.students,3);assert.equal(body.summary.revenue,'49.00');assert.equal(queries,8);student=true;assert.equal((await fetch(base,{headers})).status,403);assert.equal(queries,8);}finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
