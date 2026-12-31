// Etiqueta de reposição (V4.4): o QR Code da etiqueta abre a página do produto já com a
// medida, a quantidade e o local, pronta para pedir reposição pelo WhatsApp em um toque.
// O endereço leva o id do produto: se o nome do produto (slug) mudar, o site acha pelo id.
import { shortName, type Product } from './catalog';

export type ReplenishItem = { p: Product; variant: string; qty: number; place: string };
export type Replenish = { id: number; variant: string; qty: number; place: string; company: string };

const clip = (s: string, n: number) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/** Endereço gravado no QR Code. `base`: endereço do site com a barra final. */
export function replenishUrl(base: string, item: ReplenishItem, company: string): string {
  const url = new URL(`produto/${item.p.slug}/`, base);
  url.searchParams.set('repor', String(item.p.id));
  if (item.variant) url.searchParams.set('m', clip(item.variant, 60));
  url.searchParams.set('q', String(Math.min(9999, Math.max(1, Math.round(item.qty) || 1))));
  if (clip(item.place, 40)) url.searchParams.set('l', clip(item.place, 40));
  if (clip(company, 40)) url.searchParams.set('e', clip(company, 40));
  return url.href;
}

/** Lê os dados da etiqueta no endereço aberto pelo QR (null quando não veio de etiqueta). */
export function readReplenish(search: string): Replenish | null {
  const q = new URLSearchParams(search);
  const id = Number(q.get('repor'));
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return {
    id,
    variant: clip(q.get('m') || '', 60),
    qty: Math.min(9999, Math.max(1, Math.round(Number(q.get('q'))) || 1)),
    place: clip(q.get('l') || '', 40),
    company: clip(q.get('e') || '', 40),
  };
}

/** Mensagem do WhatsApp do pedido de reposição. */
export function replenishText(p: Product, r: Replenish, link: string): string {
  return [
    'Olá! Pedido de reposição pela etiqueta da Carol Componentes:',
    `${r.qty} × ${shortName(p)}${r.variant ? ' | ' + r.variant : ''}`,
    r.place ? `Local: ${r.place}` : '',
    r.company ? `Empresa: ${r.company}` : '',
    `Produto: ${link}`,
  ].filter(Boolean).join('\n');
}
