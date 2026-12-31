'use client';
// Visualizador do catálogo PDF dentro do site (V4.4).
// Abre direto na página pedida em qualquer aparelho (o leitor de PDF do iPhone, do iPad
// e do Android ignora o "#page=" dos links), destaca os códigos do produto na página e
// lista os produtos do site que estão nela. Carregado só quando alguém abre o catálogo.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { ChevronLeft, ChevronRight, Download, ExternalLink, FileText, Highlighter, LoaderCircle, Minus, Plus, ScanSearch, TriangleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { anchorsFor, productsOnPage, type CatalogPdfInfo } from '@/lib/pdf-pages';
import { drawPage, openPdf, type Mark } from '@/lib/pdf-view';
import { isDocScan, shortName, type Product } from '@/lib/catalog';
import { Pic } from './pic';

export type CatalogViewerProps = {
  /** PDF a mostrar (endereço do site, do servidor ou blob: do modo demonstração) */
  url: string;
  fileName?: string;
  /** página inicial */
  page: number;
  /** produto cujos códigos ficam destacados */
  product?: Product | null;
  /** produtos do site, para "Nesta página" */
  products?: Product[];
  /** dados do catálogo da Carol (sem eles, é o PDF de um fornecedor: sem "Nesta página") */
  catalog?: CatalogPdfInfo | null;
  title?: string;
  note?: string;
  onClose: () => void;
  onProduct?: (p: Product) => void;
};

const ZOOMS = [1, 1.25, 1.5, 2, 2.5, 3];

