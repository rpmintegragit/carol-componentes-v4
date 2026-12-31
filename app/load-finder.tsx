'use client';
// "Qual peça aguenta?" · seleção pela carga (V4.4).
// Calculadora para quem compra e para quem projeta: peso da máquina e número de apoios
// (coxins, amortecedores, molas, calços), equipamento pendurado (pendurais e coxins à
// tração) ou força de fixação (grampos e fechos). Usa só os números dos fabricantes.
import { useState } from 'react';
import { ArrowUpDown, Check, Gauge, Minus, Plus, ShieldCheck, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { shortName, type Product } from '@/lib/catalog';
import {
  findByLoad, fits, groupByProduct, kgf, loadFamilies, loadModes, loadSpec, perUnit, specText,
  type LoadMatch, type LoadMode, type LoadQuery,
} from '@/lib/load-select';
import { Pic } from './pic';

export type LoadState = Pick<LoadQuery, 'mode' | 'total' | 'units' | 'margin'>;

const MARGINS = [0, 0.1, 0.2, 0.3, 0.5];
const MODE_TEXT: Record<LoadMode, { tab: string; total: string; unit: string; units: string; each: string; help: string }> = {
  apoio: { tab: 'Apoiar máquina', total: 'Peso total do equipamento', unit: 'kg', units: 'Número de apoios', each: 'Cada apoio recebe', help: 'Coxins, amortecedores de borracha e de mola, calços e bases.' },
  suspenso: { tab: 'Pendurar equipamento', total: 'Peso do equipamento', unit: 'kg', units: 'Pontos de fixação', each: 'Cada ponto sustenta', help: 'Pendurais e coxins que trabalham à tração.' },
  fixacao: { tab: 'Fixar com grampo', total: 'Força para segurar a peça', unit: 'kgf', units: 'Quantidade de grampos', each: 'Cada grampo precisa segurar', help: 'Grampos verticais, horizontais, torpedo, pneumáticos, tensores e fechos.' },
};
const DEFAULT: LoadState = { mode: 'apoio', total: 0, units: 4, margin: 0.2 };
const KEY = 'carol-carga';

/** Últimos valores digitados (valem para a calculadora e para a ajuda na página do produto). */
export function loadMemory(): LoadState {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) || 'null') as Partial<LoadState> | null;
    if (!raw) return { ...DEFAULT };
    return {
      mode: raw.mode === 'suspenso' || raw.mode === 'fixacao' ? raw.mode : 'apoio',
      total: Number(raw.total) > 0 ? Number(raw.total) : 0,
      units: Math.min(100, Math.max(1, Math.round(Number(raw.units) || 4))),
      margin: MARGINS.includes(Number(raw.margin)) ? Number(raw.margin) : 0.2,
    };
  } catch { return { ...DEFAULT }; }
}
function remember(s: LoadState) { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* navegador sem armazenamento */ } }

const parseNumber = (v: string) => {
  const n = Number(String(v).replace(/\s/g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1_000_000) : 0;
};
const show = (n: number) => (n > 0 ? n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '');

function NumberField({ label, value, unit, onChange, id }: { label: string; value: number; unit: string; onChange: (n: number) => void; id: string }) {
  const [text, setText] = useState(show(value));
  // Valor trocado por fora (outro campo, memória da sessão): o texto acompanha.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (parseNumber(text) !== value) setText(show(value));
  }
  return (
    <label className="loadf-field" htmlFor={id}>
      <span>{label}</span>
      <span className="loadf-input">
        <input id={id} inputMode="decimal" autoComplete="off" placeholder="0" value={text}
          onChange={(e) => { const t = e.target.value.replace(/[^\d.,]/g, '').slice(0, 12); setText(t); onChange(parseNumber(t)); }} />
        <em>{unit}</em>
      </span>
    </label>
  );
}

