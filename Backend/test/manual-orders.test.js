import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('manual orders validate, use database prices, prevent duplicates and grant completed access',async()=>{
 const original=pool.execute,get=pool.getConnection;let allowed=false,duplicate=false,queries=[],commits=0;
 pool.execute=async sql=>sql.includes('portal_sessions')?[[{account_type:'admin',account_id:4}]]:sql.includes('SELECT * FROM admin_accounts')?[[{id:4,name:'Admin',role:'Main Admin',is_system_admin:allowed?1:0}]]:[[]];
 pool.getConnection=async()=>({beginTransaction:async()=>{},commit:async()=>{commits++;},rollback:async()=>{},release(){},execute:async(sql,params)=>{
 queries.push([sql,params]);
 if(sql.includes('SELECT name,email'))return [[{name:'Student',email:'student@test.test'}]];
 if(sql.includes('FROM individual_courses'))return [[{id:9,title:'Python',pricing_model:'paid',price:'59.00'}]];
 if(sql.includes('FROM course_orders'))return [duplicate?[{id:2}]:[]];
 if(sql.includes('SELECT id FROM users'))return [[{id:8}]];
 return [{insertId:2}];
 }});
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const send=body=>fetch(`http://127.0.0.1:${server.address().port}/api/learning/orders`,{method:'POST',headers:{Authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
 const order={accountId:7,courseId:9,status:'pending_payment',amount:0};
 assert.equal((await send(order)).status,403);assert.equal(queries.length,0);allowed=true;
 assert.equal((await send({...order,accountId:0})).status,400);
 assert.equal((await send(order)).status,201);
 assert.ok(queries.some(([sql,p])=>sql.includes('INSERT INTO course_orders')&&p[5]==='59.00'));
 assert.ok(!queries.some(([sql])=>sql.includes('INSERT INTO individual_course_enrollments')));queries=[];
 assert.equal((await send({...order,status:'completed'})).status,201);
 assert.ok(queries.some(([sql,p])=>sql.includes('INSERT INTO individual_course_enrollments')&&p[0]===9&&p[1]===8));
 duplicate=true;assert.equal((await send(order)).status,409);assert.equal(commits,2);
 }finally{pool.execute=original;pool.getConnection=get;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
