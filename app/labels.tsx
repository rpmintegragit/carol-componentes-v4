'use client';
// Etiqueta de reposição com QR Code (V4.4).
// O cliente imprime etiquetas das peças que usa e cola na máquina, na gaveta ou no estoque.
// Quando a peça precisa ser reposta, qualquer pessoa aponta a câmera do celular para o QR:
// abre a página do produto com medida, quantidade e local, pronta para pedir pelo WhatsApp.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, QrCode, Tags, TriangleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { shortName, type Product } from '@/lib/catalog';
import { qrShape } from '@/lib/qr';
import { replenishUrl, type ReplenishItem } from '@/lib/replenish';

type Format = { id: string; name: string; hint: string; page: [number, number]; label: [number, number]; cols: number; rows: number; top: number; left: number; gapX: number; gapY: number };
// Folhas A4 no padrão mais comum do mercado (mesma medida das etiquetas 99,1 x 38,1 e 99,1 x 67,7)
// e rolos das impressoras térmicas de etiqueta.
const FORMATS: Format[] = [
  { id: 'a4-14', name: 'Folha A4 · 14 etiquetas', hint: '99,1 x 38,1 mm, 2 colunas', page: [210, 297], label: [99.1, 38.1], cols: 2, rows: 7, top: 15.15, left: 4.65, gapX: 2.5, gapY: 0 },
  { id: 'a4-8', name: 'Folha A4 · 8 etiquetas', hint: '99,1 x 67,7 mm, maiores', page: [210, 297], label: [99.1, 67.7], cols: 2, rows: 4, top: 13.1, left: 4.65, gapX: 2.5, gapY: 0 },
  { id: 't-100x50', name: 'Impressora de etiquetas', hint: 'rolo 100 x 50 mm', page: [100, 50], label: [100, 50], cols: 1, rows: 1, top: 0, left: 0, gapX: 0, gapY: 0 },
  { id: 't-60x40', name: 'Impressora de etiquetas', hint: 'rolo 60 x 40 mm', page: [60, 40], label: [60, 40], cols: 1, rows: 1, top: 0, left: 0, gapX: 0, gapY: 0 },
];

export type LabelSite = { base: string; whatsapp: string };

