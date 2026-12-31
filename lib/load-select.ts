// Seleção pela carga (V4.4).
// Responde "qual peça aguenta?" com os dados dos fabricantes que já estão no catálogo:
//  · apoio:    peso do equipamento ÷ número de apoios, comparado à faixa de carga de
//              coxins, amortecedores de borracha e de mola, calços e bases (Vibra-Stop);
//  · suspenso: equipamento pendurado, pela capacidade à tração e pelos pendurais;
//  · fixacao:  força necessária ÷ número de grampos, comparada à força de retenção (Kifix).
// Nada é inventado: só entram medidas com o número informado pelo fabricante.
import type { Product, Variant } from './catalog';

export type LoadMode = 'apoio' | 'suspenso' | 'fixacao';

/** Faixa de carga (ou força) de uma medida, em kgf. Valor único: min = 0 ("até"). */
export type LoadSpec = { min: number; max: number; single: boolean; field: string; raw: string };

export type LoadQuery = {
  mode: LoadMode;
  /** peso total do equipamento (apoio/suspenso) ou força total necessária (fixação), em kg / kgf */
  total: number;
  /** número de apoios ou de grampos */
  units: number;
  /** folga de segurança: 0,2 = 20% */
  margin: number;
  /** famílias aceitas (vazio = todas do modo) */
  families?: string[];
};

export type LoadMatch = {
  p: Product;
  v: Variant;
  spec: LoadSpec;
  /** onde a carga por unidade cai dentro da faixa do fabricante (0 = início, 1 = limite) */
  position: number;
};

// Só campos em kgf (a capacidade dos mancais, em N, é outra grandeza e fica de fora).
const APOIO = [/^capacidade de carga\b.*kgf/i, /^carga est[áa]tica\b.*kgf/i, /^capacidade [àa] compress[ãa]o\b.*kgf/i, /^carregamento m[áa]x.*kgf/i];
const TRACAO = [/^capacidade [àa] tra[çc][ãa]o\b.*kgf/i];
const FORCA = [/^for[çc]a (de )?reten[çc][ãa]o.*kgf/i];
/** Famílias que apoiam ou suspendem equipamento (batente segura impacto e não entra). */
const SUPPORTS = new Set(['Amortecedores de borracha', 'Amortecedores de mola', 'Bases antivibratórias', 'Calços, ventosas e arruelas', 'Coxins amortecedores']);
const HANGERS = new Set(['Pendurais e amortecedores HVAC']);

const toNumber = (s: string) => Number(s.replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.'));

/** "50 a 200" → 50–200 · "1.500 a 5.000" → 1500–5000 · "200 (440)" → até 200 · "-" → nada */
export function parseLoad(raw: string): { min: number; max: number; single: boolean } | null {
  const text = String(raw || '').replace(/\([^)]*\)/g, ' ').trim();
  const nums = [...text.matchAll(/\d+(?:\.\d{3})*(?:,\d+)?/g)].map((m) => toNumber(m[0])).filter((n) => Number.isFinite(n) && n > 0);
  if (!nums.length) return null;
  if (nums.length >= 2 && /\d\s*(?:a|até|~|–|-)\s*\d/i.test(text)) return { min: Math.min(nums[0], nums[1]), max: Math.max(nums[0], nums[1]), single: false };
  return { min: 0, max: nums[0], single: true };
}

const family = (p: Product) => p.categories[0]?.name || '';

/** Faixa de carga de uma medida no modo pedido (null = o fabricante não informou). */
export function loadSpec(p: Product, v: Variant, mode: LoadMode): LoadSpec | null {
  const fam = family(p);
  let fields: RegExp[];
  if (mode === 'fixacao') fields = FORCA;
  else if (mode === 'suspenso') {
    if (HANGERS.has(fam)) fields = APOIO;
    else if (SUPPORTS.has(fam)) fields = TRACAO;
    else return null;
  } else {
    if (!SUPPORTS.has(fam)) return null;
    fields = APOIO;
  }
  for (const re of fields) {
    const a = (v.attributes || []).find((x) => re.test(x.name));
    if (!a) continue;
    const r = parseLoad(a.value);
    if (r) return { ...r, field: a.name, raw: a.value };
  }
  return null;
}

