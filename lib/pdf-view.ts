// Abre e desenha páginas de PDF com o pdf.js, dentro do próprio site.
//
// Por que não só o link "arquivo.pdf#page=18": o leitor de PDF do iPhone, do iPad e do
// Android ignora o #page e abre na primeira página (ou só baixa o arquivo). Aqui a página
// certa abre em qualquer aparelho, com os códigos do produto destacados.
//
// O pdf.js (cerca de 2 MB) só é baixado quando alguém abre o visualizador ou o admin lê um PDF.
// Usa a versão "legacy" do pdf.js, que funciona também em iPads e celulares mais antigos.
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { pdfText, type Anchor } from './pdf-pages';

type PdfLib = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
let lib: Promise<PdfLib> | null = null;

/** Carrega o pdf.js uma vez. */
export function loadPdfjs(): Promise<PdfLib> {
  lib ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
    .then(([m, worker]) => {
      m.GlobalWorkerOptions.workerSrc = worker.default;
      return m;
    })
    .catch((e) => {
      lib = null; // rede instável: a próxima tentativa baixa de novo
      throw e;
    });
  return lib;
}

// Decodificadores de imagem (JPEG 2000, JBIG2) e perfil de cor: public/pdfjs/ (scripts/sync-pdfjs-assets.mjs).
const ASSETS = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
// isImageDecoderSupported: false. O decodificador de imagens novo do navegador (WebCodecs) derrubou
// a aba no motor do Safari nos testes de 31/12/2026; o decodificador do próprio pdf.js é o caminho
// antigo e estável, e funciona igual em todos os aparelhos.
const COMMON = {
  isEvalSupported: false,
  isImageDecoderSupported: false,
  disableAutoFetch: true,
  enableXfa: false,
  wasmUrl: ASSETS + 'pdfjs/wasm/',
  iccUrl: ASSETS + 'pdfjs/iccs/',
} as const;
const opened = new Map<string, Promise<PDFDocumentProxy>>();

/**
 * Abre um PDF pelo endereço (do site, do servidor ou blob: do modo demonstração).
 * Guarda os dois últimos abertos para ir e voltar sem baixar de novo.
 */
export function openPdf(url: string, onProgress?: (ratio: number) => void): Promise<PDFDocumentProxy> {
  const key = url.split('#')[0];
  const cached = opened.get(key);
  if (cached) return cached;
  const task = (async () => {
    const pdfjs = await loadPdfjs();
    // blob: e data: não aceitam pedido por partes: lê o arquivo inteiro.
    const source = /^(blob|data):/i.test(key)
      ? { data: new Uint8Array(await (await fetch(key)).arrayBuffer()) }
      : { url: new URL(key, location.href).href };
    const loading = pdfjs.getDocument({ ...COMMON, ...source });
    if (onProgress) loading.onProgress = ({ loaded, total }: { loaded: number; total: number }) => total > 0 && onProgress(Math.min(1, loaded / total));
    return loading.promise;
  })();
  opened.set(key, task);
  task.catch(() => opened.delete(key));
  while (opened.size > 2) {
    const [oldest, doc] = opened.entries().next().value as [string, Promise<PDFDocumentProxy>];
    opened.delete(oldest);
    doc.then((d) => d.loadingTask.destroy()).catch(() => {});
  }
  return task;
}

/** Abre um PDF que ainda está no computador da gestora (antes de enviar). */
export async function openPdfFile(file: Blob): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfjs();
  return pdfjs.getDocument({ ...COMMON, data: new Uint8Array(await file.arrayBuffer()) }).promise;
}

/** Retângulo destacado sobre a página, em pixels CSS da página desenhada. */
export type Mark = { left: number; top: number; width: number; height: number; label: string };

// iPhone e iPad recusam canvas muito grandes: limita a área desenhada.
const MAX_PIXELS = 12_000_000;

/**
 * Desenha a página no canvas na largura pedida (pixels CSS) e devolve os destaques
 * dos textos que batem com as pistas do produto (códigos, norma, referência).
 */
export async function drawPage(
  doc: PDFDocumentProxy,
  number: number,
  canvas: HTMLCanvasElement,
  cssWidth: number,
  anchors: Anchor[] = [],
  signal?: AbortSignal,
): Promise<{ marks: Mark[]; cssHeight: number }> {
  const page: PDFPageProxy = await doc.getPage(number);
  if (signal?.aborted) throw new DOMException('cancelado', 'AbortError');
  const base = page.getViewport({ scale: 1 });
  const scale = cssWidth / base.width;
  const viewport = page.getViewport({ scale });
  let ratio = Math.min(2.5, window.devicePixelRatio || 1);
  while (viewport.width * viewport.height * ratio * ratio > MAX_PIXELS && ratio > 1) ratio -= 0.25;
  canvas.width = Math.floor(viewport.width * ratio);
  canvas.height = Math.floor(viewport.height * ratio);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;
  const context = canvas.getContext('2d');
  if (!context) throw Error('Este aparelho não conseguiu desenhar a página.');
  const render = page.render({ canvas, canvasContext: context, viewport, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined });
  const stop = () => render.cancel();
  signal?.addEventListener('abort', stop);
  try { await render.promise; } finally { signal?.removeEventListener('abort', stop); }
  if (signal?.aborted) throw new DOMException('cancelado', 'AbortError');
  const marks: Mark[] = [];
  const wanted = anchors.filter((a) => a.kind === 'codigo' || a.kind === 'norma');
  if (wanted.length) {
    const pdfjs = await loadPdfjs();
    const content = await page.getTextContent();
    for (const item of content.items as { str?: string; transform?: number[]; width?: number }[]) {
      const text = pdfText(item.str || '');
      if (!text || !item.transform) continue;
      const hit = wanted.find((a) => a.re.test(text));
      if (!hit) continue;
      const tx = pdfjs.Util.transform(viewport.transform, item.transform);
      const height = Math.hypot(tx[2], tx[3]) || 10;
      marks.push({ left: tx[4] - 2, top: tx[5] - height - 1, width: (item.width || 0) * scale + 4, height: height + 3, label: hit.key });
      if (marks.length >= 400) break;
    }
  }
  page.cleanup();
  return { marks, cssHeight: Math.floor(viewport.height) };
}
