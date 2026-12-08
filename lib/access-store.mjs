import {get, put, list} from '@vercel/blob';
import {randomUUID} from 'node:crypto';

function options() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error('Almacenamiento privado no disponible.');
  return {token:process.env.BLOB_READ_WRITE_TOKEN,abortSignal:AbortSignal.timeout(12000)};
}
const prefix=()=>`portal-access/${process.env.VERCEL_ENV === 'production' ? 'production' : 'preview'}/`;
export async function readAccessState() {
  const file=await get(prefix()+'policy.json',{...options(),access:'private',useCache:false});
  if(!file)return {revision:null,users:{},changes:[]};
  const state=await new Response(file.stream).json();
  if(state.version!==1 || !state.users || Array.isArray(state.users) || !Array.isArray(state.changes))throw new Error('Directorio no válido.');
  return {...state,revision:file.blob.etag};
}
export async function writeAccessState(state,revision) {
  try {
    const saved=await put(prefix()+'policy.json',JSON.stringify({version:1,users:state.users,changes:state.changes.slice(-200)}),{
      ...options(),access:'private',addRandomSuffix:false,allowOverwrite:!!revision,
      ...(revision?{ifMatch:revision}:{}),contentType:'application/json',cacheControlMaxAge:60
    });
    return saved.etag;
  }catch(e){
    if(['BlobPreconditionFailedError','BlobAlreadyExistsError'].includes(e.name)){
      const error=new Error('Los permisos cambiaron en otra ventana. Actualiza la lista e intenta de nuevo.');error.status=409;throw error;
    }
    throw e;
  }
}
export async function recordAccess(event,email,extra={}) {
  const at=new Date().toISOString();
  const reverse=String(9999999999999-Date.now()).padStart(13,'0');
  await put(prefix()+'events/'+reverse+'-'+randomUUID()+'.json',JSON.stringify({at,event,email,...extra}),{
    ...options(),access:'private',addRandomSuffix:false,contentType:'application/json',ttlDays:180
  });
}
export async function readAccessLog(cursor) {
  const page=await list({...options(),prefix:prefix()+'events/',limit:20,...(cursor?{cursor}:{})});
  const events=await Promise.all(page.blobs.map(async blob=>{
    const result=await get(blob.pathname,{...options(),access:'private',useCache:false});
    return result ? new Response(result.stream).json() : null;
  }));
  return {events:events.filter(Boolean).sort((a,b)=>b.at.localeCompare(a.at)),cursor:page.hasMore?page.cursor:null};
}
