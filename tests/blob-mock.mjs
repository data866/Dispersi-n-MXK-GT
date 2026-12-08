const files=new Map();let version=0;
export function reset(){files.clear();}
export async function get(path){const f=files.get(path);return f?{stream:new Blob([f.content]).stream(),blob:{etag:f.etag},statusCode:200}:null;}
export async function put(path,content,options={}){
 const old=files.get(path);
 if(old && !options.allowOverwrite)throw Object.assign(new Error('exists'),{name:'BlobAlreadyExistsError'});
 if(options.ifMatch && old?.etag!==options.ifMatch)throw Object.assign(new Error('conflict'),{name:'BlobPreconditionFailedError'});
 const etag=String(++version);files.set(path,{content,etag});return {etag,pathname:path};
}
export async function list({prefix,limit=20,cursor='0'}){const paths=[...files.keys()].filter(p=>p.startsWith(prefix)).sort(),start=Number(cursor);return {blobs:paths.slice(start,start+limit).map(pathname=>({pathname})),hasMore:start+limit<paths.length,cursor:String(start+limit)};}
