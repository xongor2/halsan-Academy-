import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('paid checkout creates pending order without enrollment using database price',async()=>{
 const execute=pool.execute,get=pool.getConnection;let committed=false,billingSaved=false;
 pool.execute=async(sql)=>{if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:4}]];if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:4,role:'Student'}]];return [[]];};
 pool.getConnection=async()=>({beginTransaction:async()=>{},commit:async()=>{committed=true;},rollback:async()=>{},release(){},execute:async(sql,params)=>{
 if(sql.includes('INSERT INTO account_billing_info')){assert.deepEqual(params,[4,'Student','Somalia','Abudwak']);billingSaved=true;}
 if(sql.includes('SELECT name,email'))return [[{name:'Student',email:'student@test.test'}]];
 if(sql.includes('FROM individual_courses'))return [[{id:1,title:'Paid',pricing_model:'paid',price:'59.00'}]];
 if(sql.includes('SELECT id FROM users'))return [[{id:8}]];
 if(sql.includes('SELECT id,status'))return [[{id:2,status:'pending_payment'}]];
 assert.ok(!sql.includes('INSERT INTO individual_course_enrollments'));
 if(sql.includes('INSERT IGNORE INTO course_orders')){assert.equal(params[5],'59.00');assert.equal(params[6],'pending_payment');}
 return [{}];
 }});
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await fetch(`http://127.0.0.1:${server.address().port}/api/learning/checkout`,{method:'POST',headers:{Authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify({courseIds:[1],billing:{fullName:'Student',country:'Somalia',city:'Abudwak'},method:'EVC Plus',phone:'252615000000',price:0})});assert.equal(response.status,200);assert.equal((await response.json()).orders[0].status,'pending_payment');assert.ok(committed);assert.ok(billingSaved);}finally{pool.execute=execute;pool.getConnection=get;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
