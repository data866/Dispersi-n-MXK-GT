const ADMIN='data@maxikash.mx';
const fields=[['principal','Portal principal'],['distribuidores','Distribuidores'],['cartera','Cartera'],['descargaCartera','Descarga Cartera']];
async function api(body,query=''){
 const response=await fetch('/api/access-admin'+query,{cache:'no-store',credentials:'same-origin',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||'No fue posible completar la operación.');
 return result;
}
export async function openAccessAdmin(root){
 let dialog=root.querySelector('dialog[data-access-admin]');
 if(dialog){dialog.showModal();return;}
 root.querySelector('dialog')?.remove();
 dialog=document.createElement('dialog');dialog.dataset.accessAdmin='true';
 dialog.innerHTML=`<style>
 dialog[data-access-admin]{width:min(1100px,94vw);max-height:86vh;box-sizing:border-box;padding:24px;border-radius:18px;font:14px Arial;color:#132d53;border:1px solid #cfdbed;box-shadow:0 18px 70px #001b4f44}
 dialog::backdrop{background:#061e4970}h2{margin:0 0 8px;color:#0047bb}h3{color:#06388e}p{line-height:1.5}.admin-top{display:flex;justify-content:space-between;align-items:start;gap:15px}.admin-note{color:#5d708c;font-size:12px}.admin-form{background:#f2f6fc;border:1px solid #dae4f1;border-radius:12px;padding:16px;margin:16px 0}.admin-form input[type=email]{padding:10px;width:min(420px,90%);border:1px solid #b9cae2;border-radius:8px}.admin-rights{display:flex;gap:16px;flex-wrap:wrap;margin:16px 0}.admin-rights label{display:flex;gap:6px;align-items:center}.admin-actions{display:flex;gap:10px;flex-wrap:wrap}button{font:inherit;padding:8px 12px}button.admin-save{background:#0047bb;color:#fff;border-color:#0047bb}button.admin-remove{color:#b42532}input[type=search]{padding:9px;border:1px solid #bdcce1;border-radius:8px;width:min(380px,90%)}.admin-scroll{overflow:auto;max-height:310px;border:1px solid #e2e9f2;border-radius:8px;margin-top:12px}table{width:100%;border-collapse:collapse;white-space:nowrap}th{background:#f2f6fc;position:sticky;top:0}td,th{padding:10px;text-align:left;border-bottom:1px solid #e2e9f2}.admin-status{min-height:21px;color:#0047bb}button:disabled{opacity:.5;cursor:wait}.admin-tabs{display:flex;gap:10px;margin-top:20px}button[aria-selected=true]{background:#e8effb;font-weight:bold} [data-panel]{display:block;padding:0}[hidden]{display:none!important}
 </style><div class="admin-top"><div><h2>Administración de accesos</h2><p class="admin-note">Solo ${ADMIN} puede editar este directorio.</p></div><button type="button" data-close>Cerrar</button></div>
 <div class="admin-tabs" role="tablist" aria-label="Administración"><button type="button" role="tab" aria-selected="true" data-tab="users">Correos y permisos</button><button type="button" role="tab" aria-selected="false" data-tab="logs">Bitácora de ingresos</button></div>
 <p class="admin-status" role="status" aria-live="polite"></p>
 <section data-panel="users"><form class="admin-form"><label>Correo de la persona<br><input type="email" name="email" required maxlength="254" autocomplete="off" placeholder="nombre@maxikash.mx"></label><div class="admin-rights">${fields.map(([key,label])=>`<label><input type="checkbox" name="${key}" ${key==='principal'?'checked disabled':''}>${label}</label>`).join('')}</div><div class="admin-actions"><button type="submit" class="admin-save">Guardar acceso</button><button type="button" data-reset>Nuevo correo</button></div><p class="admin-note">Para retirar todos los permisos, usa «Quitar acceso». La cuenta administradora está protegida.</p></form>
 <div class="admin-actions"><input type="search" data-search placeholder="Buscar correo" aria-label="Buscar correo"><button type="button" data-refresh>Actualizar lista</button></div><div class="admin-scroll"><table data-users><thead><tr><th>Correo</th><th>Principal</th><th>Distribuidores</th><th>Cartera</th><th>Descarga</th><th>Acciones</th></tr></thead><tbody></tbody></table></div></section>
 <section data-panel="logs" hidden><p class="admin-note">Nuevos ingresos desde la activación de esta bitácora. Horario de Guatemala (UTC−6). Conservación: 180 días. No incluye contraseñas ni tokens.</p><button type="button" data-log-refresh>Actualizar bitácora</button><div class="admin-scroll"><table data-logs><thead><tr><th>Fecha y hora</th><th>Correo</th><th>Resultado</th></tr></thead><tbody></tbody></table></div><button type="button" data-more hidden>Cargar más</button></section>`;
 root.append(dialog);dialog.showModal();
 const $=selector=>dialog.querySelector(selector),form=$('form'),status=$('[role=status]');
 let users=[],revision=null,cursor=null,events=[],busy=false;
 const message=text=>{status.textContent=text;};
 const lock=value=>{busy=value;dialog.querySelectorAll('button:not([data-close])').forEach(b=>b.disabled=value);};
 function reset(){form.reset();form.elements.principal.checked=true;form.elements.email.readOnly=false;}
 function rows(){
  const body=$('[data-users] tbody');body.replaceChildren();
  const filter=$('[data-search]').value.toLowerCase();
  for(const user of users.filter(u=>u.email.includes(filter))){
   const row=body.insertRow();
   for(const value of [user.email,...fields.map(([key])=>user[key]?'Sí':'—')])row.insertCell().textContent=value;
   const cell=row.insertCell();
   if(user.email===ADMIN){cell.textContent='Administrador protegido';continue;}
   const edit=document.createElement('button');edit.type='button';edit.textContent='Editar';edit.onclick=()=>{form.elements.email.value=user.email;form.elements.email.readOnly=true;for(const [key]of fields)form.elements[key].checked=user[key];message('Editando '+user.email);};cell.append(edit);
   const remove=document.createElement('button');remove.type='button';remove.className='admin-remove';remove.textContent='Quitar acceso';remove.onclick=async()=>{
    if(busy||!confirm('¿Quitar todo el acceso de '+user.email+'?'))return;
    lock(true);try{await api({action:'remove',email:user.email,revision});await refresh();reset();message('Acceso retirado: '+user.email);}catch(e){message(e.message);}finally{lock(false);}
   };cell.append(remove);
  }
 }
 async function refresh(){const data=await api();users=data.users;revision=data.revision;rows();}
 async function logs(more=false){
  const data=await api(null,'?view=logs'+(more&&cursor?'&cursor='+encodeURIComponent(cursor):''));
  events=more?[...events,...data.events]:data.events;cursor=data.cursor;
  const body=$('[data-logs] tbody');body.replaceChildren();
  for(const event of events){const row=body.insertRow();for(const value of [new Date(event.at).toLocaleString('es-MX',{timeZone:'America/Guatemala'}),event.email,event.event])row.insertCell().textContent=value;}
  if(!events.length){const cell=body.insertRow().insertCell();cell.colSpan=3;cell.textContent='Todavía no hay ingresos registrados.';}
  $('[data-more]').hidden=!cursor;
 }
 form.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const email=form.elements.email.value.trim().toLowerCase();
  const rights={...Object.fromEntries(fields.map(([key])=>[key,form.elements[key].checked])),administrar:false};
  if(rights.descargaCartera&&!rights.cartera){message('Activa Cartera para permitir descargas.');return;}
  if(users.some(u=>u.email===email)&&!confirm('¿Guardar estos permisos para '+email+'?'))return;
  lock(true);message('Guardando…');
  try{await api({action:'save',email,rights,revision});await refresh();reset();message('Acceso guardado: '+email);}catch(e){message(e.message);}finally{lock(false);}
 };
 $('[data-reset]').onclick=()=>{reset();message('');};$('[data-close]').onclick=()=>dialog.close();$('[data-search]').oninput=rows;
 $('[data-refresh]').onclick=async()=>{lock(true);try{await refresh();message('Lista actualizada.');}catch(e){message(e.message);}finally{lock(false);}};
 const loadLogs=async more=>{lock(true);try{await logs(more);message('');}catch(e){message(e.message);}finally{lock(false);}};
 $('[data-log-refresh]').onclick=()=>loadLogs(false);$('[data-more]').onclick=()=>loadLogs(true);
 dialog.querySelectorAll('[data-tab]').forEach(button=>button.onclick=async()=>{
  dialog.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b===button)));
  dialog.querySelectorAll('[data-panel]').forEach(panel=>panel.hidden=panel.dataset.panel!==button.dataset.tab);
  if(button.dataset.tab==='logs')await loadLogs(false);
 });
 lock(true);message('Cargando directorio…');try{await refresh();message('');}catch(e){message(e.message);}finally{lock(false);}
}
