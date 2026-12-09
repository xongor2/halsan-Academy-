import assert from 'node:assert/strict';
import test from 'node:test';
import {validateDocument} from '../src/routes/settingsRoutes.js';
test('announcements validate selected role and recipient membership',async()=>{
 let member=true;
 const connection={execute:async(sql,params)=>{
 if(sql.includes('admin_roles'))return [params[0]==='Student'?[{name:'Student'}]:[]];
 assert.match(sql,/admin_accounts WHERE id=\? AND role=\?/);assert.deepEqual(params,[4,'Student']);return [member?[{name:'Student Example'}]:[]];
 }};
 const input={audience:'Student',recipientType:'Individual',recipientId:4,message:'Hello'};
 const result=await validateDocument('announcements',input,connection);assert.equal(result.recipientName,'Student Example');
 member=false;await assert.rejects(validateDocument('announcements',input,connection),/does not belong/);
 await assert.rejects(validateDocument('announcements',{...input,audience:'Unknown'},connection),/existing role/);
 await assert.rejects(validateDocument('announcements',{...input,audience:'Main Admin'},connection),/cannot be selected/);
 await assert.rejects(validateDocument('announcements',{...input,audience:'MAIN ADMIN'},connection),/cannot be selected/);
 const group=await validateDocument('announcements',{...input,recipientType:'Group'},connection);assert.equal(group.recipientId,null);
});
