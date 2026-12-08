import test from 'node:test';
import assert from 'node:assert/strict';
import {getSession,newSession,seal,ORIGIN} from '../lib/session.mjs';
import {permissions} from '../lib/policy.mjs';
import {readAccessState,recordAccess,readAccessLog} from '../lib/access-store.mjs';
import {reset} from '@vercel/blob';
import handler from '../api/access-admin.mjs';
process.env.VERCEL_ENV='production';process.env.VERCEL_GIT_COMMIT_REF='main';
process.env.MXK_SESSION_SECRET='test-session-secret-'.repeat(5);
process.env.MXK_ACCESS_POLICY=JSON.stringify(Object.fromEntries(Array.from({length:27},(_,i)=>[i?'member'+i+'@example.test':'data@maxikash.mx',{principal:true,distribuidores:false,cartera:false,descargaCartera:false,administrar:i===0}])));
function req(email,body,origin=ORIGIN){return {method:body?'POST':'GET',url:'/api/access-admin',headers:{origin,'content-type':'application/json',...(email?{cookie:'__Host-mxkgt='+seal(newSession({email,sub:email,exp:Math.floor(Date.now()/1000)+3600}))}:{})},body};}
async function call(request){const response={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},end(s){this.body=JSON.parse(s);}};await handler(request,response);return response;}
const rights={principal:true,distribuidores:true,cartera:true,descargaCartera:true,administrar:false};
test('only administrator can read or edit; cross origin and admin deletion denied',async()=>{
 reset();assert.equal((await call(req(null))).statusCode,401);assert.equal((await call(req('member1@example.test'))).statusCode,403);
 assert.equal((await call(req('data@maxikash.mx',{action:'remove',email:'member1@example.test',revision:null},'https://evil.test'))).statusCode,403);
 assert.equal((await call(req('data@maxikash.mx',{action:'remove',email:'data@maxikash.mx',revision:null}))).statusCode,400);
});
test('add normalized email, persist rights, reject stale writes and revoke an existing session',async()=>{
 reset();let result=await call(req('data@maxikash.mx',{action:'save',email:' New.User@Example.test ',rights,revision:null}));assert.equal(result.statusCode,200);
 assert.deepEqual(await permissions('new.user@example.test'),rights);
 const session=req('new.user@example.test');assert.ok(await getSession(session));
 assert.equal((await call(req('data@maxikash.mx',{action:'remove',email:'new.user@example.test',revision:null}))).statusCode,409);
 const state=await readAccessState();assert.equal((await call(req('data@maxikash.mx',{action:'remove',email:'new.user@example.test',revision:state.revision}))).statusCode,200);
 assert.equal(await getSession(session),null);assert.equal(await permissions('member1@example.test')!==null,true);assert.equal((await readAccessState()).changes.length,2);
});
test('invalid combinations and admin escalation rejected; logs persisted and paginated',async()=>{
 reset();for(const bad of [{...rights,cartera:false},{...rights,administrar:true}])assert.equal((await call(req('data@maxikash.mx',{action:'save',email:'new@example.test',rights:bad,revision:null}))).statusCode,400);
 for(let i=0;i<23;i++)await recordAccess('Inicio de sesión','member'+i+'@example.test');
 const first=await readAccessLog();assert.equal(first.events.length,20);assert.ok(first.cursor);const second=await readAccessLog(first.cursor);assert.equal(second.events.length,3);
 assert.equal((await call({...req('member1@example.test'),url:'/api/access-admin?view=logs'})).statusCode,403);
});
