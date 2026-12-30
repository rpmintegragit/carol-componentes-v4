// Servidor de demonstração do GitHub Pages.
// O Pages é estático: não há Worker/D1. Para o site modelo funcionar de ponta a
// ponta, as rotas /api/* são atendidas aqui, no próprio navegador, com os dados
// guardados no IndexedDB deste navegador. Nada sai do aparelho do visitante.
// O acesso de demonstração é público por natureza (código aberto no Pages):
// serve para apresentar a área administrativa, não protege dados.
import type {Product} from './catalog';
import {contactHtml,lookupCompany,type Contact} from './company';
import {defaultSettings,sanitizeSettings,type SiteSettings} from './site-settings';
import {cleanList} from './brand';

const NAMESPACE='carol-demo:'+(import.meta.env.BASE_URL||'/');
const DEMO_USER='admin';
const DEMO_HASH='b2466ade22852998e1d22587a45170c8d9ea762f105888b1a70d6760ef9113d0';
const SESSION_MS=4*60*60*1000;
const MAX_BACKUPS=10;

type Stored={products:Product[];revision:number};
type Session={token:string;expires:number};
type Backup={id:string;payload:string;created:number};
type StoredContact={id:string;payload:string;status:string;created:number};
type StoredSite={settings:SiteSettings;revision:number};
type StoredFile={blob:Blob;name:string;type:string;size:number;created:number};
const MAX_FILE_BYTES={pdf:40_000_000,image:6_000_000};

