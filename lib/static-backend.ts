// Servidor de demonstração do GitHub Pages.
// O Pages é estático: não há Worker/D1. Para o site modelo funcionar de ponta a
// ponta, as rotas /api/* são atendidas aqui, no próprio navegador, com os dados
// guardados no IndexedDB deste navegador. Nada sai do aparelho do visitante.
// O acesso de demonstração é público por natureza (código aberto no Pages):
// serve para apresentar a área administrativa, não protege dados.
import type {Product} from './catalog';
import {contactHtml,lookupCompany,type Contact} from './company';

const NAMESPACE='carol-demo:'+(import.meta.env.BASE_URL||'/');
const DEMO_USER='admin';
const DEMO_HASH='b2466ade22852998e1d22587a45170c8d9ea762f105888b1a70d6760ef9113d0';
const SESSION_MS=4*60*60*1000;
const MAX_BACKUPS=10;

type Stored={products:Product[];revision:number};
type Session={token:string;expires:number};
type Backup={id:string;payload:string;created:number};
type StoredContact={id:string;payload:string;status:string;created:number};

let opening:Promise<IDBDatabase>|null=null;
function db(){
 opening??=new Promise<IDBDatabase>((ok,fail)=>{const r=indexedDB.open(NAMESPACE,1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)});
 return opening;
}
async function get<T>(key:string):Promise<T|undefined>{const d=await db();return new Promise((ok,fail)=>{const q=d.transaction('kv').objectStore('kv').get(key);q.onsuccess=()=>ok(q.result as T|undefined);q.onerror=()=>fail(q.error)})}
async function put(key:string,value:unknown){const d=await db();return new Promise<void>((ok,fail)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(value,key);t.oncomplete=()=>ok();t.onerror=()=>fail(t.error);t.onabort=()=>fail(t.error)})}
async function remove(key:string){const d=await db();return new Promise<void>((ok,fail)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').delete(key);t.oncomplete=()=>ok();t.onerror=()=>fail(t.error)})}

const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const fail=(error:string,status=400)=>json({error},status);
async function sha256(text:string){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
async function bundled():Promise<Product[]>{const {products}=await import('./catalog');return structuredClone(products)}
async function catalog():Promise<Stored>{return (await get<Stored>('catalog'))||{products:await bundled(),revision:1}}

async function authorized(init:RequestInit){
 const header=new Headers(init.headers).get('Authorization')||'';
 const token=header.replace(/^Bearer\s+/i,'');
 if(!token)return false;
 const sessions=((await get<Session[]>('sessions'))||[]).filter(s=>s.expires>Date.now());
 await put('sessions',sessions);
 return sessions.some(s=>s.token===token);
}

function validate(products:Product[]){
 if(!Array.isArray(products)||!products.length)return 'O catálogo precisa ter pelo menos um produto.';
 const ids=new Set<number>(),slugs=new Set<string>();
 for(const p of products){
  if(!p.name?.trim())return 'Todo produto precisa de um nome.';
  if(!p.slug?.trim())return `O produto ${p.name} está sem endereço.`;
  if(ids.has(p.id))return `O código interno ${p.id} aparece em mais de um produto.`;
  if(slugs.has(p.slug))return `O endereço ${p.slug} aparece em mais de um produto.`;
  if(!p.categories?.some(c=>c.name?.trim()))return `Selecione ao menos uma categoria para ${p.name}.`;
  if([p.description,p.summary].some(t=>/<\s*script|javascript:|<[^>]*\son[a-z]+\s*=/i.test(t||'')))return `A descrição de ${p.name} tem conteúdo não permitido.`;
  ids.add(p.id);slugs.add(p.slug);
 }
 return '';
}

async function manage(route:string,search:URLSearchParams,init:RequestInit){
 const method=(init.method||'GET').toUpperCase();
 const body=()=>{try{return JSON.parse(String(init.body||'{}')) as Record<string,unknown>}catch{return {}}};
 if(route==='login'&&method==='POST'){
  const {username,password}=body() as {username?:string;password?:string};
  const user=String(username||'').trim().toLowerCase();
  const ok=user===DEMO_USER&&await sha256(`carol-demo:${DEMO_USER}:${String(password||'')}`)===DEMO_HASH;
  await new Promise(r=>setTimeout(r,350));
  if(!ok)return fail('Usuário ou senha incorretos. Confira e tente novamente.',401);
  const token=crypto.randomUUID()+crypto.randomUUID();
  const sessions=((await get<Session[]>('sessions'))||[]).filter(s=>s.expires>Date.now());
  await put('sessions',[...sessions.slice(-4),{token,expires:Date.now()+SESSION_MS}]);
  return json({token,mustChange:false});
 }
 if(!await authorized(init))return fail('Sua sessão terminou. Entre novamente para continuar.',401);
 switch(route){
  case 'session':return json({mustChange:false,demo:true});
  case 'logout':{const token=new Headers(init.headers).get('Authorization')?.replace(/^Bearer\s+/i,'');await put('sessions',((await get<Session[]>('sessions'))||[]).filter(s=>s.token!==token));return json({ok:true})}
  case 'password':return json({ok:true});
  case 'catalog':{
   if(method==='GET')return json(await catalog());
   if(method!=='PUT')break;
   const {products,revision}=body() as {products?:Product[];revision?:number};
   const current=await catalog();
   if(revision!==current.revision)return fail('O catálogo foi alterado em outra aba. Clique em Atualizar lista e refaça a alteração.',409);
   const problem=validate(products||[]);if(problem)return fail(problem);
   const backups=(await get<Backup[]>('backups'))||[];
   await put('backups',[{id:crypto.randomUUID(),payload:JSON.stringify(current),created:Date.now()},...backups].slice(0,MAX_BACKUPS));
   const next={products:products!,revision:current.revision+1};
   await put('catalog',next);
   return json(next);
  }
  case 'reset':{if(method!=='POST')break;await remove('catalog');return json({products:await bundled(),revision:1})}
  case 'image':{
   if(method!=='POST')break;
   const {image}=body() as {image?:string};
   if(typeof image!=='string'||!/^data:image\/(webp|png|jpeg);base64,/.test(image))return fail('Use uma foto JPG, PNG ou WebP.');
   return json({url:image});
  }
  case 'backups':return json({backups:(await get<Backup[]>('backups'))||[]});
  case 'contacts':return json({contacts:(await get<StoredContact[]>('contacts'))||[]});
  case 'mail':{
   const item=((await get<StoredContact[]>('contacts'))||[]).find(c=>c.id===search.get('id'));
   if(!item)return fail('Contato não encontrado.',404);
   return json({html:contactHtml(JSON.parse(item.payload) as Contact)});
  }
 }
 return fail('Operação indisponível nesta versão de demonstração.',404);
}

export async function staticFetch(path:string,init:RequestInit={}):Promise<Response>{
 try{
  const url=new URL(path,location.origin);
  const route=url.pathname.replace(/^\/api\//,'');
  if(route.startsWith('manage/'))return await manage(route.slice(7),url.searchParams,init);
  if(route==='catalog'){
   const stored=await get<Stored>('catalog');
   return stored?json({...stored,source:'demo'}):fail('Sem alterações locais no catálogo.',404);
  }
  if(route==='company'){
   try{return json(await lookupCompany(url.searchParams.get('cnpj')||''))}
   catch(e){return fail(e instanceof Error?e.message:'Consulta indisponível agora.',502)}
  }
  if(route==='contact'&&(init.method||'GET').toUpperCase()==='POST'){
   const payload=JSON.parse(String(init.body||'{}')) as Contact&{website?:string};
   if(payload.website)return json({ok:true});
   const company=await lookupCompany(payload.cnpj).catch(()=>null);
   const list=(await get<StoredContact[]>('contacts'))||[];
   const id=payload.id||crypto.randomUUID();
   await put('contacts',[{id,payload:JSON.stringify({...payload,company}),status:'pending',created:Date.now()},...list.filter(c=>c.id!==id)].slice(0,200));
   return json({ok:true,id});
  }
  return fail('Operação indisponível nesta versão de demonstração.',404);
 }catch(e){
  const quota=e instanceof DOMException&&e.name==='QuotaExceededError';
  return fail(quota?'O espaço de armazenamento do navegador acabou. Remova fotos grandes ou restaure o catálogo original.':'Não foi possível salvar neste navegador. Confira se a navegação anônima ou o bloqueio de dados do site estão ativos.',500);
 }
}
