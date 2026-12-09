import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('player protects content, hides quiz answers, grades and records progress',async()=>{
 const original=pool.execute;let member=true;let writes=0;
 pool.execute=async(sql,params)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:4}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:4,role:'Student'}]];
  if(sql.includes('admin_permissions')||sql.includes('JOIN admin_roles'))return [[]];
  if(sql.includes('u.id AS studentId')){assert.deepEqual(params,[4,'course']);return [member?[{id:7,title:'Course',level:'beginner',studentId:8}]:[]];}
  if(sql.includes('EXISTS(SELECT')){assert.deepEqual(params,[8,7]);return [[{topicId:1,topicTitle:'Chapter',id:10,type:'lesson',title:'Lesson',format:'text',content:'Private text',completed:1},{topicId:1,topicTitle:'Chapter',id:11,type:'quiz',title:'Quiz',content:JSON.stringify({questions:[{text:'Q',options:['A','B'],correctIndex:1}]})}]];}
  if(sql.includes('INSERT IGNORE')){assert.deepEqual(params,[8,'10',7]);writes++;return [{affectedRows:1}];}
  if(sql.includes('SELECT i.content'))return [[{content:JSON.stringify({questions:[{text:'Q',options:['A','B'],correctIndex:1}]})}]];
  throw Error(sql);
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/player/course`;const headers={Authorization:'Bearer test','Content-Type':'application/json'};
 try{
  assert.equal((await fetch(base)).status,401);
  const response=await fetch(base,{headers});assert.equal(response.status,200);const body=await response.json();assert.equal(body.course.topics[0].items[0].content,'Private text');assert.equal(body.course.topics[0].items[1].questions[0].correctIndex,undefined);assert.equal(body.course.topics[0].items[1].content,null);
  assert.equal((await fetch(base+'/items/10/complete',{method:'POST',headers})).status,200);assert.equal(writes,1);
  const score=await(await fetch(base+'/items/11/quiz',{method:'POST',headers,body:JSON.stringify({answers:[1]})})).json();assert.deepEqual(score,{correct:1,total:1});
  assert.equal((await fetch(base+'/items/11/quiz',{method:'POST',headers,body:JSON.stringify({answers:[]})})).status,400);
  member=false;assert.equal((await fetch(base,{headers})).status,403);assert.equal((await fetch(base+'/items/10/complete',{method:'POST',headers})).status,403);assert.equal(writes,1);
 }finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
