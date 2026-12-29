'use client';
import {useEffect,useRef,useState} from 'react';
import {Pause,Play,Mail,Phone,Clock,MapPin,FileText} from 'lucide-react';
import {WhatsAppIcon} from './whatsapp-icon';
import {telHref,type BrandEntry,type SiteSettings} from '@/lib/site-settings';

/**
 * Marcas (V4): cada logo abre o catálogo PDF da marca cadastrado no admin.
 * Marca sem PDF aparece sem link. O carrossel fica parado e centralizado
 * quando todas as marcas cabem na largura; passa a rolar quando não cabem.
 */
export function BrandPartners({brands}:{brands:BrandEntry[]}){
 const list=brands.filter(b=>b.visible&&b.logo);
 const[paused,setPaused]=useState(false),[moving,setMoving]=useState(false);
 const windowRef=useRef<HTMLDivElement>(null),groupRef=useRef<HTMLDivElement>(null);
 const signature=list.map(b=>b.id+b.logo).join('|');
 useEffect(()=>{
  const measure=()=>{const w=windowRef.current,g=groupRef.current;if(!w||!g)return;setMoving(g.scrollWidth>w.clientWidth+2)};
  measure();
  const ro=new ResizeObserver(measure);if(windowRef.current)ro.observe(windowRef.current);if(groupRef.current)ro.observe(groupRef.current);
  return()=>ro.disconnect();
 },[signature]);
 if(!list.length)return null;
 const item=(b:BrandEntry,copy:number)=>b.pdf?.url?
  <a key={b.id+copy} className="brand-item has-pdf" href={b.pdf.url} target="_blank" rel="noreferrer" tabIndex={copy?-1:0} aria-label={`Abrir o catálogo ${b.name} em PDF`}>
   <img src={b.logo} alt={b.name} width={178} height={65} loading="lazy"/>
   <span className="brand-cta"><FileText size={13}/> Ver catálogo</span>
  </a>:
  <span key={b.id+copy} className="brand-item" role="img" aria-label={b.name}>
   <img src={b.logo} alt="" width={178} height={65} loading="lazy"/>
  </span>;
 const group=(copy:number)=><div className="brand-group" key={copy} ref={copy===0?groupRef:undefined} aria-hidden={copy===1?true:undefined}>{list.map(b=>item(b,copy))}</div>;
 return <section id="marcas" className="brand-partners" aria-label="Marcas e seus catálogos"><div className="container"><div className="brands-heading"><p>Marcas que fazem parte das soluções.</p><span>{list.some(b=>b.pdf?.url)?'Clique na marca para abrir o catálogo em PDF.':'Marcas parceiras da Carol Componentes.'}</span>{moving&&<button aria-label={paused?'Retomar movimento das marcas':'Pausar movimento das marcas'} aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?<Play size={18}/>:<Pause size={18}/>}</button>}</div><div className={`brand-window${moving?' is-moving':' is-static'}`} data-paused={paused} ref={windowRef}><div className="brand-track" style={{'--brand-duration':`${Math.max(18,list.length*7)}s`} as React.CSSProperties}>{group(0)}{moving&&group(1)}</div></div></div></section>;
}
export function ContactDetails({contact,onContact}:{contact:SiteSettings['contact'];onContact:(s:string)=>void}){
 const hours=<div className="opening-hours"><Clock size={19}/><div><strong>Horário de funcionamento</strong>{contact.hours.map((h,i)=><p key={i}>{h.days}<br/>{h.hours}</p>)}</div></div>;
 return <section id="contatos" className="contact-details section"><div className="container"><div className="contact-details-heading"><h2>Próximos na conversa.<br/>Presentes na sua operação.</h2><p>No balcão ou à distância, fale com a mesma equipe.</p></div><div className="contact-details-grid"><article><div className="contact-label"><MapPin size={22}/><span>Loja física · {[contact.city,contact.state].filter(Boolean).join(' / ')}</span></div><h3>Seu ponto de encontro.</h3>{contact.salesEmail&&<a href={`mailto:${contact.salesEmail}`}><Mail size={18}/>{contact.salesEmail}</a>}{contact.phone&&<a href={telHref(contact.phone)}><Phone size={18}/>{contact.phone}</a>}<button onClick={()=>onContact('Atendimento loja física')}><WhatsAppIcon width={19} height={19}/>{contact.whatsapp} · WhatsApp</button><address>{[contact.street,contact.district].filter(Boolean).join(' — ')}<br/>{[contact.city,contact.state].filter(Boolean).join(' — ')}{contact.zip?` · CEP ${contact.zip}`:''}</address>{contact.hours.length>0&&hours}</article><article><div className="contact-label"><Mail size={22}/><span>Atendimento virtual · Todo o Brasil</span></div><h3>A Carol, onde você estiver.</h3><p>Envie um código, uma medida ou sua lista de componentes. Nossa equipe de {contact.city||'Joinville'} acompanha sua cotação e combina a entrega.</p>{contact.virtualEmail&&<a href={`mailto:${contact.virtualEmail}`}><Mail size={18}/>{contact.virtualEmail}</a>}<button onClick={()=>onContact('Atendimento virtual')}><WhatsAppIcon width={19} height={19}/>{contact.whatsapp} · WhatsApp</button><button className="button primary" onClick={()=>onContact('Atendimento virtual — cotação')}>Conversar sobre meu projeto</button></article></div></div></section>;
}
const payments=[['visa','Visa'],['mastercard','Mastercard'],['hipercard','Hipercard'],['amex','American Express'],['diners','Diners Club'],['aura','Aura'],['elo','Elo'],['discover','Discover'],['jcb','JCB'],['boleto','Boleto'],['bb','Banco do Brasil'],['bradesco','Bradesco'],['itau','Itaú']];
export function PaymentMethods(){return <section className="payment-methods" aria-labelledby="payments-title"><div className="container"><div className="payments-heading"><h2 id="payments-title">Seu projeto avança.<br/>O pagamento acompanha.</h2><p>Consulte com a equipe as modalidades disponíveis e as condições da sua cotação.</p></div><ul className="payment-logos">{payments.map(([id,name],i)=><li key={id} style={{'--payment-index':i} as React.CSSProperties}><img src={`/images/payments/${id}.svg`} alt={name} width={76} height={48} loading="lazy"/><span>{name}</span></li>)}</ul></div></section>}