// Avisa as outras abas deste navegador (site aberto ao lado do admin) que algo mudou.
function announce(what:'site'|'catalog'){try{const c=new BroadcastChannel('carol-demo:'+(import.meta.env.BASE_URL||'/'));c.postMessage(what);c.close()}catch{/* navegador sem BroadcastChannel */}}
// Arquivos enviados no modo demonstração ficam no IndexedDB e viram endereços blob: nesta página.
const objectUrls=new Map<string,string>();
async function fileUrl(ref:string){
 if(!ref.startsWith('demo-file:'))return ref;
 const cached=objectUrls.get(ref);if(cached)return cached;
 const stored=await get<StoredFile>('file:'+ref.slice(10));if(!stored)return '';
 const url=URL.createObjectURL(stored.blob);objectUrls.set(ref,url);return url;
}
function refsIn(value:unknown,out=new Set<string>()):Set<string>{
 if(typeof value==='string'){if(value.startsWith('demo-file:'))out.add(value)}
 else if(Array.isArray(value))value.forEach(v=>refsIn(v,out));
 else if(value&&typeof value==='object')Object.values(value).forEach(v=>refsIn(v,out));
 return out;
}
async function resolveRefs<T>(value:T):Promise<T>{
 const map=new Map<string,string>();for(const ref of refsIn(value))map.set(ref,await fileUrl(ref));
 const walk=(v:unknown):unknown=>typeof v==='string'?(map.get(v)??v):Array.isArray(v)?v.map(walk):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x)])):v;
 return walk(value) as T;
}
async function previews(value:unknown){const out:Record<string,string>={};for(const ref of refsIn(value))out[ref]=await fileUrl(ref);return out}
async function bundledSettings(){const {products}=await import('./catalog');return defaultSettings(products)}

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
   const clean=cleanList(products||[]);// marca única: o nome antigo nunca é gravado (lib/brand.ts)
   const problem=validate(clean);if(problem)return fail(problem);
   const backups=(await get<Backup[]>('backups'))||[];
   await put('backups',[{id:crypto.randomUUID(),payload:JSON.stringify(current),created:Date.now()},...backups].slice(0,MAX_BACKUPS));
   const next={products:clean,revision:current.revision+1};
   await put('catalog',next);
   announce('catalog');
   return json(next);
  }
  case 'reset':{if(method!=='POST')break;await remove('catalog');announce('catalog');return json({products:await bundled(),revision:1})}
  case 'site':{
   const stored=await get<StoredSite>('site');
   if(method==='GET')return json(stored?{...stored,files:await previews(stored.settings)}:{settings:null,revision:0,files:{}});
   if(method!=='PUT')break;
   const {settings,revision}=body() as {settings?:unknown;revision?:number};
   if((stored?.revision||0)!==(revision||0))return fail('As configurações foram alteradas em outra aba. Recarregue a página e refaça a alteração.',409);
   let clean:SiteSettings;
   try{clean=sanitizeSettings(settings,await bundledSettings())}catch(e){return fail(e instanceof Error?e.message:'Confira os dados e tente novamente.')}
   const backups=(await get<Backup[]>('site-backups'))||[];
   if(stored)await put('site-backups',[{id:crypto.randomUUID(),payload:JSON.stringify(stored),created:Date.now()},...backups].slice(0,MAX_BACKUPS));
   const next={settings:clean,revision:(stored?.revision||0)+1};
   await put('site',next);
   // Apaga do navegador os arquivos que nenhuma configuração usa mais (inclusive cópias de segurança).
   const keep=refsIn(next.settings);for(const b of (await get<Backup[]>('site-backups'))||[])refsIn(JSON.parse(b.payload),keep);
   for(const ref of (await get<string[]>('file-index'))||[])if(!keep.has(ref)){await remove('file:'+ref.slice(10));const u=objectUrls.get(ref);if(u){URL.revokeObjectURL(u);objectUrls.delete(ref)}}
   await put('file-index',[...keep]);
   announce('site');
   return json({...next,files:await previews(next.settings)});
  }
  case 'reset-site':{
   if(method!=='POST')break;
   for(const ref of (await get<string[]>('file-index'))||[])await remove('file:'+ref.slice(10));
   await remove('site');await remove('site-backups');await remove('file-index');announce('site');
   return json({settings:null,revision:0,files:{}});
  }
  case 'file':{
   if(method!=='POST')break;
   const blob=init.body instanceof Blob?init.body:null;
   if(!blob)return fail('Escolha um arquivo para enviar.');
   const headers=new Headers(init.headers);
   const type=blob.type||headers.get('Content-Type')||'';
   const kind=type==='application/pdf'?'pdf':/^image\/(png|jpeg|webp)$/.test(type)?'image':'';
   if(!kind)return fail('Envie um PDF ou uma imagem JPG, PNG ou WebP.');
   const head=new Uint8Array(await blob.slice(0,12).arrayBuffer());
   const isPdf=String.fromCharCode(...head.slice(0,5))==='%PDF-';
   const isImage=(head[0]===137&&head[1]===80)||(head[0]===255&&head[1]===216)||(String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP');
   if(kind==='pdf'&&!isPdf)return fail('Este arquivo não é um PDF válido. Exporte o catálogo novamente em PDF e tente de novo.');
   if(kind==='image'&&!isImage)return fail('Este arquivo não é uma imagem válida.');
   if(blob.size>MAX_FILE_BYTES[kind])return fail(kind==='pdf'?'O PDF passa de 40 MB. Reduza o arquivo (exportar em qualidade para web) e tente de novo.':'A imagem passa de 6 MB. Use uma imagem menor.');
   const id=crypto.randomUUID();
   const name=decodeURIComponent(headers.get('X-File-Name')||'')||(kind==='pdf'?'catalogo.pdf':'imagem');
   await put('file:'+id,{blob,name,type,size:blob.size,created:Date.now()} satisfies StoredFile);
   const index=new Set((await get<string[]>('file-index'))||[]);index.add('demo-file:'+id);await put('file-index',[...index]);
   const ref='demo-file:'+id;
   return json({url:ref,preview:await fileUrl(ref),name,size:blob.size});
  }
  case 'image':{
   if(method!=='POST')break;
   const {image}=body() as {image?:string};
   if(typeof image!=='string'||!/^data:image\/(webp|png|jpeg);base64,/.test(image))return fail('Use uma foto JPG, PNG ou WebP.');
   return json({url:image});
  }
  case 'backups':return json({backups:(await get<Backup[]>('backups'))||[],siteBackups:(await get<Backup[]>('site-backups'))||[]});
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
  if(route==='site'){
   const stored=await get<StoredSite>('site');
   return stored?json({settings:await resolveRefs(stored.settings),revision:stored.revision,source:'demo'}):fail('Sem configurações salvas neste navegador.',404);
  }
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