/** Modos em que o produto tem dados de carga (para mostrar a calculadora na página dele). */
export function loadModes(p: Product): LoadMode[] {
  return (['apoio', 'suspenso', 'fixacao'] as LoadMode[]).filter((m) => p.variations.some((v) => loadSpec(p, v, m)));
}

/** Famílias que têm dados para o modo (para os filtros da calculadora). */
export function loadFamilies(products: Product[], mode: LoadMode): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const p of products) if (p.variations.some((v) => loadSpec(p, v, mode))) map.set(family(p), (map.get(family(p)) || 0) + 1);
  return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** Carga (ou força) por unidade e o valor com a folga de segurança. */
export function perUnit(q: LoadQuery) {
  const each = q.units > 0 ? q.total / q.units : 0;
  return { each, withMargin: each * (1 + Math.max(0, q.margin)) };
}

/** A medida atende? Carga com folga até o limite e, nas faixas, carga real acima do mínimo. */
export function fits(spec: LoadSpec, q: LoadQuery): boolean {
  const { each, withMargin } = perUnit(q);
  if (!(each > 0)) return false;
  if (withMargin > spec.max) return false;
  if (q.mode !== 'fixacao' && !spec.single && each < spec.min) return false;
  return true;
}

const positionOf = (spec: LoadSpec, each: number) =>
  spec.single || spec.max <= spec.min ? Math.min(1, each / spec.max) : Math.min(1, Math.max(0, (each - spec.min) / (spec.max - spec.min)));

/**
 * Medidas que atendem, já ordenadas:
 *  · apoio/suspenso com faixa (borracha): carga mais perto do meio da faixa do fabricante primeiro;
 *  · apoio/suspenso com capacidade única (molas): a menor capacidade que ainda atende com folga,
 *    como se escolhe mola (capacidade logo acima da carga por apoio);
 *  · fixação: o grampo de menor força que ainda segura primeiro (o mais compacto).
 */
export function findByLoad(products: Product[], q: LoadQuery): LoadMatch[] {
  const { each } = perUnit(q);
  if (!(each > 0)) return [];
  const only = q.families?.length ? new Set(q.families) : null;
  const out: LoadMatch[] = [];
  for (const p of products) {
    if (only && !only.has(family(p))) continue;
    for (const v of p.variations) {
      const spec = loadSpec(p, v, q.mode);
      if (!spec || !fits(spec, q)) continue;
      out.push({ p, v, spec, position: positionOf(spec, each) });
    }
  }
  return out.sort((a, b) =>
    q.mode === 'fixacao'
      ? a.spec.max - b.spec.max || a.p.name.localeCompare(b.p.name, 'pt-BR')
      : Math.abs(a.position - (a.spec.single ? 0.85 : 0.5)) - Math.abs(b.position - (b.spec.single ? 0.85 : 0.5)) || a.spec.max - b.spec.max,
  );
}

/** Resultados agrupados por produto, na ordem da melhor medida de cada um. */
export function groupByProduct(matches: LoadMatch[]): { p: Product; best: LoadMatch; others: LoadMatch[] }[] {
  const map = new Map<number, { p: Product; best: LoadMatch; others: LoadMatch[] }>();
  for (const m of matches) {
    const g = map.get(m.p.id);
    if (g) g.others.push(m);
    else map.set(m.p.id, { p: m.p, best: m, others: [] });
  }
  return [...map.values()];
}

/** "50 a 200 kgf" · "até 400 kgf" */
export function specText(spec: LoadSpec) {
  const f = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return spec.single ? `até ${f(spec.max)} kgf` : `${f(spec.min)} a ${f(spec.max)} kgf`;
}

export const kgf = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: n < 10 ? 1 : 0 })} kgf`;
