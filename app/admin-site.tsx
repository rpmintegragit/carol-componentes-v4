'use client';
// Telas de manutenção do site (V4): linhas do menu, catálogo PDF, marcas e
// catálogos, contato e horários, textos. Pensadas para uso sem conhecimento
// técnico: tudo com pré-visualização, avisos claros e confirmação antes de apagar.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, Clock, Eye, EyeOff, ExternalLink, FileText,
  FileUp, ImagePlus, Layers, LoaderCircle, MapPin, Phone, Plus, RotateCcw, Save, Search, Shapes, Sparkles, Trash2, TriangleAlert, Type,
} from 'lucide-react';
import { shortName, cardImage, normalize, type Product } from '@/lib/catalog';
import { maskPhone } from '@/lib/validation';
import {
  formatBytes, lineFamilies, telHref, waNumber, addressQuery,
  type SiteSettings, type ProductLine, type BrandEntry, type HoursRow, type Milestone, type TechnicalChapter, titleLines, plainTitle
} from '@/lib/site-settings';
import { WhatsAppIcon } from './whatsapp-icon';
import { CatalogPagesCard, ChapterViewer, readCatalog, type ReadResult } from './admin-catalog-pages';

export type Uploaded = { url: string; preview?: string; name: string; size: number };
export type SiteTools = {
  site: SiteSettings;
  products: Product[];
  /** grava o catálogo de produtos (com cópia de segurança) e mostra a mensagem */
  saveCatalog: (next: Product[], message: string) => Promise<void>;
  busy: boolean;
  view: (url: string) => string;
  upload: (file: Blob, name: string) => Promise<Uploaded>;
  save: (next: SiteSettings, message: string) => Promise<void>;
  setDirty: (dirty: boolean) => void;
  siteHref: string;
  run: (fn: () => Promise<void>) => Promise<void>;
};

