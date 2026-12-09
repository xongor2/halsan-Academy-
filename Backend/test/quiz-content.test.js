import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeQuiz } from '../src/config/quizContent.js';
import { getIndividualCourse } from '../src/controllers/individualCourseController.js';
import pool from '../src/config/database.js';

test('quiz validates options and correct answers and survives admin reload', async () => {
 const questions=normalizeQuiz([{text:' What is RAM? ',options:[' Working memory ','Permanent storage'],correctIndex:0}]);
 assert.equal(questions[0].text,'What is RAM?');
 for(const input of [[],[{text:'Q',options:['A','a'],correctIndex:0}],[{text:'Q',options:['A','B'],correctIndex:-1}],[{text:'Q',options:['','B'],correctIndex:0}]]) assert.throws(()=>normalizeQuiz(input),{status:400});
 const original=pool.execute;
 pool.execute=async(sql)=>{
  if(sql.includes('FROM individual_courses'))return [[{id:1,title:'Course',price:0}]];
  if(sql.includes('category_id'))return [[]];
  return [[{topicId:1,topicTitle:'Chapter',id:2,type:'quiz',title:'Quiz',content:JSON.stringify({version:1,questions})}]];
 };
 try {
  let body;
  await getIndividualCourse({params:{id:'1'}},{json(value){body=value;}},error=>{throw error;});
  assert.deepEqual(body.course.topics[0].items[0].questions,questions);
  assert.equal(body.course.topics[0].items[0].content,null);
 } finally {pool.execute=original;}
});
