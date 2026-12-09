import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('public course detail filters visibility and returns curriculum without lesson content', async () => {
 const original=pool.execute;
 pool.execute=async(sql,params)=>{
  assert.doesNotMatch(sql,/i\.content|password|email|SELECT \*/i);
  if(sql.includes('FROM individual_courses')) {
   assert.match(sql,/slug=\? AND status='published' AND visibility='public'/);
   return [params[0]==='public-course'?[{id:7,title:'Public course',slug:'public-course',price:'49',hasImage:1}]:[]];
  }
  assert.deepEqual(params,[7]);
  return [[{topicId:1,topicTitle:'Chapter one',id:10,title:'Lesson one',type:'lesson',durationMinutes:20},{topicId:1,topicTitle:'Chapter one',id:11,title:'Quiz',type:'quiz'},{topicId:2,topicTitle:'Empty chapter',id:null}]];
 };
 const server=createServer(app);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=`http://127.0.0.1:${server.address().port}/api/courses/`;
 try {
  const response=await fetch(base+'public-course');assert.equal(response.status,200);
  const {course}=await response.json();assert.equal(course.price,49);assert.equal(course.topics.length,2);assert.equal(course.topics[0].items.length,2);assert.equal(course.topics[1].items.length,0);assert.equal(course.topics[0].items[0].content,undefined);
  assert.equal((await fetch(base+'draft-course')).status,404);
 } finally {pool.execute=original;server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