export default function CatalogViewer({ url, fileName, page: startPage, product, products = [], catalog, title, note, onClose, onProduct }: CatalogViewerProps) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState('');
  const [progress, setProgress] = useState(0);
  const [page, setPage] = useState(Math.max(1, startPage || 1));
  const [typed, setTyped] = useState(String(Math.max(1, startPage || 1)));
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [drawn, setDrawn] = useState(0);
  const [highlight, setHighlight] = useState(true);
  // O conteúdo da janela (Radix) monta um instante depois: referências em estado
  // fazem os efeitos rodarem quando o palco e o canvas existem de fato.
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const firstMarks = useRef(true);
  const total = doc?.numPages || 0;
  const anchors = useMemo(() => (product ? anchorsFor(product) : []), [product]);
  const onPage = useMemo(() => (catalog ? productsOnPage(page, products, catalog) : []), [catalog, page, products]);
  const clean = url.split('#')[0];

  useEffect(() => {
    let alive = true;
    openPdf(clean, (r) => alive && setProgress(r))
      .then((d) => {
        if (!alive) return;
        setDoc(d);
        setPage((n) => Math.min(Math.max(1, n), d.numPages));
      })
      .catch(() => alive && setFailed('Não foi possível abrir o catálogo aqui. Use os botões para abrir ou baixar o PDF.'));
    return () => { alive = false; };
  }, [clean]);

  // Largura disponível: a página ocupa a largura da janela (zoom 1 = ajustar à largura).
  useEffect(() => {
    const el = stage;
    if (!el) return;
    const measure = () => setWidth(Math.max(240, Math.min(el.clientWidth - 24, 1400)));
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure); };
  }, [stage]);

  useEffect(() => {
    if (!doc || !width || !canvasEl) return;
    const controller = new AbortController();
    const target = canvasEl;
    const wanted = highlight ? anchors : [];
    queue.current = queue.current
      .catch(() => {})
      .then(() => drawPage(doc, page, target, Math.round(width * zoom), wanted, controller.signal))
      .then(({ marks: found }) => {
        if (controller.signal.aborted) return;
        setMarks(found);
        setDrawn(page);
        // Primeira vez na página do produto: rola até o primeiro código destacado.
        if (firstMarks.current && found.length && stage) {
          firstMarks.current = false;
          const top = Math.min(...found.map((m) => m.top));
          stage.scrollTo({ top: Math.max(0, top - 80), behavior: 'instant' as ScrollBehavior });
        }
      })
      .catch((e) => {
        if (controller.signal.aborted || (e as Error)?.name === 'AbortError' || (e as Error)?.name === 'RenderingCancelledException') return;
        setFailed('Não foi possível desenhar esta página. Use os botões para abrir ou baixar o PDF.');
      });
    return () => controller.abort();
  }, [doc, page, width, zoom, anchors, highlight, canvasEl, stage]);

  function go(n: number) {
    if (!total) return;
    const next = Math.min(total, Math.max(1, Math.round(n)));
    setPage(next);
    setTyped(String(next));
    stage?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }
  function onKey(e: React.KeyboardEvent) {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(page + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(page - 1); }
  }
  // Deslizar o dedo para o lado troca de página (só com a página inteira na tela).
  const touch = useRef<{ x: number; y: number } | null>(null);
  const zoomIndex = ZOOMS.indexOf(zoom);
  const name = fileName || clean.split('/').pop() || 'catalogo.pdf';
  const highlighted = highlight && product && drawn === page ? marks.length : 0;

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent
        className="pdfv"
        onKeyDown={onKey}
        aria-describedby="pdfv-desc"
        // Foco na página (setas do teclado já funcionam) e não no campo do número: no celular o campo chamaria o teclado.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          ((e.target as HTMLElement | null)?.querySelector('.pdfv-stage') as HTMLElement | null)?.focus({ preventScroll: true });
        }}
      >
        <div className="pdfv-head">
          <DialogTitle>{title || 'Catálogo técnico Carol Componentes'}</DialogTitle>
          <DialogDescription id="pdfv-desc">
            {total ? `Página ${page} de ${total}` : 'Abrindo o catálogo'}
            {product ? ` · ${shortName(product)}` : note ? ` · ${note}` : ''}
          </DialogDescription>
        </div>
        <div className="pdfv-bar" role="toolbar" aria-label="Navegar no catálogo">
          <div className="pdfv-pages">
            <button type="button" onClick={() => go(page - 1)} disabled={!total || page <= 1} aria-label="Página anterior"><ChevronLeft size={18} /></button>
            <label>
              <span className="sr-only">Ir para a página</span>
              <input inputMode="numeric" value={typed} aria-label="Número da página"
                onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 4))}
                onKeyDown={(e) => { if (e.key === 'Enter') go(Number(typed) || page); }}
                onBlur={() => (Number(typed) ? go(Number(typed)) : setTyped(String(page)))} />
              <small>de {total || '…'}</small>
            </label>
            <button type="button" onClick={() => go(page + 1)} disabled={!total || page >= total} aria-label="Próxima página"><ChevronRight size={18} /></button>
          </div>
          <div className="pdfv-zoom">
            <button type="button" onClick={() => setZoom(ZOOMS[Math.max(0, zoomIndex - 1)])} disabled={zoomIndex <= 0} aria-label="Diminuir"><Minus size={17} /></button>
            <button type="button" className="pdfv-fit" onClick={() => setZoom(1)} aria-pressed={zoom === 1}>{zoom === 1 ? 'Página inteira' : `${Math.round(zoom * 100)}%`}</button>
            <button type="button" onClick={() => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, zoomIndex + 1)])} disabled={zoomIndex >= ZOOMS.length - 1} aria-label="Ampliar"><Plus size={17} /></button>
          </div>
          {product && anchors.some((a) => a.kind === 'codigo' || a.kind === 'norma') && (
            <button type="button" className={`pdfv-mark${highlight ? ' on' : ''}`} aria-pressed={highlight} onClick={() => setHighlight((v) => !v)}>
              <Highlighter size={17} /> {highlight ? 'Destaque ligado' : 'Destacar códigos'}
            </button>
          )}
          <div className="pdfv-files">
            <a href={`${clean}#page=${page}`} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Abrir PDF</a>
            <a href={clean} download={name}><Download size={16} /> Baixar</a>
          </div>
        </div>
        <div
          className={`pdfv-stage${zoom > 1 ? ' zoomed' : ''}`}
          ref={setStage}
          tabIndex={0}
          aria-label="Página do catálogo"
          onTouchStart={(e) => { if (zoom === 1 && e.touches.length === 1) touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => {
            const start = touch.current; touch.current = null;
            if (!start || zoom !== 1) return;
            const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) go(page + (dx < 0 ? 1 : -1));
          }}
        >
          {!failed && (!doc || drawn !== page) && (
            <div className="pdfv-wait" role="status">
              <LoaderCircle className="spin" size={26} />
              <span>{doc ? `Abrindo a página ${page}…` : `Abrindo o catálogo${progress ? ` · ${Math.round(progress * 100)}%` : '…'}`}</span>
            </div>
          )}
          {failed ? (
            <div className="pdfv-fail" role="alert">
              <TriangleAlert size={28} />
              <p>{failed}</p>
              <div>
                <a className="button primary" href={`${clean}#page=${page}`} target="_blank" rel="noreferrer"><ExternalLink size={17} /> Abrir o PDF</a>
                <a className="button outline" href={clean} download={name}><Download size={17} /> Baixar o PDF</a>
              </div>
            </div>
          ) : (
            <div className="pdfv-sheet" style={{ visibility: drawn === page ? 'visible' : 'hidden' }}>
              <canvas ref={setCanvasEl} role="img" aria-label={`Página ${page} do catálogo`} />
              {highlight && drawn === page && marks.map((m, i) => (
                <span key={i} className="pdfv-hl" aria-hidden="true" style={{ left: m.left, top: m.top, width: m.width, height: m.height }} />
              ))}
            </div>
          )}
        </div>
        {(highlighted > 0 || onPage.length > 0 || (product && highlight && drawn === page && !marks.length && anchors.length > 0)) && (
          <div className="pdfv-foot">
            {product && highlight && drawn === page && (
              <p className="pdfv-legend">
                <ScanSearch size={16} />
                <span>
                  {marks.length
                    ? <>Em amarelo: {marks.length === 1 ? '1 código' : `${marks.length} códigos`} de <strong>{shortName(product)}</strong> nesta página.</>
                    : <>Os códigos de <strong>{shortName(product)}</strong> não aparecem nesta página.</>}
                </span>
              </p>
            )}
            {onPage.length > 0 && (
              <nav className="pdfv-onpage" aria-label="Produtos desta página no site">
                <span>Nesta página, no site:</span>
                {onPage.slice(0, 12).map((p) => (
                  <button type="button" key={p.id} onClick={() => onProduct?.(p)} disabled={!onProduct || p.id === product?.id} title={shortName(p)}>
                    {isDocScan(p.image) ? <FileText size={18} aria-hidden="true" /> : <Pic src={p.image} alt="" loading="lazy" />}
                    <span>{shortName(p)}</span>
                  </button>
                ))}
              </nav>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
