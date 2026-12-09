import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
import {discountCents,loadCoupon} from '../src/routes/couponRoutes.js';
test('discount math clamps to price, rounds cents and excludes free courses',()=>{
 assert.deepEqual(discountCents({pricing_model:'paid',price:'59.00'},{discount_type:'percent',discount_value:20}),{amount:4720,discount:1180});
 assert.deepEqual(discountCents({pricing_model:'paid',price:5},{discount_type:'fixed',discount_value:10}),{amount:0,discount:500});
 assert.equal(discountCents({pricing_model:'free',price:59},{discount_type:'percent',discount_value:100}).amount,0);
});
test('coupon rejects disabled, future and expired codes',async()=>{
 for(const row of [null,{active:0},{active:1,starts_at:'2099-01-01'},{active:1,expires_at:'2000-01-01'}])await assert.rejects(loadCoupon({execute:async()=>[row?[row]:[]]},'SAVE'),{status:400});
});
test('coupon APIs protect management and checkout snapshots discount under transaction',async()=>{
 const original=pool.execute,get=pool.getConnection;let admin=false,limit=10,used=0,commits=0,rollback=0,enrollments=0,redemptions=0,percent=20;
 const row=()=>({id:3,code:'SAVE',active:1,discount_type:'percent',discount_value:percent,usage_limit:limit});
 pool.execute=async(sql,params)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:4}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:4,name:'Student',role:'Student',is_system_admin:admin?1:0}]];
  if(sql.includes('admin_permissions')||sql.includes('JOIN admin_roles'))return [[]];
  if(sql.startsWith('INSERT INTO coupons')){assert.equal(params[0],'SAVE');return [{insertId:3}];}
  if(sql.includes('FROM coupons WHERE'))return [[row()]];
  if(sql.includes('COUNT(*) AS used'))return [[{used}]];
  if(sql.includes('FROM individual_courses'))return [[{id:1,price:'59.00',pricing_model:'paid'}]];
  if(sql.includes('FROM course_orders'))return [[]];
  throw Error(sql);
 };
 pool.getConnection=async()=>({beginTransaction:async()=>{},commit:async()=>{commits++;},rollback:async()=>{rollback++;},release(){},execute:async(sql,params)=>{
  if(sql.includes('SELECT name,email'))return [[{name:'Student',email:'student@test.test'}]];
  if(sql.includes('FROM individual_courses'))return [[{id:1,title:'Python',price:'59.00',pricing_model:'paid'}]];
  if(sql.includes('FROM coupons WHERE')){assert.ok(sql.endsWith('FOR UPDATE'));return [[row()]];}
  if(sql.includes('COUNT(*) AS used'))return [[{used}]];
  if(sql.includes('SELECT id FROM course_orders'))return [[]];
  if(sql.includes('SELECT id FROM users'))return [[{id:8}]];
  if(sql.includes('INSERT IGNORE INTO course_orders')){assert.equal(params[5],percent===100?0:47.2);assert.equal(params[6],percent===100?'completed':'pending_payment');}
  if(sql.includes('SELECT id,status'))return [[{id:2,status:percent===100?'completed':'pending_payment'}]];
  if(sql.includes('INSERT INTO coupon_redemptions')){redemptions++;assert.equal(params[3],percent===100?59:11.8);}
  if(sql.includes('INSERT INTO individual_course_enrollments'))enrollments++;
  return [{}];
 }});
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api`,headers={Authorization:'Bearer test','Content-Type':'application/json'};
 const post=(path,body)=>fetch(base+path,{method:'POST',headers,body:JSON.stringify(body)});
 try{
 const coupon={code:'save',discount_type:'percent',discount_value:20,usage_limit:10,active:true};
 assert.equal((await post('/admin/coupons',coupon)).status,403);admin=true;
 assert.equal((await post('/admin/coupons',{...coupon,discount_value:101})).status,400);
 assert.equal((await post('/admin/coupons',coupon)).status,201);admin=false;
 const preview=await post('/learning/coupon-preview',{code:'SAVE',courseIds:[1]});assert.equal(preview.status,200);assert.equal((await preview.json()).discount,1180);
 const checkout={courseIds:[1],couponCode:'SAVE',billing:{fullName:'Student',country:'Somalia',city:'Abudwak'},method:'EVC Plus',phone:'252615000000'};
 assert.equal((await post('/learning/checkout',checkout)).status,200);assert.equal(redemptions,1);assert.equal(enrollments,0);
 used=10;assert.equal((await post('/learning/checkout',checkout)).status,400);assert.equal(commits,1);assert.equal(rollback,1);
 used=0;percent=100;assert.equal((await post('/learning/checkout',checkout)).status,200);assert.equal(enrollments,1);assert.equal(redemptions,2);
 }finally{pool.execute=original;pool.getConnection=get;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
