export const ADMIN='data@maxikash.mx';
export const FIELDS=['principal','distribuidores','cartera','descargaCartera','administrar'];
export function normalizeEmail(value) {
  if(typeof value!=='string')throw new Error('Escribe un correo válido.');
  const email=value.trim().toLowerCase();
  if(email.length>254 || !/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(email))throw new Error('Escribe un correo válido.');
  return email;
}
export function validateRights(email,rights) {
  if(!rights || Array.isArray(rights) || Object.keys(rights).length!==5 || FIELDS.some(k=>typeof rights[k]!=='boolean'))throw new Error('Permisos no válidos.');
  if(rights.administrar && email!==ADMIN)throw new Error('La administración es exclusiva de '+ADMIN+'.');
  if(!rights.principal || (rights.descargaCartera && !rights.cartera))throw new Error('Activa el portal principal y Cartera para permitir sus descargas.');
  return Object.fromEntries(FIELDS.map(k=>[k,rights[k]]));
}
export function mergePolicy(base,overrides) {
  const out={...base};
  if(!overrides || Array.isArray(overrides))throw new Error('Directorio no válido.');
  for(const [key,rights] of Object.entries(overrides)){
    const email=normalizeEmail(key);
    if(email!==key || email===ADMIN)throw new Error('Directorio no válido.');
    if(rights===null)delete out[email];else out[email]=validateRights(email,rights);
  }
  return out;
}