// ---------- peças reutilizáveis ----------
export function useDraft<T>(value: T, setDirty: (d: boolean) => void) {
  const [draft, setDraft] = useState<T>(() => structuredClone(value));
  const saved = JSON.stringify(value);
  useEffect(() => { setDraft(structuredClone(value)); }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(draft) !== saved;
  useEffect(() => { setDirty(dirty); }, [dirty, setDirty]);
  useEffect(() => () => setDirty(false), [setDirty]);
  return [draft, setDraft, dirty, () => setDraft(structuredClone(value))] as const;
}

export function SaveBar({ dirty, busy, onSave, onDiscard, what }: { dirty: boolean; busy: boolean; onSave: () => void; onDiscard: () => void; what: string }) {
  return (
    <div className={`adm-savebar${dirty ? ' is-dirty' : ''}`} role="region" aria-label="Salvar alterações">
      <span>{dirty ? <><TriangleAlert size={18} /> Você tem alterações em {what} ainda não publicadas.</> : <><Check size={18} /> Tudo publicado. Nenhuma alteração pendente.</>}</span>
      <div>
        <button type="button" disabled={!dirty || busy} onClick={onDiscard}><RotateCcw size={17} /> Descartar</button>
        <button type="button" className="admin-primary" disabled={!dirty || busy} onClick={onSave}>{busy ? <LoaderCircle className="spin" size={18} /> : <Save size={18} />} {busy ? 'Publicando…' : 'Salvar e publicar no site'}</button>
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={`adm-toggle${checked ? ' on' : ''}`} onClick={() => onChange(!checked)}>
      <span className="adm-toggle-track"><span /></span>
      <span className="adm-toggle-text"><strong>{label}</strong>{hint && <small>{hint}</small>}</span>
    </button>
  );
}

export function Mover({ index, total, onMove, label }: { index: number; total: number; onMove: (to: number) => void; label: string }) {
  return (
    <span className="adm-mover">
      <button type="button" aria-label={`Subir ${label}`} title="Subir" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp size={16} /></button>
      <button type="button" aria-label={`Descer ${label}`} title="Descer" disabled={index === total - 1} onClick={() => onMove(index + 1)}><ArrowDown size={16} /></button>
    </span>
  );
}
export const moveItem = <T,>(list: T[], from: number, to: number) => { const next = [...list]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next; };

export function FileButton({ accept, onFile, children, className, disabled }: { accept: string; onFile: (f: File) => void; children: ReactNode; className?: string; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={input} className="admin-file-input" type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
      <button type="button" className={className} disabled={disabled} onClick={() => input.current?.click()}>{children}</button>
    </>
  );
}

export function DropZone({ accept, onFile, title, hint, disabled }: { accept: string; onFile: (f: File) => void; title: string; hint: string; disabled?: boolean }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      className={`adm-drop${over ? ' over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f && !disabled) onFile(f); }}
    >
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
      <FileUp size={30} />
      <strong>{title}</strong>
      <span>{hint}</span>
      <button type="button" className="admin-primary" disabled={disabled} onClick={() => input.current?.click()}>Escolher arquivo no computador</button>
    </div>
  );
}

/** Converte uma imagem enviada em WebP leve, preservando a transparência. */
async function toWebp(file: File, maxW: number, maxH: number, quality = 0.88): Promise<Blob> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error('Use uma imagem JPG, PNG ou WebP.');
  if (file.size > 15_000_000) throw Error('A imagem passa de 15 MB. Use uma imagem menor.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/webp', quality));
  if (!blob) throw Error('Não foi possível preparar a imagem. Tente outro arquivo.');
  return blob;
}
function asPdf(file: File): Blob {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf) throw Error('Escolha um arquivo PDF (.pdf).');
  if (file.size > 40_000_000) throw Error(`O PDF tem ${formatBytes(file.size)} e o limite é 40 MB. Exporte em qualidade para web e tente de novo.`);
  return file.type === 'application/pdf' ? file : new Blob([file], { type: 'application/pdf' });
}
const dateTime = (t?: number) => t ? new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';

export function Intro({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return <div className="adm-intro" aria-label={title}><span className="adm-intro-icon">{icon}</span><p>{children}</p></div>;
}

// =====================================================================
// LINHAS DO MENU
// =====================================================================
export function LinesEditor(t: SiteTools) {
  const [lines, setLines, dirty, reset] = useDraft(t.site.lines, t.setDirty);
  const [selected, setSelected] = useState(t.site.lines[0]?.id || '');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'in' | 'none'>('all');
  const [open, setOpen] = useState<string[]>([]);
  const current = lines.find((l) => l.id === selected) || lines[0];
  const families = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of t.products) { const f = p.categories[0]?.name || 'Outros'; map.set(f, [...(map.get(f) || []), p]); }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [t.products]);
  const inAny = (id: number) => lines.some((l) => l.productIds.includes(id));
  const unassigned = t.products.filter((p) => !inAny(p.id));
  const q = normalize(query.trim());
  const visibleRows = (list: Product[]) => list.filter((p) =>
    (!q || normalize(`${p.name} ${p.sku} ${p.brand} ${p.categories[0]?.name || ''}`).includes(q)) &&
    (filter === 'all' || (filter === 'in' ? current?.productIds.includes(p.id) : !inAny(p.id))));
  const patch = (id: string, change: Partial<ProductLine>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...change } : l)));
  const setMembers = (ids: number[], on: boolean) => current && patch(current.id, { productIds: on ? [...new Set([...current.productIds, ...ids])] : current.productIds.filter((x) => !ids.includes(x)) });
  const toggleOpen = (f: string) => setOpen((o) => (o.includes(f) ? o.filter((x) => x !== f) : [...o, f]));
  const fams = current ? lineFamilies(current, t.products) : [];
  const count = (l: ProductLine) => l.productIds.filter((id) => t.products.some((p) => p.id === id)).length;
  function addLine() {
    const id = 'linha-' + Date.now().toString(36);
    setLines((ls) => [...ls, { id, name: 'Nova linha', visible: true, productIds: [], emptyMessage: 'Linha disponível sob consulta. Fale com a nossa equipe para conhecer as opções e medidas.' }]);
    setSelected(id);
  }
  function removeLine(l: ProductLine) {
    if (!confirm(`Remover a linha “${l.name}” do menu? As peças continuam no catálogo.`)) return;
    const rest = lines.filter((x) => x.id !== l.id);
    setLines(rest);
    setSelected(rest[0]?.id || '');
  }
  const save = () => t.run(() => t.save({ ...t.site, lines }, 'Linhas do menu publicadas. Abra o site para ver a faixa azul atualizada.'));

  return (
    <div className="adm-panel">
      <Intro icon={<Layers size={26} />} title="Linhas do menu">
        São as linhas da faixa azul do topo do site. Ao passar o mouse em uma linha, o visitante vê as famílias e as peças que você marcar aqui. Use as setas para mudar a ordem.
      </Intro>
      <div className="adm-preview-bar" aria-label="Pré-visualização da faixa do topo">
        {lines.filter((l) => l.visible).map((l) => (
          <button type="button" key={l.id} className={l.id === current?.id ? 'on' : ''} onClick={() => setSelected(l.id)}>{l.name} <ChevronDown size={13} /></button>
        ))}
        {!lines.some((l) => l.visible) && <span>Nenhuma linha visível: a faixa não aparece no site.</span>}
      </div>
      {unassigned.length > 0 && (
        <div className="adm-alert">
          <TriangleAlert size={19} />
          <span><strong>{unassigned.length} {unassigned.length === 1 ? 'peça não aparece' : 'peças não aparecem'} em nenhuma linha.</strong> Elas continuam no catálogo e em “Mais famílias” no fim da página.</span>
          <button type="button" onClick={() => { setFilter('none'); setQuery(''); }}>Mostrar quais são</button>
        </div>
      )}
      <div className="adm-lines">
        <aside className="adm-lines-list" aria-label="Linhas">
          <ol>
            {lines.map((l, i) => (
              <li key={l.id} className={`${l.id === current?.id ? 'on' : ''}${l.visible ? '' : ' hidden-line'}`}>
                <button type="button" className="adm-line-pick" onClick={() => setSelected(l.id)}>
                  <span className="adm-line-num">{i + 1}</span>
                  <span><strong>{l.name || 'Sem nome'}</strong><small>{count(l) ? `${count(l)} peças · ${lineFamilies(l, t.products).length} famílias` : 'Sem peças · mostra convite para consulta'}{l.visible ? '' : ' · oculta'}</small></span>
                </button>
                <Mover index={i} total={lines.length} label={l.name} onMove={(to) => setLines(moveItem(lines, i, to))} />
              </li>
            ))}
          </ol>
          <button type="button" className="adm-add" onClick={addLine}><Plus size={18} /> Adicionar linha</button>
        </aside>
        {current && (
          <section className="adm-card adm-line-editor" aria-label={`Editar linha ${current.name}`}>
            <div className="adm-line-head">
              <label className="adm-grow">Nome da linha no menu<input value={current.name} maxLength={80} onChange={(e) => patch(current.id, { name: e.target.value })} /></label>
              <Toggle checked={current.visible} onChange={(v) => patch(current.id, { visible: v })} label={current.visible ? 'Aparece no site' : 'Oculta no site'} hint="Desligue para esconder sem apagar" />
            </div>
            <p className="adm-line-summary">
              <strong>{count(current)}</strong> {count(current) === 1 ? 'peça' : 'peças'} nesta linha{fams.length ? <> · famílias que aparecem ao passar o mouse: {fams.map((f) => f.name).join(', ')}</> : ''}.
            </p>
            {!count(current) && (
              <label>Mensagem mostrada enquanto a linha não tiver peças
                <textarea rows={2} maxLength={300} value={current.emptyMessage} onChange={(e) => patch(current.id, { emptyMessage: e.target.value })} />
              </label>
            )}
            <h3 className="adm-subtitle">Peças desta linha</h3>
            <p className="adm-help">Marque uma família inteira ou abra a família para marcar peça por peça. Uma peça pode estar em mais de uma linha.</p>
            <div className="adm-filterbar">
              <label className="adm-search-field"><Search size={18} /><input placeholder="Buscar peça, código ou família" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar peças" /></label>
              <div className="adm-segment" role="group" aria-label="Mostrar">
                {([['all', 'Todas'], ['in', 'Só desta linha'], ['none', `Sem linha (${unassigned.length})`]] as const).map(([v, label]) => (
                  <button type="button" key={v} aria-pressed={filter === v} onClick={() => setFilter(v)}>{label}</button>
                ))}
              </div>
            </div>
            <div className="adm-families">
              {[...families].sort((a, b) => Number(b[1].some((p) => current.productIds.includes(p.id))) - Number(a[1].some((p) => current.productIds.includes(p.id)))).map(([family, list]) => {
                const rows = visibleRows(list);
                if (!rows.length) return null;
                const ids = list.map((p) => p.id);
                const inLine = ids.filter((id) => current.productIds.includes(id)).length;
                const expanded = open.includes(family) || !!q || filter === 'none';
                return (
                  <div className={`adm-family${inLine ? ' has' : ''}`} key={family}>
                    <div className="adm-family-head">
                      <input
                        type="checkbox"
                        aria-label={`Família ${family} inteira nesta linha`}
                        checked={inLine === ids.length}
                        ref={(el) => { if (el) el.indeterminate = inLine > 0 && inLine < ids.length; }}
                        onChange={(e) => setMembers(ids, e.target.checked)}
                      />
                      <button type="button" className="adm-family-toggle" aria-expanded={expanded} onClick={() => toggleOpen(family)}>
                        <span><strong>{family}</strong><small>{inLine ? `${inLine} de ${ids.length} nesta linha` : `${ids.length} ${ids.length === 1 ? 'peça' : 'peças'}`}</small></span>
                        <ChevronRight size={18} className={expanded ? 'rot' : ''} />
                      </button>
                    </div>
                    {expanded && (
                      <ul>
                        {rows.map((p) => {
                          const others = lines.filter((l) => l.id !== current.id && l.productIds.includes(p.id));
                          return (
                            <li key={p.id}>
                              <label className="adm-product-row">
                                <input type="checkbox" checked={current.productIds.includes(p.id)} onChange={(e) => setMembers([p.id], e.target.checked)} />
                                <img src={cardImage(p.image)} alt="" loading="lazy" onError={(e) => { e.currentTarget.src = p.image; }} />
                                <span><strong>{shortName(p)}</strong><small>{[p.sku, p.supplier || p.brand].filter(Boolean).join(' · ')}{others.length ? ` · também em ${others.map((o) => o.name).join(', ')}` : ''}</small></span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="adm-danger-zone">
              <button type="button" className="adm-danger" onClick={() => removeLine(current)}><Trash2 size={17} /> Remover esta linha do menu</button>
            </div>
          </section>
        )}
      </div>
      <SaveBar dirty={dirty} busy={t.busy} onSave={save} onDiscard={reset} what="linhas do menu" />
    </div>
  );
}

// =====================================================================
// CATÁLOGO PDF
// =====================================================================
export function CatalogEditor(t: SiteTools) {
  const [c, setC, dirty, reset] = useDraft(t.site.catalog, t.setDirty);
  const [sending, setSending] = useState('');
  const set = (change: Partial<SiteSettings['catalog']>) => setC((x) => ({ ...x, ...change }));
  const setChapter = (i: number, change: Partial<TechnicalChapter>) => set({ chapters: c.chapters.map((ch, j) => (j === i ? { ...ch, ...change } : ch)) });
  const [matches, setMatches] = useState<ReadResult['matches'] | null>(null);
  const [moved, setMoved] = useState<ReadResult['moved']>([]);
  const [readError, setReadError] = useState('');
  const [testing, setTesting] = useState(0);
  const sendPdf = (file: File) => t.run(async () => {
    const blob = asPdf(file); setSending(`Enviando ${file.name} (${formatBytes(file.size)})…`);
    setReadError('');
    try {
      const up = await t.upload(blob, file.name);
      const pdf = { url: up.url, name: file.name, size: up.size, updatedAt: Date.now() };
      // PDFs anteriores continuam reconhecidos nos produtos que apontam para eles.
      const history = [...new Set([t.site.catalog.pdf.url, ...c.history].filter((u) => u && u !== up.url))].slice(0, 20);
      try {
        // O arquivo novo é lido aqui mesmo, no navegador, antes de publicar.
        const r = await readCatalog({ file, viewUrl: t.view(up.url), url: up.url, draft: { ...c, pdf, history }, before: t.site.catalog, products: t.products, view: t.view, onProgress: setSending });
        set({ pdf, history, index: r.index, chapters: r.chapters });
        setMatches(r.matches);
        setMoved(r.moved);
        if (r.textless) setReadError('Este PDF quase não tem texto (parece digitalizado). Confira as páginas dos produtos e ajuste à mão.');
      } catch {
        set({ pdf, history });
        setMatches(null);
        setMoved([]);
        setReadError('O PDF foi enviado, mas o painel não conseguiu ler as páginas dele. Use “Ler o PDF de novo” ou ajuste as páginas à mão.');
      }
    }
    finally { setSending(''); }
  });
  const sendCover = (file: File) => t.run(async () => {
    setSending('Preparando a capa…');
    try { const blob = await toWebp(file, 1000, 1414, 0.86); const up = await t.upload(blob, file.name.replace(/\.\w+$/, '') + '.webp'); set({ cover: up.url }); }
    finally { setSending(''); }
  });
  const save = () => t.run(async () => {
    await t.save({ ...t.site, catalog: c }, 'Catálogo publicado. O botão “Baixar catálogo completo” e as páginas dos produtos já usam este arquivo.');
    setMatches(null);
    setMoved([]);
  });
  const pdfUrl = t.view(c.pdf.url);
  const changedPdf = c.pdf.url !== t.site.catalog.pdf.url;
  return (
    <div className="adm-panel">
      <Intro icon={<FileText size={26} />} title="Catálogo PDF">
        É o arquivo que o visitante baixa em “Baixar catálogo completo” e abre pela capa e pelos quadros do catálogo técnico. Troque o PDF e a capa aqui quando sair uma edição nova.
      </Intro>
      {sending && <div className="adm-progress"><LoaderCircle className="spin" size={18} /> {sending}</div>}
      <div className="adm-grid-2">
        <section className="adm-card">
          <h3 className="adm-card-title">Arquivo do catálogo</h3>
          <div className="adm-file">
            <FileText size={34} />
            <div>
              <strong>{c.pdf.name || 'catalogo.pdf'}</strong>
              <small>{[formatBytes(c.pdf.size), c.pdf.updatedAt ? `enviado em ${dateTime(c.pdf.updatedAt)}` : 'arquivo atual do site'].filter(Boolean).join(' · ')}</small>
            </div>
            <a className="adm-link-button" href={pdfUrl} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Abrir</a>
          </div>
          {changedPdf && <p className="adm-note"><TriangleAlert size={16} /> Arquivo novo escolhido. Ele só vai para o site depois de “Salvar e publicar”. Confira as páginas dos produtos e dos quadros logo abaixo.</p>}
          {readError && <p className="adm-note warn" role="alert"><TriangleAlert size={16} /> {readError}</p>}
          <DropZone accept="application/pdf,.pdf" onFile={sendPdf} disabled={t.busy} title="Trocar o PDF do catálogo" hint="Arraste o arquivo para cá ou escolha no computador. Até 40 MB." />
        </section>
        <section className="adm-card">
          <h3 className="adm-card-title">Capa mostrada no site</h3>
          <div className="adm-cover">
            <img src={t.view(c.cover)} alt="Capa atual do catálogo" />
            <div>
              <p className="adm-help">Use a imagem da primeira página do catálogo, em pé. Ela aparece inclinada ao lado do botão de baixar.</p>
              <FileButton accept="image/png,image/jpeg,image/webp" onFile={sendCover} disabled={t.busy} className="admin-primary"><ImagePlus size={18} /> Trocar a capa</FileButton>
            </div>
          </div>
          <label>Texto abaixo do botão “Baixar catálogo completo”
            <input value={c.caption} maxLength={120} placeholder="Ex.: PDF · 64 páginas · Edição 01/2027" onChange={(e) => set({ caption: e.target.value })} />
          </label>
          <label>Texto do visualizador de catálogo
            <input value={c.note} maxLength={200} placeholder="Ex.: Tabelas técnicas da edição 01/2027." onChange={(e) => set({ note: e.target.value })} />
          </label>
        </section>
      </div>
      <section className="adm-card">
        <h3 className="adm-card-title">Quadros “Consultar tabelas” do catálogo técnico</h3>
        <p className="adm-help">Cada quadro abre o catálogo direto na página informada. Ao trocar o PDF, o painel reposiciona os quadros sozinho; confira com o botão “Testar”.</p>
        <div className="adm-table">
          <div className="adm-table-head"><span>Título do quadro</span><span>Descrição curta</span><span>Página</span><span /></div>
          {c.chapters.map((ch, i) => (
            <div className="adm-table-row" key={i}>
              <input aria-label="Título do quadro" value={ch.name} maxLength={80} onChange={(e) => setChapter(i, { name: e.target.value })} />
              <input aria-label="Descrição curta" value={ch.text} maxLength={200} onChange={(e) => setChapter(i, { text: e.target.value })} />
              <input aria-label="Página do PDF" type="number" min={1} max={2000} value={ch.page} onChange={(e) => setChapter(i, { page: Number(e.target.value) || 1 })} />
              <span className="adm-row-actions">
                <button type="button" className="adm-link-button" onClick={() => setTesting(ch.page)} title="Abrir o catálogo nesta página">Testar</button>
                <Mover index={i} total={c.chapters.length} label={ch.name} onMove={(to) => set({ chapters: moveItem(c.chapters, i, to) })} />
                <button type="button" aria-label={`Remover ${ch.name}`} title="Remover" onClick={() => set({ chapters: c.chapters.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
              </span>
            </div>
          ))}
        </div>
        {c.chapters.length < 12 && <button type="button" className="adm-add" onClick={() => set({ chapters: [...c.chapters, { name: 'Nova seção', text: '', page: 1 }] })}><Plus size={18} /> Adicionar quadro</button>}
      </section>
      <CatalogPagesCard t={t} c={c} set={set} matches={matches} setMatches={setMatches} moved={moved} />
      {testing > 0 && <ChapterViewer url={pdfUrl} name={c.pdf.name} page={testing} onClose={() => setTesting(0)} />}
      <SaveBar dirty={dirty} busy={t.busy} onSave={save} onDiscard={() => { reset(); setMatches(null); setMoved([]); setReadError(''); }} what="catálogo" />
    </div>
  );
}

// =====================================================================
// MARCAS E CATÁLOGOS
// =====================================================================
export function BrandsEditor(t: SiteTools) {
  const [brands, setBrands, dirty, reset] = useDraft(t.site.brands, t.setDirty);
  const [sending, setSending] = useState('');
  const patch = (id: string, change: Partial<BrandEntry>) => setBrands((bs) => bs.map((b) => (b.id === id ? { ...b, ...change } : b)));
  const sendLogo = (b: BrandEntry, file: File) => t.run(async () => {
    setSending(`Preparando o logo de ${b.name || 'nova marca'}…`);
    try { const blob = await toWebp(file, 640, 260, 0.9); const up = await t.upload(blob, (b.name || 'logo') + '.webp'); patch(b.id, { logo: up.url }); }
    finally { setSending(''); }
  });
  const sendPdf = (b: BrandEntry, file: File) => t.run(async () => {
    const blob = asPdf(file); setSending(`Enviando o catálogo ${b.name || ''} (${formatBytes(file.size)})…`);
    try { const up = await t.upload(blob, file.name); patch(b.id, { pdf: { url: up.url, name: file.name, size: up.size, updatedAt: Date.now() } }); }
    finally { setSending(''); }
  });
  function add() {
    const id = 'marca-' + Date.now().toString(36);
    setBrands((bs) => [...bs, { id, name: '', logo: '', pdf: null, visible: true }]);
    requestAnimationFrame(() => document.getElementById('brand-name-' + id)?.focus());
  }
  const save = () => t.run(async () => {
    const empty = brands.findIndex((b) => !b.name.trim());
    if (empty >= 0) throw Error(`Informe o nome da marca ${empty + 1} antes de publicar.`);
    await t.save({ ...t.site, brands }, 'Marcas publicadas. O carrossel do site já mostra as marcas nesta ordem.');
  });
  const shown = brands.filter((b) => b.visible && b.logo);
  return (
    <div className="adm-panel">
      <Intro icon={<FileText size={26} />} title="Marcas e catálogos">
        As marcas aparecem no carrossel do fim da página. Ao clicar no logo, o visitante abre o catálogo em PDF da marca. Marca sem PDF aparece sem link. Você pode cadastrar marcas novas com logo e catálogo.
      </Intro>
      {sending && <div className="adm-progress"><LoaderCircle className="spin" size={18} /> {sending}</div>}
      <div className="adm-preview-brands" aria-label="Pré-visualização do carrossel">
        <span className="adm-preview-label">Como aparece no site</span>
        <div>
          {shown.map((b) => (
            <span key={b.id} className={b.pdf ? 'with-pdf' : ''}><img src={t.view(b.logo)} alt={b.name} />{b.pdf ? <small><FileText size={12} /> Ver catálogo</small> : <small className="muted">sem catálogo</small>}</span>
          ))}
          {!shown.length && <em>Nenhuma marca visível com logo: a seção de marcas não aparece no site.</em>}
        </div>
      </div>
      <div className="adm-brands">
        {brands.map((b, i) => (
          <article className={`adm-card adm-brand${b.visible ? '' : ' off'}`} key={b.id}>
            <div className="adm-brand-top">
              <div className="adm-brand-logo">{b.logo ? <img src={t.view(b.logo)} alt={`Logo ${b.name}`} /> : <span><ImagePlus size={22} /> Sem logo</span>}</div>
              <Mover index={i} total={brands.length} label={b.name || 'marca'} onMove={(to) => setBrands(moveItem(brands, i, to))} />
            </div>
            <label>Nome da marca<input id={'brand-name-' + b.id} value={b.name} maxLength={60} placeholder="Ex.: Kifix" onChange={(e) => patch(b.id, { name: e.target.value })} /></label>
            <FileButton accept="image/png,image/jpeg,image/webp" onFile={(f) => sendLogo(b, f)} disabled={t.busy} className="adm-wide"><ImagePlus size={17} /> {b.logo ? 'Trocar logo' : 'Enviar logo'}</FileButton>
            <div className={`adm-brand-pdf${b.pdf ? ' ok' : ''}`}>
              <FileText size={20} />
              {b.pdf ? <span><strong>{b.pdf.name || 'catálogo.pdf'}</strong><small>{[formatBytes(b.pdf.size), b.pdf.updatedAt ? dateTime(b.pdf.updatedAt) : ''].filter(Boolean).join(' · ')}</small></span> : <span><strong>Sem catálogo PDF</strong><small>O logo aparece no carrossel sem link.</small></span>}
            </div>
            <div className="adm-brand-actions">
              <FileButton accept="application/pdf,.pdf" onFile={(f) => sendPdf(b, f)} disabled={t.busy} className="admin-primary"><FileUp size={17} /> {b.pdf ? 'Trocar PDF' : 'Enviar catálogo PDF'}</FileButton>
              {b.pdf && <a className="adm-link-button" href={t.view(b.pdf.url)} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Abrir</a>}
              {b.pdf && <button type="button" onClick={() => { if (confirm(`Tirar o catálogo PDF de ${b.name}? O logo continua no carrossel, sem link.`)) patch(b.id, { pdf: null }); }}>Tirar PDF</button>}
            </div>
            <Toggle checked={b.visible} onChange={(v) => patch(b.id, { visible: v })} label={b.visible ? 'Mostrar no carrossel' : 'Escondida do carrossel'} hint={!b.logo ? 'Envie o logo para a marca aparecer' : undefined} />
            <button type="button" className="adm-danger adm-wide" onClick={() => { if (confirm(`Excluir a marca “${b.name || 'sem nome'}”?`)) setBrands(brands.filter((x) => x.id !== b.id)); }}><Trash2 size={16} /> Excluir marca</button>
          </article>
        ))}
        <button type="button" className="adm-card adm-brand-new" onClick={add}><Plus size={28} /><strong>Cadastrar nova marca</strong><span>Nome, logo e catálogo PDF</span></button>
      </div>
      <SaveBar dirty={dirty} busy={t.busy} onSave={save} onDiscard={reset} what="marcas" />
    </div>
  );
}

// =====================================================================
// CONTATO E HORÁRIOS
// =====================================================================
export function ContactEditor(t: SiteTools) {
  const [c, setC, dirty, reset] = useDraft(t.site.contact, t.setDirty);
  const set = (change: Partial<SiteSettings['contact']>) => setC((x) => ({ ...x, ...change }));
  const setHour = (i: number, change: Partial<HoursRow>) => set({ hours: c.hours.map((h, j) => (j === i ? { ...h, ...change } : h)) });
  const save = () => t.run(() => t.save({ ...t.site, contact: c }, 'Contato e horários publicados no site (topo, contatos, mapa e rodapé).'));
  const input = (label: string, key: keyof SiteSettings['contact'], props: Record<string, unknown> = {}) => (
    <label>{label}<input value={String(c[key] ?? '')} onChange={(e) => set({ [key]: (props.mask as ((s: string) => string) | undefined)?.(e.target.value) ?? e.target.value } as Partial<SiteSettings['contact']>)} {...Object.fromEntries(Object.entries(props).filter(([k]) => k !== 'mask'))} /></label>
  );
  return (
    <div className="adm-panel">
      <Intro icon={<Phone size={26} />} title="Contato e horários">
        Telefone, e-mails, WhatsApp, endereço e horário de funcionamento. O que você salvar aqui aparece no topo do site, na seção de contatos, no mapa e no rodapé.
      </Intro>
      <div className="adm-grid-2">
        <section className="adm-card">
          <h3 className="adm-card-title"><Phone size={18} /> Telefones e e-mails</h3>
          <div className="adm-fields-2">
            {input('Telefone', 'phone', { mask: maskPhone, inputMode: 'tel', placeholder: '(47) 3435-0101' })}
            {input('WhatsApp das cotações', 'whatsapp', { mask: maskPhone, inputMode: 'tel', placeholder: '(47) 99618-0088' })}
            {input('E-mail de vendas', 'salesEmail', { type: 'email', placeholder: 'vendas@...' })}
            {input('E-mail da loja virtual', 'virtualEmail', { type: 'email', placeholder: 'lojavirtual@...' })}
          </div>
          <div className="adm-inline-actions">
            {c.whatsapp && <a className="adm-link-button" href={`https://wa.me/${waNumber(c.whatsapp)}`} target="_blank" rel="noreferrer"><WhatsAppIcon width={16} height={16} /> Testar WhatsApp</a>}
            {c.phone && <a className="adm-link-button" href={telHref(c.phone)}><Phone size={16} /> Testar telefone</a>}
          </div>
        </section>
        <section className="adm-card">
          <h3 className="adm-card-title"><MapPin size={18} /> Endereço da loja</h3>
          {input('Rua e número', 'street', { placeholder: 'Rua Carlos Willy Boehm, 537' })}
          <div className="adm-fields-3">
            {input('Bairro', 'district')}
            {input('Cidade', 'city')}
            {input('UF', 'state', { maxLength: 2 })}
          </div>
          {input('CEP', 'zip', { inputMode: 'numeric', maxLength: 9 })}
          <a className="adm-link-button" href={`https://www.google.com/maps/search/?api=1&query=${addressQuery(c)}`} target="_blank" rel="noreferrer"><MapPin size={16} /> Conferir no mapa</a>
        </section>
      </div>
      <section className="adm-card">
        <h3 className="adm-card-title"><Clock size={18} /> Horário de funcionamento</h3>
        <p className="adm-help">Uma linha para cada grupo de dias. Exemplo: “Segunda a quinta” com “08h–12h · 13h–17h30”.</p>
        <div className="adm-hours">
          <div className="adm-hours-rows">
            {c.hours.map((h, i) => (
              <div className="adm-hours-row" key={i}>
                <input aria-label="Dias" placeholder="Dias (ex.: Sexta-feira)" value={h.days} maxLength={60} onChange={(e) => setHour(i, { days: e.target.value })} />
                <input aria-label="Horário" placeholder="Horário (ex.: 08h–12h · 13h–17h)" value={h.hours} maxLength={80} onChange={(e) => setHour(i, { hours: e.target.value })} />
                <button type="button" aria-label="Remover horário" title="Remover" onClick={() => set({ hours: c.hours.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
              </div>
            ))}
            <button type="button" className="adm-add" onClick={() => set({ hours: [...c.hours, { days: '', hours: '' }] })}><Plus size={18} /> Adicionar linha de horário</button>
          </div>
          <div className="adm-hours-preview" aria-label="Como aparece no site">
            <span className="adm-preview-label">Como aparece no site</span>
            <div className="opening-hours"><Clock size={19} /><div><strong>Horário de funcionamento</strong>{c.hours.filter((h) => h.days || h.hours).map((h, i) => <p key={i}>{h.days}<br />{h.hours}</p>)}</div></div>
          </div>
        </div>
      </section>
      <SaveBar dirty={dirty} busy={t.busy} onSave={save} onDiscard={reset} what="contato e horários" />
    </div>
  );
}

// =====================================================================
// TEXTOS DO SITE
// =====================================================================
export function TextsEditor(t: SiteTools) {
  const [x, setX, dirty, reset] = useDraft(t.site.texts, t.setDirty);
  const set = (change: Partial<SiteSettings['texts']>) => setX((v) => ({ ...v, ...change }));
  const setMilestone = (i: number, change: Partial<Milestone>) => set({ history: x.history.map((m, j) => (j === i ? { ...m, ...change } : m)) });
  const save = () => t.run(() => t.save({ ...t.site, texts: x }, 'Textos publicados no site.'));
  return (
    <div className="adm-panel">
      <Intro icon={<Type size={26} />} title="Textos do site">
        Frase principal da página inicial, texto de apoio, faixa escura do topo e a linha do tempo da história da Carol.
      </Intro>
      <div className="adm-grid-2">
        <section className="adm-card">
          <h3 className="adm-card-title">Página inicial</h3>
          <label>Faixa escura do topo<input value={x.topbar} maxLength={90} onChange={(e) => set({ topbar: e.target.value })} /></label>
          <label>Frase principal
            <textarea rows={4} maxLength={140} value={x.heroTitle} onChange={(e) => set({ heroTitle: e.target.value })} />
            <small className="adm-help">Cada linha do texto vira uma linha no site. A palavra entre asteriscos fica em laranja, por exemplo: *peças*</small>
          </label>
          <label>Texto de apoio<textarea rows={3} maxLength={260} value={x.heroText} onChange={(e) => set({ heroText: e.target.value })} /></label>
        </section>
        <section className="adm-card adm-hero-preview" aria-label="Pré-visualização da página inicial">
          <span className="adm-preview-label">Como aparece no site</span>
          <small className="adm-hero-topbar"><MapPin size={12} /> {x.topbar}</small>
          <h4>{titleLines(x.heroTitle).map((line, i) => <span key={i}>{line.map((part, j) => part.hl ? <em key={j}>{part.text}</em> : <span key={j}>{part.text}</span>)}</span>)}</h4>
          <p>{x.heroText}</p>
        </section>
      </div>
      <section className="adm-card">
        <h3 className="adm-card-title">Linha do tempo da história</h3>
        <p className="adm-help">Os marcos aparecem nesta ordem na seção “A Carol”.</p>
        <div className="adm-milestones">
          {x.history.map((m, i) => (
            <div className="adm-milestone" key={i}>
              <div className="adm-milestone-head">
                <label>Ano<input value={m.year} maxLength={12} onChange={(e) => setMilestone(i, { year: e.target.value })} /></label>
                <label className="adm-grow">Título<input value={m.title} maxLength={90} onChange={(e) => setMilestone(i, { title: e.target.value })} /></label>
                <span className="adm-row-actions">
                  <Mover index={i} total={x.history.length} label={m.year} onMove={(to) => set({ history: moveItem(x.history, i, to) })} />
                  <button type="button" aria-label={`Remover marco ${m.year}`} title="Remover" onClick={() => { if (confirm(`Remover o marco ${m.year}?`)) set({ history: x.history.filter((_, j) => j !== i) }); }}><Trash2 size={16} /></button>
                </span>
              </div>
              <label>Texto<textarea rows={4} maxLength={1400} value={m.text} onChange={(e) => setMilestone(i, { text: e.target.value })} /></label>
            </div>
          ))}
        </div>
        {x.history.length < 8 && <button type="button" className="adm-add" onClick={() => set({ history: [...x.history, { year: String(new Date().getFullYear()), title: '', text: '' }] })}><Plus size={18} /> Adicionar marco</button>}
      </section>
      <SaveBar dirty={dirty} busy={t.busy} onSave={save} onDiscard={reset} what="textos" />
    </div>
  );
}

// =====================================================================
// PAINEL INICIAL
// =====================================================================
export function Dashboard({ site, products, go, demo }: { site: SiteSettings; products: Product[]; go: (tab: string) => void; demo: boolean }) {
  const inLines = new Set(site.lines.flatMap((l) => l.productIds));
  const loose = products.filter((p) => !inLines.has(p.id)).length;
  const emptyLines = site.lines.filter((l) => l.visible && !l.productIds.some((id) => products.some((p) => p.id === id))).length;
  const withPdf = site.brands.filter((b) => b.pdf).length;
  const cards: { tab: string; icon: ReactNode; title: string; text: string; info: string; warn?: string }[] = [
    { tab: 'produtos', icon: <Layers size={24} />, title: 'Produtos', text: 'Incluir, editar, fotos, medidas e destaques da página inicial.', info: `${products.length} produtos no catálogo` },
    { tab: 'familias', icon: <Shapes size={24} />, title: 'Famílias', text: 'Classificar vários produtos de uma vez, na tela ou pela planilha Excel.', info: `${new Set(products.map((p) => p.categories[0]?.name).filter(Boolean)).size} famílias` },
    { tab: 'abertura', icon: <Sparkles size={24} />, title: 'Peças da abertura', text: 'As três peças que giram no topo da página inicial.', info: site.hero.pieces.map((p) => p.verb).join(' · '), warn: site.hero.pieces.some((p) => p.productId && !products.some((x) => x.id === p.productId)) ? 'Uma peça aponta para produto que saiu do catálogo' : undefined },
    { tab: 'linhas', icon: <Layers size={24} />, title: 'Linhas do menu', text: 'A faixa azul do topo e as peças de cada linha.', info: `${site.lines.filter((l) => l.visible).length} linhas no menu`, warn: loose ? `${loose} peças sem linha` : emptyLines ? `${emptyLines} linhas ainda sem peças` : undefined },
    { tab: 'catalogo', icon: <FileText size={24} />, title: 'Catálogo PDF', text: 'Trocar o arquivo, a capa e as páginas dos quadros.', info: `${site.catalog.pdf.name || 'catálogo'}${site.catalog.pdf.size ? ' · ' + formatBytes(site.catalog.pdf.size) : ''}` },
    { tab: 'marcas', icon: <FileText size={24} />, title: 'Marcas e catálogos', text: 'Logos do carrossel e o PDF de cada marca.', info: `${site.brands.length} marcas · ${withPdf} com catálogo PDF`, warn: site.brands.length - withPdf ? `${site.brands.length - withPdf} sem PDF` : undefined },
    { tab: 'contato', icon: <Phone size={24} />, title: 'Contato e horários', text: 'Telefone, e-mails, WhatsApp, endereço e horário.', info: site.contact.hours.map((h) => `${h.days}: ${h.hours}`).join(' · ') },
    { tab: 'textos', icon: <Type size={24} />, title: 'Textos do site', text: 'Frase do início, faixa do topo e linha do tempo.', info: plainTitle(site.texts.heroTitle) },
  ];
  return (
    <div className="adm-panel">
      <div className="adm-welcome">
        <h2>O que você quer atualizar hoje?</h2>
        <p>Escolha uma área. Cada tela mostra como vai ficar e só publica quando você clicar em “Salvar e publicar no site”.{demo ? ' Neste site de demonstração, as alterações ficam guardadas só neste navegador.' : ''}</p>
      </div>
      <div className="adm-dash">
        {cards.map((c) => (
          <button type="button" className="adm-dash-card" key={c.tab} onClick={() => go(c.tab)}>
            <span className="adm-dash-icon">{c.icon}</span>
            <strong>{c.title}</strong>
            <span>{c.text}</span>
            <small>{c.info}</small>
            {c.warn && <em><TriangleAlert size={14} /> {c.warn}</em>}
            <ChevronRight className="adm-dash-go" size={20} />
          </button>
        ))}
      </div>
      <div className="adm-tips">
        <h3><Eye size={18} /> Dicas rápidas</h3>
        <ul>
          <li>Depois de publicar, abra o site em outra aba (botão “Ver o site”, no topo) para conferir.</li>
          <li>Antes de cada publicação o sistema guarda uma cópia de segurança. Em Ferramentas você baixa as versões anteriores.</li>
          <li>Botão “Descartar” desfaz tudo o que ainda não foi publicado naquela tela.</li>
          <li><EyeOff size={14} /> “Oculta” esconde do site sem apagar; você pode mostrar de novo quando quiser.</li>
        </ul>
      </div>
    </div>
  );
}