function Qr({ text }: { text: string }) {
  const { size, d } = useMemo(() => qrShape(text), [text]);
  const q = 4, full = size + q * 2;
  return (
    <svg className="lbl-qr" viewBox={`${-q} ${-q} ${full} ${full}`} shapeRendering="crispEdges" role="img" aria-label="QR Code para pedir reposição">
      <rect x={-q} y={-q} width={full} height={full} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}

/** Uma etiqueta. Medidas em mm: a mesma peça serve para a prévia e para a impressão. */
export function Label({ item, company, format, site }: { item: ReplenishItem; company: string; format: Format; site: LabelSite }) {
  const [w, h] = format.label;
  const url = replenishUrl(site.base, item, company);
  const small = h < 45;
  return (
    <div className={`lbl${small ? ' lbl-small' : ''}${w < 70 ? ' lbl-narrow' : ''}`} style={{ width: `${w}mm`, height: `${h}mm` }}>
      <Qr text={url} />
      <div className="lbl-text">
        <span className="lbl-brand">Carol Componentes</span>
        <strong className="lbl-name">{shortName(item.p)}</strong>
        {item.variant && <span className="lbl-line">Medida <b>{item.variant}</b></span>}
        <span className="lbl-line">Repor <b>{item.qty} {item.qty === 1 ? 'unidade' : 'unidades'}</b></span>
        {item.place && <span className="lbl-line">Local <b>{item.place}</b></span>}
        {!small && company && <span className="lbl-line">Empresa <b>{company}</b></span>}
        <span className="lbl-foot">Aponte a câmera para pedir reposição{site.whatsapp && <> · <span className="lbl-nowrap">WhatsApp {site.whatsapp}</span></>}</span>
      </div>
    </div>
  );
}

type Row = ReplenishItem & { copies: number };

export default function LabelMaker({ items, site, onClose }: { items: { p: Product; variant: string; qty: number }[]; site: LabelSite; onClose: () => void }) {
  const [rows, setRows] = useState<Row[]>(() => items.map((i) => ({ ...i, qty: Math.max(1, i.qty || 1), place: '', copies: 1 })));
  const [company, setCompany] = useState(() => { try { return localStorage.getItem('carol-etiqueta-empresa') || ''; } catch { return ''; } });
  const [formatId, setFormatId] = useState('a4-14');
  const [start, setStart] = useState(1);
  const [printing, setPrinting] = useState(false);
  // Prévia em tamanho real quando cabe; no celular, a etiqueta encolhe para caber na janela.
  const [sample, setSample] = useState<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const format = FORMATS.find((f) => f.id === formatId)!;
  const perSheet = format.cols * format.rows;
  const missing = rows.filter((r) => r.p.variations.length > 0 && !r.variant);
  const patch = (i: number, change: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...change } : r)));
  // Todas as etiquetas, na ordem, já com as cópias.
  const labels = rows.flatMap((r) => Array.from({ length: Math.min(50, Math.max(1, r.copies)) }, () => r));
  const offset = perSheet > 1 ? Math.min(perSheet, Math.max(1, start)) - 1 : 0;
  const pages: (Row | null)[][] = [];
  const slots: (Row | null)[] = [...Array(offset).fill(null), ...labels];
  for (let i = 0; i < slots.length; i += perSheet) pages.push(slots.slice(i, i + perSheet));

  useEffect(() => { try { localStorage.setItem('carol-etiqueta-empresa', company); } catch { /* sem armazenamento */ } }, [company]);
  useEffect(() => {
    if (!sample) return;
    const fit = () => {
      const px = (format.label[0] / 25.4) * 96;
      setZoom(Math.min(1, Math.max(0.4, (sample.clientWidth - 8) / px)));
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(sample);
    return () => ro?.disconnect();
  }, [sample, format]);
  useEffect(() => {
    if (!printing) return;
    const html = document.documentElement;
    html.classList.add('carol-printing');
    const style = document.createElement('style');
    style.textContent = `@page{size:${format.page[0]}mm ${format.page[1]}mm;margin:0}`;
    document.head.appendChild(style);
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    // Espera o QR e as fontes entrarem na página antes de abrir a janela de impressão.
    const t = setTimeout(() => { window.print(); if (!('onafterprint' in window)) done(); }, 350);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', done); html.classList.remove('carol-printing'); style.remove(); };
  }, [printing, format]);

  return (
    <>
      <Dialog open onOpenChange={(v) => { if (!v && !printing) onClose(); }}>
        <DialogContent className="lblm" aria-describedby="lblm-desc">
          <DialogTitle><Tags size={26} /> Etiqueta de reposição</DialogTitle>
          <DialogDescription id="lblm-desc">
            Imprima e cole na máquina, na gaveta ou na prateleira. Quando precisar repor, é só apontar a câmera do celular para o QR Code: o pedido abre pronto no WhatsApp da Carol.
          </DialogDescription>
          <div className="lblm-grid">
            <div className="lblm-form">
              <h3>{rows.length === 1 ? 'Peça' : `${rows.length} peças`}</h3>
              <div className="lblm-items">
                {rows.map((r, i) => (
                  <div className="lblm-item" key={r.p.id + ':' + i}>
                    <strong>{shortName(r.p)}</strong>
                    <div className="lblm-fields">
                      {r.p.variations.length > 0 && (
                        <label className="lblm-wide">Medida
                          <select value={r.variant} onChange={(e) => patch(i, { variant: e.target.value })} aria-invalid={!r.variant}>
                            <option value="">Escolha a medida</option>
                            {r.p.variations.map((v) => <option key={v.id} value={v.label}>{v.label}</option>)}
                          </select>
                        </label>
                      )}
                      <label>Repor (un.)
                        <input inputMode="numeric" value={r.qty} onChange={(e) => patch(i, { qty: Math.min(9999, Math.max(1, Math.round(Number(e.target.value.replace(/\D/g, '')) || 1))) })} />
                      </label>
                      <label>Cópias
                        <input inputMode="numeric" value={r.copies} onChange={(e) => patch(i, { copies: Math.min(50, Math.max(1, Math.round(Number(e.target.value.replace(/\D/g, '')) || 1))) })} />
                      </label>
                      <label className="lblm-wide">Local <small>opcional</small>
                        <input maxLength={40} placeholder="Ex.: Prensa 03, gaveta A2" value={r.place} onChange={(e) => patch(i, { place: e.target.value })} />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
              <label className="lblm-company">Empresa <small>opcional, vai no pedido</small>
                <input maxLength={40} placeholder="Nome da sua empresa" value={company} onChange={(e) => setCompany(e.target.value)} />
              </label>
              <fieldset className="lblm-formats">
                <legend>Onde vai imprimir</legend>
                {FORMATS.map((f) => (
                  <label key={f.id} className={formatId === f.id ? 'on' : ''}>
                    <input type="radio" name="lblm-format" value={f.id} checked={formatId === f.id} onChange={() => { setFormatId(f.id); setStart(1); }} />
                    <span><strong>{f.name}</strong><small>{f.hint}</small></span>
                  </label>
                ))}
              </fieldset>
              {perSheet > 1 && (
                <label className="lblm-start">Começar na etiqueta nº
                  <input inputMode="numeric" value={start} onChange={(e) => setStart(Math.min(perSheet, Math.max(1, Math.round(Number(e.target.value.replace(/\D/g, '')) || 1))))} />
                  <small>Para aproveitar uma folha já usada.</small>
                </label>
              )}
            </div>
            <div className="lblm-preview">
              <h3>Prévia</h3>
              <div className="lblm-sample" ref={setSample} style={{ ['--lz' as string]: String(zoom) }}>
                <Label item={rows[0]} company={company} format={format} site={site} />
              </div>
              {perSheet > 1 && (
                <div className="lblm-sheet" aria-label={`Folha com ${perSheet} etiquetas`} style={{ gridTemplateColumns: `repeat(${format.cols}, 1fr)` }}>
                  {Array.from({ length: perSheet }, (_, i) => {
                    const used = i < offset;
                    const filled = !used && i - offset < labels.length;
                    return <span key={i} className={used ? 'used' : filled ? 'fill' : ''}>{i + 1}</span>;
                  })}
                </div>
              )}
              <p className="lblm-count">{labels.length} {labels.length === 1 ? 'etiqueta' : 'etiquetas'}{perSheet > 1 ? ` em ${pages.length} ${pages.length === 1 ? 'folha' : 'folhas'}` : ''}.</p>
              <p className="lblm-tip"><QrCode size={16} /> Na janela de impressão, use tamanho real (100%) e margens nenhuma. Teste antes numa folha comum, por cima da folha de etiquetas, contra a luz.</p>
            </div>
          </div>
          {missing.length > 0 && <p className="lblm-warn" role="alert"><TriangleAlert size={16} /> Escolha a medida de {missing.map((r) => shortName(r.p)).join(', ')} para a etiqueta pedir a peça certa.</p>}
          <div className="lblm-actions">
            <button type="button" className="button secondary" onClick={onClose}>Fechar</button>
            <button type="button" className="button primary" disabled={!!missing.length || printing} onClick={() => setPrinting(true)}>
              <Printer size={18} /> Imprimir {labels.length > 1 ? `${labels.length} etiquetas` : 'etiqueta'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      {printing && createPortal(
        <div id="carol-labels-print" aria-hidden="true">
          {pages.map((slotsOfPage, pi) => (
            <div className="lbl-page" key={pi} style={{ width: `${format.page[0]}mm`, height: `${format.page[1]}mm` }}>
              {slotsOfPage.map((r, si) => {
                if (!r) return null;
                const col = si % format.cols, row = Math.floor(si / format.cols);
                return (
                  <div key={si} className="lbl-slot" style={{ left: `${format.left + col * (format.label[0] + format.gapX)}mm`, top: `${format.top + row * (format.label[1] + format.gapY)}mm` }}>
                    <Label item={r} company={company} format={format} site={site} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
