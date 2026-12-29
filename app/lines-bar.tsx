'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, ArrowRight } from 'lucide-react';
import { Pic } from './pic';
import { WhatsAppIcon } from './whatsapp-icon';
import { shortName, type Product } from '@/lib/catalog';
import { lineFamilies, type ProductLine } from '@/lib/site-settings';

// A seta fica grudada na última palavra: o nome quebra em até duas linhas sem sobrar coluna vazia.
function Label({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  const last = words.pop();
  return (
    <span className="line-label">
      {words.join(' ')}{words.length ? ' ' : ''}
      <span className="line-last">{last}<ChevronDown size={15} aria-hidden="true" /></span>
    </span>
  );
}

type Props = {
  lines: ProductLine[];
  products: Product[];
  activeLine: string;
  hidden?: boolean;
  onLine: (id: string) => void;
  onFamily: (lineId: string, family: string) => void;
  onProduct: (p: Product) => void;
  onContact: (source: string) => void;
};

/**
 * Faixa fixa com as linhas de produtos (V4). Mouse: o painel abre ao passar e
 * mostra as famílias da linha; ao passar por uma família, as peças com foto.
 * Toque: o primeiro toque abre o painel. Teclado: seta para baixo abre, Esc fecha.
 */
export function LinesBar({ lines, products, activeLine, hidden, onLine, onFamily, onProduct, onContact }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [family, setFamily] = useState('');
  const openTimer = useRef(0), closeTimer = useRef(0);
  const pointer = useRef('mouse');
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const byId = new Map(products.map((p) => [p.id, p]));
  const visible = lines.filter((l) => l.visible);
  const current = visible.find((l) => l.id === open) || null;
  const families = current ? lineFamilies(current, products) : [];
  const activeFamily = families.find((f) => f.name === family) || families[0];
  const count = (l: ProductLine) => l.productIds.filter((id) => byId.has(id)).length;

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    const down = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(null); };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', down);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', down); clearTimeout(openTimer.current); clearTimeout(closeTimer.current); };
  }, []);
  useEffect(() => { if (hidden) setOpen(null); }, [hidden]);

  function show(id: string, delay = 0) {
    clearTimeout(closeTimer.current); clearTimeout(openTimer.current);
    const go = () => { setOpen(id); setFamily(''); };
    if (delay) openTimer.current = window.setTimeout(go, delay); else go();
  }
  function hide(delay = 220) {
    clearTimeout(openTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), delay);
  }
  const done = (fn: () => void) => { setOpen(null); fn(); };

  if (!visible.length) return null;
  return (
    <div className={`lines-bar${hidden ? ' lines-hidden' : ''}${open ? ' is-open' : ''}`} ref={root} onPointerLeave={(e) => { if (e.pointerType === 'mouse') hide(); }}>
      <div className="container lines-inner" role="navigation" aria-label="Linhas de produtos">
        <ul className="lines-list" ref={list}>
          {visible.map((l) => (
            <li key={l.id} style={{ '--grow': Math.max(14, l.name.length) } as React.CSSProperties} onPointerEnter={(e) => { if (e.pointerType === 'mouse') show(l.id, open ? 0 : 110); }}>
              <button
                type="button"
                className={`line-trigger${open === l.id ? ' open' : ''}${activeLine === l.id ? ' current' : ''}`}
                aria-expanded={open === l.id}
                aria-controls="line-panel"
                onPointerDown={(e) => { pointer.current = e.pointerType; }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' || e.key === ' ') {
                    e.preventDefault(); show(l.id);
                    requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>('.line-panel button')?.focus());
                  }
                }}
                onClick={() => {
                  if (pointer.current !== 'mouse') { if (open === l.id) setOpen(null); else show(l.id); pointer.current = 'mouse'; return; }
                  done(() => onLine(l.id));
                }}
              >
                <Label name={l.name} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {current && (
        <div className="line-panel" id="line-panel" role="region" aria-label={`Famílias da linha ${current.name}`} onPointerEnter={() => clearTimeout(closeTimer.current)}>
          <div className="container line-panel-inner">
            {families.length ? (
              <>
                <div className="line-panel-side">
                  <p className="line-panel-kicker">Linha de produtos</p>
                  <h3>{current.name}</h3>
                  <p className="line-panel-count">{count(current)} {count(current) === 1 ? 'peça' : 'peças'} em {families.length} {families.length === 1 ? 'família' : 'famílias'}</p>
                  <ul className="line-families">
                    {families.map((f) => (
                      <li key={f.name}>
                        <button
                          type="button"
                          className={f.name === activeFamily?.name ? 'on' : ''}
                          onPointerEnter={() => setFamily(f.name)}
                          onFocus={() => setFamily(f.name)}
                          onClick={() => done(() => onFamily(current.id, f.name))}
                        >
                          <span>{f.name}</span>
                          <b>{f.productIds.length}</b>
                          <ChevronRight size={15} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="line-all" onClick={() => done(() => onLine(current.id))}>
                    Ver toda a linha <ArrowRight size={17} />
                  </button>
                </div>
                {activeFamily && (
                  <div className="line-panel-products" aria-live="polite">
                    <div className="lpp-head">
                      <strong>{activeFamily.name}</strong>
                      <button type="button" onClick={() => done(() => onFamily(current.id, activeFamily.name))}>
                        Ver {activeFamily.productIds.length === 1 ? 'a peça' : `as ${activeFamily.productIds.length} peças`} <ChevronRight size={15} />
                      </button>
                    </div>
                    <div className="lpp-grid">
                      {activeFamily.productIds.slice(0, 8).map((id) => byId.get(id)).filter((p): p is Product => !!p).map((p) => (
                        <button type="button" className="lpp-card" key={p.id} onClick={() => done(() => onProduct(p))}>
                          <span className="lpp-img"><Pic src={p.image} alt="" loading="lazy" /></span>
                          <span className="lpp-name">{shortName(p)}</span>
                          <small>{p.variations.length ? `${p.variations.length} medidas` : 'Referência única'} · {p.supplier || p.brand}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="line-empty">
                <div>
                  <p className="line-panel-kicker">Linha de produtos</p>
                  <h3>{current.name}</h3>
                  <p>{current.emptyMessage}</p>
                </div>
                <button type="button" className="button primary" onClick={() => done(() => onContact(`Linha ${current.name}`))}>
                  <WhatsAppIcon width={19} height={19} /> Consultar pelo WhatsApp
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
