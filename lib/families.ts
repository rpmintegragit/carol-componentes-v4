// Famílias dos produtos (V4 4.3.0): classificação em massa pelo /admin, na tela ou
// por planilha Excel. A família de um produto é a primeira categoria dele; o campo
// "seção" acompanha a família. Funções puras: rodam no navegador e nos testes.
import type { Product } from './catalog';
import type { ProductLine } from './site-settings';
import { cleanBrand } from './brand';

export type Family = { id: number; name: string; slug: string; count: number };
export type FamilyChanges = Map<number, string>;

const plain = (s: string) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Chave de comparação: sem acento, sem diferença de maiúscula e espaços. */
export const familyKey = (s: string) => plain(s).toLowerCase().replace(/\s+/g, ' ').trim();
export const familyOf = (p: Product) => p.categories[0]?.name || '';
export const familySlug = (s: string) => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'familia';
/** Nome de família digitado: espaços arrumados, sem o nome antigo da marca, até 80 letras. */
export const cleanFamilyName = (s: string) => cleanBrand(String(s ?? '').replace(/\s+/g, ' ').trim()).slice(0, 80);

/** Famílias em uso, com a quantidade de produtos (considerando mudanças ainda não publicadas). */
export function familyList(products: Product[], pending?: FamilyChanges): Family[] {
  const map = new Map<string, Family>();
  for (const p of products) for (const c of p.categories.slice(0, 1)) {
    const k = familyKey(c.name);
    if (!map.has(k)) map.set(k, { id: c.id, name: c.name, slug: c.slug, count: 0 });
  }
  for (const p of products) {
    const name = pending?.get(p.id) ?? familyOf(p);
    const k = familyKey(name);
    if (!k) continue;
    const f = map.get(k) || { id: 0, name, slug: familySlug(name), count: 0 };
    f.count++;
    map.set(k, f);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** Aplica as mudanças de família. Produto sem mudança volta como o mesmo objeto. */
export function applyFamilies(products: Product[], changes: FamilyChanges): Product[] {
  const registry = new Map<string, { id: number; name: string; slug: string }>();
  for (const p of products) for (const c of p.categories) if (!registry.has(familyKey(c.name))) registry.set(familyKey(c.name), c);
  let nextId = Math.max(0, ...products.flatMap((p) => p.categories.map((c) => Number(c.id) || 0))) + 1;
  return products.map((p) => {
    const wanted = changes.get(p.id);
    if (!wanted) return p;
    const k = familyKey(wanted);
    if (!k || k === familyKey(familyOf(p))) return p;
    let fam = registry.get(k);
    if (!fam) {
      const name = cleanFamilyName(wanted);
      fam = { id: nextId++, name, slug: familySlug(name) };
      registry.set(k, fam);
    }
    const old = familyOf(p);
    return {
      ...p,
      categories: [{ id: fam.id, name: fam.name, slug: fam.slug }, ...p.categories.slice(1).filter((c) => familyKey(c.name) !== k)],
      section: !p.section || p.section === old ? fam.name : p.section,
    };
  });
}

export type LinePlan = { lines: ProductLine[]; added: { line: string; count: number }[]; removed: { line: string; count: number }[]; outside: number; changed: boolean };

/**
 * Linhas do menu junto com a família: a peça entra nas linhas onde a família nova já
 * aparece e sai das linhas onde estava só por causa da família antiga.
 * "Aparece" = a linha tem outra peça (que não mudou) daquela família.
 * Família nova que ainda não está em nenhuma linha: a peça continua onde estava.
 */
export function planLines(before: Product[], after: Product[], lines: ProductLine[], changedIds: number[]): LinePlan {
  const changed = new Set(changedIds);
  const oldOf = new Map(before.map((p) => [p.id, familyKey(familyOf(p))]));
  const newOf = new Map(after.map((p) => [p.id, familyKey(familyOf(p))]));
  const added: LinePlan['added'] = [], removed: LinePlan['removed'] = [];
  const anywhere = new Set(lines.flatMap((l) => l.productIds.filter((id) => !changed.has(id) && newOf.has(id)).map((id) => newOf.get(id)!)));
  const next = lines.map((l) => {
    const present = new Set(l.productIds.filter((id) => !changed.has(id) && newOf.has(id)).map((id) => newOf.get(id)!));
    const ids = new Set(l.productIds);
    let add = 0, del = 0;
    for (const id of changed) {
      const nf = newOf.get(id), of = oldOf.get(id);
      if (!nf || !anywhere.has(nf)) continue;
      if (present.has(nf)) { if (!ids.has(id)) { ids.add(id); add++; } }
      else if (ids.has(id) && of && present.has(of)) { ids.delete(id); del++; }
    }
    if (add) added.push({ line: l.name, count: add });
    if (del) removed.push({ line: l.name, count: del });
    return add || del ? { ...l, productIds: [...ids] } : l;
  });
  const outside = [...changed].filter((id) => !next.some((l) => l.productIds.includes(id))).length;
  return { lines: next, added, removed, outside, changed: added.length > 0 || removed.length > 0 };
}

export const planText = (plan: LinePlan) => [
  ...plan.added.map((a) => `${a.count} ${a.count === 1 ? 'peça entra' : 'peças entram'} em ${a.line}`),
  ...plan.removed.map((r) => `${r.count} ${r.count === 1 ? 'peça sai' : 'peças saem'} de ${r.line}`),
].join(' · ');

// ---------- leitura da planilha ----------
export type SheetRow = { row: number; code: string; family: string };
export type CheckedRow = SheetRow & {
  status: 'muda' | 'igual' | 'nova' | 'erro';
  message: string;
  productId?: number;
  productName?: string;
  from?: string;
  to?: string;
};

// código sem acento, em maiúsculas e sem símbolo solto no começo ou no fim ("> E-003" vale como "E-003")
const codeKey = (s: string) => plain(s).toUpperCase().replace(/\s+/g, ' ').trim().replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, '');
const compactKey = (s: string) => codeKey(s).replace(/[\s.\-_/]/g, '');

function distance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}

