import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('profile image reads and writes only the signed-in account',async()=>{
 const original=pool.execute;let avatar='';
 pool.execute=async(sql,params)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:6}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:6,role:'Student'}]];
  if(sql.includes('admin_permissions')||sql.includes('JOIN admin_roles'))return [[]];
  if(sql.startsWith('SELECT image')){assert.deepEqual(params,[6]);return [avatar?[{image:avatar}]:[]];}
  if(sql.startsWith('INSERT INTO account_profile_images')){assert.equal(params[0],6);avatar=params[1];return [{}];}
  if(sql.startsWith('DELETE FROM account_profile_images')){assert.deepEqual(params,[6]);avatar='';return [{}];}
  throw Error(sql);
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/profile-image`;const headers={Authorization:'Bearer test','Content-Type':'application/json'};
 try {
  assert.equal((await fetch(base)).status,401);
  assert.equal((await fetch(base,{method:'PUT',headers,body:JSON.stringify({avatar:'https://example.test/x'})})).status,400);
  const image='data:image/png;base64,aGVsbG8=';
  assert.equal((await fetch(base,{method:'PUT',headers,body:JSON.stringify({avatar:image,accountId:999})})).status,200);
  assert.equal((await(await fetch(base,{headers})).json()).avatar,image);
  assert.equal((await fetch(base,{method:'PUT',headers,body:JSON.stringify({avatar:''})})).status,200);
  assert.equal(avatar,'');
 }finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