function Stepper({ label, value, onChange, id }: { label: string; value: number; onChange: (n: number) => void; id: string }) {
  return (
    <div className="loadf-field">
      <span id={id}>{label}</span>
      <span className="loadf-step" role="group" aria-labelledby={id}>
        <button type="button" aria-label="Diminuir" disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))}><Minus size={16} /></button>
        <input aria-labelledby={id} inputMode="numeric" value={value} onChange={(e) => onChange(Math.min(100, Math.max(1, Math.round(Number(e.target.value.replace(/\D/g, '')) || 1))))} />
        <button type="button" aria-label="Aumentar" disabled={value >= 100} onClick={() => onChange(Math.min(100, value + 1))}><Plus size={16} /></button>
      </span>
    </div>
  );
}

function MarginPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="loadf-field">
      <span>Folga de segurança</span>
      <span className="loadf-seg" role="radiogroup" aria-label="Folga de segurança">
        {MARGINS.map((m) => (
          <button type="button" role="radio" aria-checked={value === m} key={m} onClick={() => onChange(m)}>{Math.round(m * 100)}%</button>
        ))}
      </span>
    </div>
  );
}

/** Barra da faixa do fabricante com a posição da carga por unidade. */
function RangeBar({ m, each }: { m: LoadMatch; each: number }) {
  const pct = Math.round(m.position * 100);
  return (
    <div className="loadf-range" aria-label={`Sua carga de ${kgf(each)} fica em ${pct}% da faixa`}>
      <span className="loadf-track"><i style={{ left: `${Math.min(97, Math.max(3, pct))}%` }} /></span>
      <small><span>{m.spec.single ? '0' : m.spec.min.toLocaleString('pt-BR')}</span><b>{kgf(each)}</b><span>{m.spec.max.toLocaleString('pt-BR')} kgf</span></small>
    </div>
  );
}

