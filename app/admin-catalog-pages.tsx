'use client';
// Admin · Catálogo PDF · "Páginas dos produtos" (V4.4).
// Ao trocar o PDF, o navegador da gestora lê o arquivo novo (nada sai do computador
// antes do envio), acha a página de cada produto que cita o catálogo e propõe as
// páginas dos quadros "Consultar tabelas". Ela confere, ajusta à mão se quiser e
// publica com o PDF. O site passa a abrir cada produto na página nova.
import { lazy, Suspense, useMemo, useState } from 'react';
import { BookOpenCheck, CircleAlert, CircleCheck, FileSearch, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';
import { shortName, type Product } from '@/lib/catalog';
import type { SiteSettings, TechnicalChapter } from '@/lib/site-settings';
import {
  buildIndex, catalogPage, citesCatalog, indexFits, locate, locateChapters, readPagesText,
  type CatalogIndex, type CatalogPdfInfo, type PageMatch,
} from '@/lib/pdf-pages';
import { openPdf, openPdfFile } from '@/lib/pdf-view';
import type { SiteTools } from './admin-site';

const CatalogViewer = lazy(() => import('./catalog-viewer'));

type Catalog = SiteSettings['catalog'];

export type ReadResult = {
  index: CatalogIndex;
  chapters: TechnicalChapter[];
  moved: { name: string; from: number; to: number }[];
  matches: Record<string, PageMatch | null>;
  textless: boolean;
};

/**
 * Lê um PDF do catálogo e monta o índice de páginas.
 * `file`: o PDF novo ainda no computador; sem ele, lê o PDF do endereço (`viewUrl`).
 * `before`: o catálogo publicado (PDF anterior), para comparar páginas e reposicionar os quadros.
 */
export async function readCatalog(opts: {
  file?: Blob;
  viewUrl: string;
  url: string;
  draft: Catalog;
  before: Catalog;
  products: Product[];
  view: (url: string) => string;
  onProgress: (text: string) => void;
}): Promise<ReadResult> {
  const { file, viewUrl, url, draft, before, products, view, onProgress } = opts;
  onProgress('Abrindo o PDF…');
  const doc = file ? await openPdfFile(file) : await openPdf(viewUrl);
  const pages = await readPagesText(doc, (n, total) => onProgress(`Lendo o PDF: página ${n} de ${total}…`));
  const textless = pages.filter((t) => t.length > 40).length < Math.max(1, pages.length * 0.2);
  // PDF anterior: ajuda a achar produtos de código só numérico e reposiciona os quadros.
  let oldPages: string[] = [];
  const oldUrl = before.pdf.url;
  if (oldUrl && oldUrl !== url) {
    try {
      onProgress('Comparando com o PDF anterior…');
      const oldDoc = await openPdf(view(oldUrl));
      oldPages = await readPagesText(oldDoc, (n, total) => onProgress(`Comparando com o PDF anterior: página ${n} de ${total}…`));
    } catch { oldPages = []; }
  }
  const info: CatalogPdfInfo = { pdf: { url }, history: [...(oldUrl && oldUrl !== url ? [oldUrl] : []), ...(draft.history || [])] };
  const previous: Map<number, string> = new Map();
  if (oldPages.length) {
    for (const p of products) {
      const n = catalogPage(p, before);
      if (n && oldPages[n - 1]) previous.set(p.id, oldPages[n - 1]);
    }
  }
  onProgress('Procurando os produtos nas páginas…');
  const found = locate(pages, products, previous);
  const index = buildIndex(url, pages.length, found, products, info, draft.index);
  // Quadros "Consultar tabelas": mesma seção no PDF novo (pela semelhança com a página antiga).
  const moved: ReadResult['moved'] = [];
  let chapters = draft.chapters;
  if (oldPages.length) {
    const next = locateChapters(oldPages, pages, draft.chapters.map((c) => c.page));
    chapters = draft.chapters.map((c, i) => {
      const to = next[i];
      if (to && to !== c.page) { moved.push({ name: c.name, from: c.page, to }); return { ...c, page: to }; }
      return c;
    });
  }
  const matches: ReadResult['matches'] = {};
  for (const [id, m] of found) matches[String(id)] = m;
  return { index, chapters, moved, matches, textless };
}

type Row = { p: Product; before: number; now: number; status: 'igual' | 'mudou' | 'nao' | 'conferir' | 'mao' };

export function CatalogPagesCard({ t, c, set, matches, setMatches, moved }: {
  t: SiteTools;
  c: Catalog;
  set: (change: Partial<Catalog>) => void;
  matches: ReadResult['matches'] | null;
  setMatches: (m: ReadResult['matches'] | null) => void;
  moved: ReadResult['moved'];
}) {
  const [reading, setReading] = useState('');
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState<{ p: Product; page: number } | null>(null);
  const published = t.site.catalog;
  const fits = indexFits(c);
  const rows: Row[] = useMemo(() => t.products.filter((p) => citesCatalog(p, c) || citesCatalog(p, published)).map((p) => {
    const before = catalogPage(p, published);
    const now = catalogPage(p, c);
    const m = matches?.[String(p.id)];
    const manual = !!c.index?.fixed.includes(p.id);
    const status: Row['status'] = manual ? 'mao' : !now ? 'nao' : m?.level === 'confira' ? 'conferir' : now === before ? 'igual' : 'mudou';
    return { p, before, now, status };
  }).sort((a, b) => (a.now || 9999) - (b.now || 9999) || shortName(a.p).localeCompare(shortName(b.p), 'pt-BR')), [t.products, c, published, matches]);
  const count = (s: Row['status']) => rows.filter((r) => r.status === s).length;

  async function readAgain() {
    setError('');
    setReading('Abrindo o PDF…');
    try {
      const r = await readCatalog({ viewUrl: t.view(c.pdf.url), url: c.pdf.url, draft: c, before: published, products: t.products, view: t.view, onProgress: setReading });
      set({ index: r.index, chapters: r.chapters });
      setMatches(r.matches);
      if (r.textless) setError('Este PDF quase não tem texto (parece digitalizado). Confira as páginas uma a uma e ajuste à mão.');
    } catch {
      setError('Não foi possível ler o PDF agora. Confira a conexão e tente de novo.');
    } finally {
      setReading('');
    }
  }
  function setPage(p: Product, value: string) {
    const n = Math.round(Number(value));
    const total = c.index?.total || 2000;
    const page = Number.isFinite(n) && n >= 0 ? Math.min(total, n) : 0;
    const base: CatalogIndex = c.index && fits ? c.index : { url: c.pdf.url, at: 0, total, pages: {}, fixed: [], also: {} };
    set({ index: { ...base, pages: { ...base.pages, [String(p.id)]: page }, fixed: [...new Set([...base.fixed, p.id])] } });
  }
  const viewerCatalog: CatalogPdfInfo = { pdf: { url: c.pdf.url }, index: c.index, history: c.history };

  return (
    <section className="adm-card adm-pdfpages">
      <div className="adm-pdfpages-head">
        <div>
          <h3 className="adm-card-title"><BookOpenCheck size={20} /> Páginas dos produtos no catálogo</h3>
          <p className="adm-help">
            No site, a “Fonte documental” de cada produto abre o catálogo direto na página dele, com os códigos destacados.
            Ao trocar o PDF, o painel lê o arquivo novo e acha as páginas de novo. Confira aqui antes de publicar.
          </p>
        </div>
        <button type="button" className="adm-link-button" onClick={readAgain} disabled={!!reading || t.busy}>
          {reading ? <LoaderCircle className="spin" size={16} /> : <RefreshCw size={16} />} Ler o PDF de novo
        </button>
      </div>
      {reading && <div className="adm-progress"><LoaderCircle className="spin" size={18} /> {reading}</div>}
      {error && <p className="adm-note warn" role="alert"><TriangleAlert size={16} /> {error}</p>}
      {!fits && !reading && (
        <p className="adm-note"><FileSearch size={16} /> Este PDF ainda não foi lido pelo painel. As páginas abaixo vêm do cadastro dos produtos. Use “Ler o PDF de novo” para conferir.</p>
      )}
      {fits && c.index && (
        <p className="adm-pdfpages-meta">
          PDF lido com {c.index.total} páginas{c.index.at ? ` em ${new Date(c.index.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}.
          {Object.keys(c.index.also).length > 0 && ` Também foram achados ${Object.keys(c.index.also).length} outros produtos do site pelos códigos: eles aparecem em “Nesta página” quando o visitante folheia o catálogo.`}
        </p>
      )}
      {moved.length > 0 && (
        <p className="adm-note ok"><CircleCheck size={16} /> Quadros “Consultar tabelas” ajustados ao PDF novo: {moved.map((m) => `${m.name} (página ${m.from} → ${m.to})`).join('; ')}.</p>
      )}
      <div className="adm-pdfpages-sum" aria-label="Resumo">
        <span className="ok">{count('igual')} na mesma página</span>
        <span className="moved">{count('mudou')} mudaram de página</span>
        {count('conferir') > 0 && <span className="check">{count('conferir')} para conferir</span>}
        {count('nao') > 0 && <span className="miss">{count('nao')} sem página</span>}
        {count('mao') > 0 && <span className="hand">{count('mao')} ajustadas à mão</span>}
      </div>
      <div className="adm-table adm-pdfpages-table">
        <div className="adm-table-head"><span>Produto</span><span>Publicado</span><span>Página</span><span>Situação</span><span /></div>
        {rows.map((r) => (
          <div className="adm-table-row" key={r.p.id}>
            <span className="adm-pdfpages-name">{shortName(r.p)}</span>
            <span>{r.before ? `p. ${r.before}` : 'sem página'}</span>
            <input aria-label={`Página de ${shortName(r.p)} no catálogo`} type="number" min={0} max={c.index?.total || 2000} value={r.now || ''} placeholder="sem"
              onChange={(e) => setPage(r.p, e.target.value)} />
            <span className={`adm-pdfpages-status ${r.status}`}>
              {r.status === 'igual' && <><CircleCheck size={15} /> Mesma página</>}
              {r.status === 'mudou' && <><RefreshCw size={15} /> Mudou de página</>}
              {r.status === 'conferir' && <><CircleAlert size={15} /> Conferir</>}
              {r.status === 'nao' && <><TriangleAlert size={15} /> Não achado</>}
              {r.status === 'mao' && <><CircleCheck size={15} /> Ajustada à mão</>}
            </span>
            <span className="adm-row-actions">
              <button type="button" className="adm-link-button" disabled={!r.now} onClick={() => setViewing({ p: r.p, page: r.now })}>Ver</button>
            </span>
          </div>
        ))}
        {!rows.length && <p className="adm-help">Nenhum produto cita o catálogo técnico.</p>}
      </div>
      <p className="adm-help">Página vazia: o produto continua citando o catálogo, sem número de página, e o botão abre o catálogo na primeira página.</p>
      {viewing && (
        <Suspense fallback={<div className="adm-progress"><LoaderCircle className="spin" size={18} /> Abrindo o catálogo…</div>}>
          <CatalogViewer url={t.view(c.pdf.url)} fileName={c.pdf.name} page={viewing.page} product={viewing.p} products={t.products} catalog={viewerCatalog} onClose={() => setViewing(null)} />
        </Suspense>
      )}
    </section>
  );
}

/** Abre o visualizador numa página do PDF (botão "Testar" dos quadros). */
export function ChapterViewer({ url, name, page, onClose }: { url: string; name?: string; page: number; onClose: () => void }) {
  return (
    <Suspense fallback={<div className="adm-progress"><LoaderCircle className="spin" size={18} /> Abrindo o catálogo…</div>}>
      <CatalogViewer url={url} fileName={name} page={page} onClose={onClose} />
    </Suspense>
  );
}
