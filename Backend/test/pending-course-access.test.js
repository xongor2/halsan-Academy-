import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('pending order overrides an active enrollment on every player endpoint',async()=>{
 const original=pool.execute;let status='pending_payment',contentReads=0;
 pool.execute=async(sql)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:4}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:4,role:'Student'}]];
  if(sql.includes('admin_permissions')||sql.includes('JOIN admin_roles'))return [[]];
  if(sql.includes('u.id AS studentId')){
   assert.ok(sql.includes('e.active=TRUE'));
   assert.ok(sql.includes("o.account_id=a.id AND o.course_id=c.id AND o.status<>'completed'"));
   return [status==='completed'?[{id:9,studentId:8,title:'Course'}]:[]];
  }
  if(sql.includes('EXISTS(SELECT')){contentReads++;return [[]];}
  throw Error('Unexpected protected content access');
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}/api/player/course`,headers={Authorization:'Bearer test','Content-Type':'application/json'};
 try{
  for(const [suffix,method] of [['','GET'],['/items/1/complete','POST'],['/items/1/quiz','POST']])assert.equal((await fetch(base+suffix,{method,headers})).status,403);
  assert.equal(contentReads,0);status='completed';assert.equal((await fetch(base,{headers})).status,200);assert.equal(contentReads,1);
  status='cancelled';assert.equal((await fetch(base,{headers})).status,403);
 }finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
