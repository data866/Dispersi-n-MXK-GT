import {getSession,sameOrigin} from '../lib/session.mjs';
import {getPolicy} from '../lib/policy.mjs';
import {ADMIN,normalizeEmail,validateRights} from '../lib/access-rules.mjs';
import {readAccessState,writeAccessState,readAccessLog} from '../lib/access-store.mjs';

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('X-Content-Type-Options','nosniff');
 const send=(status,body)=>{res.statusCode=status;return res.end(JSON.stringify(body));};
 try{
  const session=await getSession(req);
  if(!session)return send(401,{error:'Inicia sesión para continuar.'});
  if(session.email!==ADMIN || !session.permissions.administrar)return send(403,{error:'Administración exclusiva de '+ADMIN+'.'});
  if(req.method==='GET'){
   const url=new URL(req.url,'https://module.invalid');
   if(url.searchParams.get('view')==='logs'){
    const cursor=url.searchParams.get('cursor');
    if(cursor?.length>2000)return send(400,{error:'Página no válida.'});
    return send(200,await readAccessLog(cursor));
   }
   const state=await readAccessState(),policy=await getPolicy(state);
   return send(200,{revision:state.revision,users:Object.entries(policy).sort(([a],[b])=>a.localeCompare(b)).map(([email,rights])=>({email,...rights})),changes:state.changes.slice(-100).reverse()});
  }
  if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(405,{error:'Método no permitido.'});}
  if(!sameOrigin(req)||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(403,{error:'Origen no autorizado.'});
  let body=req.body;
  if(Number(req.headers['content-length']||0)>12000 || (typeof body==='string'&&body.length>12000))return send(413,{error:'Solicitud demasiado grande.'});
  if(typeof body==='string')body=JSON.parse(body);
  if(!body||!['save','remove'].includes(body.action))return send(400,{error:'Acción no válida.'});
  let email,rights;
  try{
   email=normalizeEmail(body.email);
   if(email===ADMIN)return send(400,{error:'La cuenta administradora permanece protegida.'});
   rights=body.action==='remove'?null:validateRights(email,body.rights);
  }catch(e){return send(400,{error:e.message});}
  const state=await readAccessState();
  if(body.revision!==state.revision)return send(409,{error:'La lista cambió. Actualiza antes de guardar.'});
  if(!Object.hasOwn(state.users,email)&&Object.keys(state.users).length>=1000)return send(400,{error:'El directorio alcanzó su capacidad.'});
  const change={at:new Date().toISOString(),event:rights?'Permisos guardados':'Acceso retirado',email:session.email,target:email,rights};
  const users={...state.users,[email]:rights};
  await writeAccessState({users,changes:[...state.changes,change]},state.revision);
  return send(200,{ok:true});
 }catch(e){return send(e.status||503,{error:e.status?e.message:'No fue posible leer o guardar el directorio privado. Intenta de nuevo.'});}
}