/** Confere cada linha da planilha contra o catálogo. Nada é alterado aqui. */
export function checkRows(rows: SheetRow[], products: Product[]): CheckedRow[] {
  const bySku = new Map<string, Product>(), byCompact = new Map<string, Product[]>(), byVariant = new Map<string, Product[]>();
  const add = (map: Map<string, Product[]>, k: string, p: Product) => { if (!k) return; const list = map.get(k) || []; if (!list.includes(p)) list.push(p); map.set(k, list); };
  for (const p of products) {
    if (p.sku) { bySku.set(codeKey(p.sku), p); add(byCompact, compactKey(p.sku), p); }
    for (const v of p.variations) add(byVariant, codeKey(v.sku || ''), p);
  }
  const families = new Map<string, string>();
  for (const p of products) for (const c of p.categories) if (!families.has(familyKey(c.name))) families.set(familyKey(c.name), c.name);
  const seen = new Map<number, CheckedRow[]>();
  const out = rows.map((r): CheckedRow => {
    const code = r.code.trim(), family = cleanFamilyName(r.family);
    if (!code) return { ...r, family, status: 'erro', message: 'Código em branco.' };
    let product = bySku.get(codeKey(code));
    let via = '';
    if (!product) { const c = byCompact.get(compactKey(code)); if (c?.length === 1) product = c[0]; }
    if (!product) {
      const v = byVariant.get(codeKey(code));
      if (v?.length === 1) { product = v[0]; via = ` (código de uma medida de ${product.sku || product.name})`; }
      else if (v && v.length > 1) return { ...r, family, status: 'erro', message: `Este código é de medidas de ${v.length} produtos diferentes. Use o código do produto.` };
    }
    if (!product && /^\d+$/.test(code)) product = products.find((p) => p.id === Number(code));
    if (!product) return { ...r, family, status: 'erro', message: 'Código não encontrado no catálogo.' };
    if (!family) return { ...r, family, status: 'erro', message: 'Família em branco.', productId: product.id, productName: product.name };
    const k = familyKey(family);
    const existing = families.get(k);
    const base = { ...r, family, productId: product.id, productName: product.name, from: familyOf(product) };
    let result: CheckedRow;
    if (existing) {
      result = familyKey(familyOf(product)) === k
        ? { ...base, to: existing, status: 'igual', message: 'Já está nesta família.' + via }
        : { ...base, to: existing, status: 'muda', message: `Muda de ${familyOf(product)} para ${existing}.` + via };
    } else {
      let best = '', bestD = 99;
      for (const [fk, name] of families) { const d = distance(k, fk); if (d < bestD) { bestD = d; best = name; } }
      result = bestD <= Math.max(2, Math.floor(k.length * 0.2))
        ? { ...base, status: 'erro', message: `Família não encontrada. Você quis dizer ${best}?` }
        : { ...base, to: family, status: 'nova', message: `Família nova: ${family} será criada.` + via };
    }
    seen.set(product.id, [...(seen.get(product.id) || []), result]);
    return result;
  });
  // produto repetido na planilha
  for (const list of seen.values()) {
    if (list.length < 2) continue;
    const keys = new Set(list.map((x) => familyKey(x.to || x.family)));
    const lines = list.map((x) => x.row).join(', ');
    list.forEach((x, i) => {
      if (keys.size > 1) { x.status = 'erro'; x.message = `Produto repetido com famílias diferentes (linhas ${lines}).`; }
      else if (i > 0) { x.status = 'igual'; x.message = `Repetido da linha ${list[0].row}: vale uma vez só.`; }
    });
  }
  return out;
}

/** Mudanças que serão aplicadas a partir da conferência. */
export function changesFrom(rows: CheckedRow[], allowNew: boolean): FamilyChanges {
  const changes: FamilyChanges = new Map();
  for (const r of rows) if (r.productId && r.to && (r.status === 'muda' || (r.status === 'nova' && allowNew))) changes.set(r.productId, r.to);
  return changes;
}
