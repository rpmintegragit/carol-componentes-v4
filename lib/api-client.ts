// Public API origin; credentials are stored only by the server.
const env=import.meta.env as unknown as Record<string,string>;
// "self": site e API no mesmo endereço (Worker de produção no domínio da Carol, worker/producao.ts).
export const API_ORIGIN=env.VITE_CAROL_API_ORIGIN==='self'?(typeof location!=='undefined'?location.origin:''):env.VITE_CAROL_API_ORIGIN||'https://carol-componentes-v2.safc-conceicao87.chatgpt.site';
// GitHub Pages (build estático) sem servidor próprio configurado: as rotas
// /api/* rodam no navegador (lib/static-backend.ts). Para usar um Worker real,
// publique o Pages com VITE_CAROL_API_ORIGIN apontando para ele.
export const DEMO_MODE=env.VITE_CAROL_STATIC==='1'&&!env.VITE_CAROL_API_ORIGIN;
export async function apiFetch(path:string,init:RequestInit={}){
 if(DEMO_MODE){const {staticFetch}=await import('./static-backend');return staticFetch(path,init)}
 const r=await fetch(new URL(path,API_ORIGIN),{...init,credentials:'omit'});
 if(r.ok&&['/api/catalog','/api/manage/catalog','/api/site','/api/manage/site'].includes(path)){
  const data=await r.json() as Record<string,unknown>;
  const base=env.BASE_URL||'/';
  // Build the canonical prefix without an asset literal: the Pages transform
  // must never rewrite the prefix used to recognize API payloads.
  const prefixes=['images','downloads','videos'];
  const deploy=/^\/carol-componentes(?:-v\d+)?\/(?=(?:images|downloads|videos)\/)/;
  // Arquivos guardados no servidor (/api/media/...) ficam com endereço relativo; se a API estiver em outro endereço, aponta para ela.
  const media=(v:string)=>v.startsWith('/api/media/')&&API_ORIGIN&&typeof location!=='undefined'&&new URL(API_ORIGIN).origin!==location.origin?new URL(v,API_ORIGIN).href:v;
  const asset=(v:string)=>{const canonical=v.replace(deploy,'/');return prefixes.some(folder=>canonical.startsWith('/'+folder+'/'))?base+canonical.slice(1):media(canonical)};
  const fix=(v:unknown):unknown=>typeof v==='string'?(v.includes('<')?v.replace(/(src=["'])(\/(?:carol-componentes(?:-v\d+)?\/)?(?:images|downloads|videos)\/[^"']+)(["'])/g,(_,a,url,z)=>a+asset(url)+z):asset(v)):Array.isArray(v)?v.map(fix):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fix(x)])):v;
  return Response.json(fix(data),{status:r.status,headers:r.headers});
 }
 return r;
}
