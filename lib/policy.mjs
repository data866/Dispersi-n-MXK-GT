import {readAccessState} from "./access-store.mjs";
import {ADMIN,mergePolicy} from "./access-rules.mjs";
// La matriz privada vive exclusivamente en variables del Preview de esta rama.
export function getBasePolicy() {
 try {
  const policy = JSON.parse(process.env.MXK_ACCESS_POLICY || '{}');
  if (!policy || Array.isArray(policy) || Object.keys(policy).length !== 27) return {};
  for (const [email,rights] of Object.entries(policy)) {
   if (!email.includes('@') || !rights || ['principal','distribuidores','cartera','descargaCartera','administrar'].some(k=>typeof rights[k] !== 'boolean') || (rights.administrar && email !== 'data@maxikash.mx') || (rights.descargaCartera && !rights.cartera)) return {};
  }
  return process.env.VERCEL_ENV === 'production' ? {...policy, 'cipriano.mendez@maxikash.mx': {principal:true,distribuidores:true,cartera:true,descargaCartera:true,administrar:false}} : policy;
 } catch {return {};}
}

export async function getPolicy(stateOverride) {
 const base=getBasePolicy();
 if(!Object.keys(base).length)throw new Error('Política base no disponible.');
 if(base['alejandro.zamora@maxikash.mx'])base['alejandro.zamora@maxikash.mx']={...base['alejandro.zamora@maxikash.mx'],distribuidores:true};
 if(base[ADMIN] && process.env.VERCEL_ENV==='production')base[ADMIN]={principal:true,distribuidores:true,cartera:true,descargaCartera:true,administrar:true};
 const state=stateOverride ?? await readAccessState();
 return mergePolicy(base,state.users);
}
export async function permissions(email) {
 const key=String(email||'').trim().toLowerCase();
 // Preserve administrator recovery when the directory is temporarily unavailable.
 if(key===ADMIN && process.env.VERCEL_ENV==='production' && getBasePolicy()[ADMIN]?.administrar)return {principal:true,distribuidores:true,cartera:true,descargaCartera:true,administrar:true};
 const policy=await getPolicy();
 return Object.hasOwn(policy,key)?policy[key]:null;
}
