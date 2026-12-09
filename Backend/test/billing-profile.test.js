import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('personal billing loads previous checkout, saves own account and validates fields',async()=>{
 const original=pool.execute;let saved=null;
 pool.execute=async(sql,params)=>{
 if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:4}]];
 if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:4,name:'Student',role:'Student'}]];
 if(sql.includes('admin_permissions')||sql.includes('JOIN admin_roles'))return [[]];
 if(sql.includes('SELECT full_name')){assert.deepEqual(params,[4]);return [saved?[saved]:[]];}
 if(sql.includes('FROM course_order_billing')){assert.deepEqual(params,[4]);return [[{fullName:'Student',country:'Somalia',city:'Mogadishu'}]];}
 if(sql.includes('INSERT INTO account_billing_info')){assert.equal(params[0],4);saved={fullName:params[1],country:params[2],city:params[3]};return [{}];}
 throw Error(sql);
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/api/profile-image/billing`,headers={Authorization:'Bearer test','Content-Type':'application/json'};
 try{
 assert.equal((await fetch(url)).status,401);
 assert.equal((await(await fetch(url,{headers})).json()).billing.city,'Mogadishu');
 const put=value=>fetch(url,{method:'PUT',headers,body:JSON.stringify(value)});
 assert.equal((await put({fullName:'Student',country:'Somalia',city:''})).status,400);
 assert.equal((await put({accountId:99,fullName:' Student ',country:'Somalia',city:'Hargeisa'})).status,200);
 assert.equal((await(await fetch(url,{headers})).json()).billing.city,'Hargeisa');assert.equal(saved.fullName,'Student');
 }finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
