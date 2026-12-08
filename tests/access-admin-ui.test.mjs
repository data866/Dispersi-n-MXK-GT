import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {openAccessAdmin} from '../public/access-admin.mjs';
test('editable dialog saves selected rights, renders email as text, and protects administrator row',async()=>{
 const dom=new JSDOM('<div id="tools"></div>',{url:'https://example.test'}),oldDocument=globalThis.document,oldFetch=globalThis.fetch,oldConfirm=globalThis.confirm;
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 globalThis.document=dom.window.document;globalThis.confirm=()=>true;
 const root=document.getElementById('tools').attachShadow({mode:'open'});const posts=[];
 const admin={email:'data@maxikash.mx',principal:true,distribuidores:true,cartera:true,descargaCartera:true,administrar:true};
 globalThis.fetch=async(url,options)=>{if(options.method==='POST'){posts.push(JSON.parse(options.body));return Response.json({ok:true});}return Response.json(url.includes('view=logs')?{events:[],cursor:null}:{users:[admin],revision:null});};
 try{
  await openAccessAdmin(root);const dialog=root.querySelector('dialog');assert.ok(dialog.open);assert.equal(root.querySelectorAll('.admin-remove').length,0);
  const form=root.querySelector('form');form.elements.email.value='New@Example.test';form.elements.cartera.checked=true;form.elements.descargaCartera.checked=true;
  await form.onsubmit({preventDefault(){}});assert.equal(posts[0].email,'new@example.test');assert.equal(posts[0].rights.cartera,true);assert.equal(posts[0].rights.distribuidores,false);assert.equal(posts[0].rights.administrar,false);
  await root.querySelector('[data-tab="logs"]').onclick();assert.match(root.querySelector('[data-logs]').textContent,/Todavía no hay ingresos/);
 }finally{globalThis.document=oldDocument;globalThis.fetch=oldFetch;globalThis.confirm=oldConfirm;dom.window.close();}
});
