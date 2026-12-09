import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';

test('order actions enforce permission and atomically update access and status',async()=>{
 const original=pool.execute, originalGet=pool.getConnection;
 let allowed=false,missing=false,fail=false,commits=0,rollbacks=0,queries=[];
 pool.execute=async sql=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:4}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:4,name:'Admin',role:'Main Admin',is_system_admin:allowed?1:0}]];
  return [[]];
 };
 pool.getConnection=async()=>({beginTransaction:async()=>{},commit:async()=>{commits++;},rollback:async()=>{rollbacks++;},release(){},execute:async(sql,params)=>{
  queries.push([sql,params]);
  if(sql.includes('FROM course_orders'))return [missing?[]:[{id:2,account_id:7,course_id:9}]];
  if(sql.includes('SELECT name,email'))return [[{name:'Student',email:'student@test.test'}]];
  if(sql.includes('FROM individual_courses'))return [[{id:9}]];
  if(sql.includes('SELECT id FROM users'))return [[{id:8}]];
  if(fail&&sql.includes('UPDATE course_orders'))throw new Error('test failure');
  return [{}];
 }});
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const send=(status,id=2)=>fetch(`http://127.0.0.1:${server.address().port}/api/learning/orders/${id}/status`,{method:'PATCH',headers:{Authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify({status})});
 try{
  assert.equal((await send('completed')).status,403);assert.equal(queries.length,0);
  allowed=true;
  assert.equal((await send('invalid')).status,400);
  assert.equal((await send('completed',0)).status,400);
  assert.equal((await send('completed')).status,200);
  assert.ok(queries.some(([sql,p])=>sql.includes('INSERT INTO individual_course_enrollments')&&p[0]===9&&p[1]===8));
  assert.equal(commits,1);queries=[];
  assert.equal((await send('cancelled')).status,200);
  assert.ok(queries.some(([sql,p])=>sql.includes('SET e.active=FALSE')&&p[0]===9&&p[1]==='student@test.test'));
  assert.ok(queries.some(([sql,p])=>sql.includes('UPDATE course_orders')&&p[0]==='cancelled'));
  assert.equal(commits,2);
  queries=[];
  assert.equal((await send('pending_payment')).status,200);
  assert.ok(queries.some(([sql,p])=>sql.includes('SET e.active=FALSE')&&p[0]===9));
  assert.ok(queries.some(([sql,p])=>sql.includes('UPDATE course_orders')&&p[0]==='pending_payment'));
  assert.equal(commits,3);
  missing=true;assert.equal((await send('completed')).status,404);assert.equal(rollbacks,1);
  missing=false;fail=true;assert.equal((await send('completed')).status,500);assert.equal(commits,3);assert.equal(rollbacks,2);
 }finally{pool.execute=original;pool.getConnection=originalGet;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
