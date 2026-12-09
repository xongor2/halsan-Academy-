import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('enrollment authenticates, uses server price, commits once and scopes personal records', async()=>{
 const execute=pool.execute, get=pool.getConnection;
 let paid=false,hidden=false,failOrder=false,commits=0,rollbacks=0;
 const orders=new Map();
 pool.execute=async(sql,params)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:4}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:4,name:'Student',email:'student@example.test',role:'Student',is_system_admin:0}]];
  if(sql.includes('admin_permissions')||sql.includes('JOIN admin_roles'))return [[]];
  if(sql.includes('WHERE account_id=?')||sql.includes('WHERE a.id=?')){assert.deepEqual(params,[4]);return [[]];}
  throw Error(sql);
 };
 pool.getConnection=async()=>({beginTransaction:async()=>{},commit:async()=>{commits++;},rollback:async()=>{rollbacks++;},release(){},execute:async(sql,params)=>{
  if(sql.includes('FROM individual_courses'))return [hidden?[]:[{id:9,title:'Course',price:'59.00',pricing_model:paid?'paid':'free'}]];
  if(sql.includes('SELECT name,email')){assert.deepEqual(params,[4]);return [[{name:'Student',email:'student@example.test'}]];}
  if(sql.includes('SELECT id FROM users'))return [[{id:12}]];
  if(sql.includes('INSERT INTO individual_course_enrollments')){assert.deepEqual(params,[9,12,'Student']);return [{}];}
  if(sql.includes('INSERT IGNORE INTO course_orders')){
   if(failOrder)throw Error('Order failure');assert.equal(params[0],4);assert.equal(Number(params[5]),paid?59:0);
   if(!orders.has(params[6]))orders.set(params[6],{id:orders.size+1,status:params[6]});return [{}];
  }
  if(sql.includes('SELECT id,status'))return [[orders.get(paid?'pending_payment':'completed')]];
  if(sql.includes('INSERT IGNORE INTO users'))return [{}];
  throw Error(sql);
 }});
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/learning`;const headers={Authorization:'Bearer test', 'Content-Type':'application/json'};
 try {
  assert.equal((await fetch(base+'/enroll/course',{method:'POST'})).status,401);
  for(let i=0;i<2;i++){const res=await fetch(base+'/enroll/course',{method:'POST',headers,body:JSON.stringify({accountId:999,price:0})});assert.equal(res.status,200);assert.equal((await res.json()).order.status,'completed');}
  assert.equal(orders.size,1);paid=true;
  assert.equal((await (await fetch(base+'/enroll/course',{method:'POST',headers})).json()).order.status,'pending_payment');
  assert.equal(commits,3);hidden=true;assert.equal((await fetch(base+'/enroll/course',{method:'POST',headers})).status,404);hidden=false;failOrder=true;assert.equal((await fetch(base+'/enroll/course',{method:'POST',headers})).status,500);assert.equal(rollbacks,2);
  assert.equal((await fetch(base+'/my-courses',{headers})).status,200);assert.equal((await fetch(base+'/my-orders',{headers})).status,200);assert.equal((await fetch(base+'/orders',{headers})).status,403);
 }finally{pool.execute=execute;pool.getConnection=get;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
