import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import app from '../src/app.js';
import pool from '../src/config/database.js';
test('Settings lists handle JSON objects, text and buffers',async()=>{
 const original=pool.execute;let format='object';
 pool.execute=async(sql)=>{
  if(sql.includes('portal_sessions'))return [[{account_type:'admin',account_id:1}]];
  if(sql.includes('SELECT * FROM admin_accounts'))return [[{id:1,is_system_admin:true,name:'Admin'}]];
  if(sql.includes('admin_permissions'))return [[]];
  if(sql.includes('FROM site_documents d')){const value={title:'Test title',name:'Popup',status:'Draft'};return [[{id:2,payload:format==='object'?value:format==='buffer'?Buffer.from(JSON.stringify(value)):JSON.stringify(value),author:'Admin'}]];}
  throw Error(sql);
 };
 const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/settings/admin/documents/`;
 try{for(format of ['object','text','buffer'])for(const kind of ['news','popups','announcements']){const res=await fetch(base+kind,{headers:{Authorization:'Bearer test'}});assert.equal(res.status,200);const rows=await res.json();assert.equal(rows[0].title,'Test title');assert.equal(rows[0].id,2);}}finally{pool.execute=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