export default function LoadFinder({ products, start, onClose, onProduct, onAdd, onHelp }: {
  products: Product[];
  start?: Partial<LoadState>;
  onClose: () => void;
  onProduct: (p: Product, variant: string) => void;
  onAdd: (p: Product, variant: string, qty: number) => void;
  onHelp: (text: string) => void;
}) {
  const [q, setQ] = useState<LoadState>(() => ({ ...loadMemory(), ...start }));
  const [families, setFamilies] = useState<string[]>([]);
  const [limit, setLimit] = useState(12);
  const [added, setAdded] = useState<string[]>([]);
  const update = (change: Partial<LoadState>) => setQ((x) => { const next = { ...x, ...change }; remember(next); return next; });
  const t = MODE_TEXT[q.mode];
  // Conta leve (algumas centenas de medidas): refeita a cada digitação, sem memorizar.
  const available = loadFamilies(products, q.mode);
  const chosen = families.filter((f) => available.some((a) => a.name === f));
  const groups = groupByProduct(findByLoad(products, { ...q, families: chosen }));
  const { each, withMargin } = perUnit(q);
  const summary = `${t.each} ${kgf(each)}${q.margin ? ` · com folga de ${Math.round(q.margin * 100)}%: ${kgf(withMargin)}` : ''}`;
  const helpText = q.mode === 'fixacao'
    ? `Seleção pela carga: força de ${kgf(q.total)} com ${q.units} grampo(s), ${kgf(each)} por grampo, folga de ${Math.round(q.margin * 100)}%`
    : `Seleção pela carga: equipamento de ${show(q.total)} kg em ${q.units} ${q.mode === 'apoio' ? 'apoio(s)' : 'ponto(s) de fixação'}, ${kgf(each)} por ${q.mode === 'apoio' ? 'apoio' : 'ponto'}, folga de ${Math.round(q.margin * 100)}%`;

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="loadf" aria-describedby="loadf-desc">
        <DialogTitle><Gauge size={26} /> Qual peça aguenta?</DialogTitle>
        <DialogDescription id="loadf-desc">Informe o peso ou a força e veja as medidas que atendem, com os números dos fabricantes.</DialogDescription>
        <div className="loadf-modes" role="tablist" aria-label="O que você precisa fazer">
          {(Object.keys(MODE_TEXT) as LoadMode[]).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={q.mode === m} onClick={() => { update({ mode: m }); setFamilies([]); setLimit(12); }}>{MODE_TEXT[m].tab}</button>
          ))}
        </div>
        <p className="loadf-help">{t.help}</p>
        <div className="loadf-form">
          <NumberField id="loadf-total" label={t.total} unit={t.unit} value={q.total} onChange={(n) => update({ total: n })} />
          <Stepper id="loadf-units" label={t.units} value={q.units} onChange={(n) => update({ units: n })} />
          <MarginPicker value={q.margin} onChange={(n) => update({ margin: n })} />
        </div>
        {each > 0 && <p className="loadf-sum" aria-live="polite"><ShieldCheck size={17} /> {summary}</p>}
        {available.length > 1 && (
          <div className="loadf-fams" aria-label="Filtrar por família">
            {available.map((f) => {
              const on = chosen.includes(f.name);
              return <button key={f.name} type="button" aria-pressed={on} onClick={() => setFamilies((x) => (on ? x.filter((n) => n !== f.name) : [...x, f.name]))}>{f.name}</button>;
            })}
            {chosen.length > 0 && <button type="button" className="loadf-clear" onClick={() => setFamilies([])}><X size={14} /> Todas</button>}
          </div>
        )}
        <div className="loadf-results" aria-live="polite">
          {!each ? (
            <p className="loadf-empty">Digite {q.mode === 'fixacao' ? 'a força' : 'o peso'} para ver as medidas que atendem.</p>
          ) : !groups.length ? (
            <div className="loadf-empty">
              <p>Nenhuma medida do catálogo atende {kgf(each)} por {q.mode === 'fixacao' ? 'grampo' : q.mode === 'apoio' ? 'apoio' : 'ponto'}{q.margin ? ' com essa folga' : ''}.</p>
              <p>Tente mais {q.mode === 'fixacao' ? 'grampos' : 'apoios'} ou fale com a equipe: há linhas sob consulta.</p>
            </div>
          ) : (
            <>
              <p className="loadf-count"><strong>{groups.length === 1 ? '1 modelo atende' : `${groups.length} modelos atendem`}</strong>
                <span><ArrowUpDown size={14} /> {q.mode === 'fixacao' ? 'Do mais compacto ao mais forte' : 'Melhor encaixe na faixa do fabricante primeiro'}</span></p>
              <div className="loadf-list">
                {groups.slice(0, limit).map(({ p, best, others }) => (
                  <article className="loadf-card" key={p.id}>
                    <Pic src={p.image} alt="" loading="lazy" />
                    <div>
                      <small>{p.categories[0]?.name} · {p.supplier || p.brand}</small>
                      <h3>{shortName(p)}</h3>
                      <p className="loadf-spec">Medida <strong>{best.v.label}</strong> · {best.spec.field.replace(/\s*\(kgf\)/i, '').replace(/\s*kgf.*$/i, '')}: <strong>{specText(best.spec)}</strong></p>
                      <RangeBar m={best} each={each} />
                      {others.length > 0 && <p className="loadf-others">Também atendem: {others.slice(0, 6).map((o) => o.v.label).join(', ')}{others.length > 6 ? ` e mais ${others.length - 6}` : ''}</p>}
                      <div className="loadf-actions">
                        <button type="button" className="button secondary" onClick={() => onProduct(p, best.v.label)}>Ver produto</button>
                        <button type="button" className="button primary" onClick={() => { onAdd(p, best.v.label, q.units); setAdded((a) => [...a, `${p.id}:${best.v.label}`]); }}>
                          {added.includes(`${p.id}:${best.v.label}`) ? <><Check size={16} /> Na cotação</> : <><Plus size={16} /> Adicionar {q.units} à cotação</>}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {groups.length > limit && <button type="button" className="loadf-more" onClick={() => setLimit((n) => n + 12)}>Ver mais {Math.min(12, groups.length - limit)} modelos</button>}
            </>
          )}
        </div>
        <div className="loadf-foot">
          <p>Seleção preliminar com os dados dos fabricantes. Peso fora do centro, impacto ou vibração forte pedem mais folga. A equipe da Carol confirma a escolha na cotação.</p>
          <button type="button" className="button outline" disabled={!each} onClick={() => onHelp(helpText)}>Pedir ajuda com estes dados</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Ajuda dentro da página do produto: quais medidas DESTE modelo aguentam a carga. */
export function LoadHelper({ product, onPick, onFinder }: {
  product: Product;
  onPick: (variant: string) => void;
  onFinder: (s: LoadState) => void;
}) {
  const modes = loadModes(product);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState<LoadState>(() => {
    const m = loadMemory();
    return { ...m, mode: modes.includes(m.mode) ? m.mode : modes[0] || 'apoio' };
  });
  if (!modes.length) return null;
  const update = (change: Partial<LoadState>) => setQ((x) => { const next = { ...x, ...change }; remember(next); return next; });
  const t = MODE_TEXT[q.mode];
  const { each } = perUnit(q);
  const ok = product.variations
    .map((v) => ({ v, spec: loadSpec(product, v, q.mode) }))
    .filter((x): x is { v: typeof x.v; spec: NonNullable<typeof x.spec> } => !!x.spec && fits(x.spec, q));
  const best = each > 0 ? findByLoad([product], q)[0] : undefined;
  return (
    <div className={`loadh${open ? ' open' : ''}`}>
      <button type="button" className="loadh-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Gauge size={18} /> <span>Qual medida aguenta? <strong>Calcule pela {q.mode === 'fixacao' ? 'força' : 'carga'}</strong></span>
      </button>
      {open && (
        <div className="loadh-body">
          {modes.length > 1 && (
            <div className="loadf-modes small" role="tablist" aria-label="Uso">
              {modes.map((m) => <button key={m} type="button" role="tab" aria-selected={q.mode === m} onClick={() => update({ mode: m })}>{MODE_TEXT[m].tab}</button>)}
            </div>
          )}
          <div className="loadf-form compact">
            <NumberField id={`loadh-total-${product.id}`} label={t.total} unit={t.unit} value={q.total} onChange={(n) => update({ total: n })} />
            <Stepper id={`loadh-units-${product.id}`} label={t.units} value={q.units} onChange={(n) => update({ units: n })} />
            <MarginPicker value={q.margin} onChange={(n) => update({ margin: n })} />
          </div>
          {each > 0 && (
            ok.length ? (
              <div className="loadh-ok" aria-live="polite">
                <p>{t.each} {kgf(each)}. {ok.length === 1 ? 'Esta medida atende:' : `${ok.length} medidas atendem:`}</p>
                <div>
                  {ok.map(({ v, spec }) => (
                    <button type="button" key={v.id} className={best?.v.id === v.id ? 'best' : ''} onClick={() => onPick(v.label)} title={`${spec.field}: ${spec.raw}`}>
                      <strong>{v.label}</strong><small>{specText(spec)}{best?.v.id === v.id ? ' · melhor encaixe' : ''}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="loadh-none" aria-live="polite">
                <p>Nenhuma medida deste modelo atende {kgf(each)} por {q.mode === 'fixacao' ? 'grampo' : q.mode === 'apoio' ? 'apoio' : 'ponto'}.</p>
                <button type="button" className="text-action" onClick={() => onFinder(q)}>Ver outros modelos que atendem</button>
              </div>
            )
          )}
          <small className="loadh-note">Dados do fabricante. A equipe confirma a escolha na cotação.</small>
        </div>
      )}
    </div>
  );
}
