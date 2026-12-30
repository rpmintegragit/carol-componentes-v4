// Preparação das imagens das três peças da abertura (hero), feita no navegador.
// Mesmo padrão das peças originais (scripts/generate-hero-alpha.py): fundo branco
// removido a partir das bordas, peça recortada, centralizada num quadro quadrado e
// salva em WebP com transparência. Assim qualquer imagem nova entra na animação
// com o mesmo enquadramento, a mesma escala e a mesma área de clique.
// Travas: formato, tamanho do arquivo, resolução mínima da peça, fundo que não
// sai, imagem vazia e peça cortada na borda. Nada aqui usa IA: é só recorte.

export type HeroFit = { main: number; sat: number; hit: string };
export type HeroCheck = { level: 'ok' | 'warn' | 'block'; text: string };
export type BackgroundMode = 'auto' | 'on' | 'off';
export type PrepareOptions = { background: BackgroundMode; holes: boolean };
export type PreparedHero = {
  blob: Blob;
  preview: string;
  size: number;
  fit: HeroFit;
  px: number;
  checks: HeroCheck[];
  level: 'ok' | 'warn' | 'block';
  background: 'transparente' | 'removido' | 'mantido';
  ext: 'webp' | 'png';
};

export const HERO_RULES = {
  /** lado maior da peça (depois do recorte) abaixo disso: bloqueia */
  minPx: 600,
  /** a partir disso: ótima em qualquer tela */
  goodPx: 1000,
  /** tamanho máximo do arquivo enviado */
  maxBytes: 15_000_000,
  /** lado do quadro final */
  out: 1200,
  /** a peça ocupa 90% do lado maior do quadro */
  share: 0.9,
};
// Escala das peças originais: no centro a peça ocupa 55% do quadro da animação; em volta do anel, 19%.
const CENTER_SHARE = 0.55;
const RING_SHARE = 0.19;
const WORK_MAX = 2000;

const fmtMB = (n: number) => (n / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB';
const px = (n: number) => n.toLocaleString('pt-BR') + ' px';

type Decoded = { draw: CanvasImageSource; w: number; h: number; close: () => void };

function viaImg(src: string, revoke = false): Promise<Decoded> {
  return new Promise((ok, fail) => {
    const img = new Image();
    try {
      if (!/^(data:|blob:)/.test(src) && new URL(src, location.href).origin !== location.origin) img.crossOrigin = 'anonymous';
    } catch { /* endereço relativo */ }
    img.decoding = 'async';
    img.onload = () => ok({ draw: img, w: img.naturalWidth, h: img.naturalHeight, close: () => { if (revoke) URL.revokeObjectURL(src); } });
    img.onerror = () => { if (revoke) URL.revokeObjectURL(src); fail(Error('Não foi possível abrir esta imagem. Confira se o arquivo não está corrompido.')); };
    img.src = src;
  });
}

async function decode(source: Blob | string): Promise<Decoded> {
  if (typeof source === 'string') return viaImg(source);
  if (!/^image\/(png|jpeg|webp)$/.test(source.type)) throw Error('Use uma imagem JPG, PNG ou WebP.');
  if (source.size > HERO_RULES.maxBytes) throw Error(`A imagem tem ${fmtMB(source.size)} e o limite é 15 MB. Use uma imagem menor.`);
  if (typeof createImageBitmap === 'function') {
    try { const b = await createImageBitmap(source); return { draw: b, w: b.width, h: b.height, close: () => b.close() }; } catch { /* tenta pelo <img> */ }
  }
  return viaImg(URL.createObjectURL(source), true);
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

const diff = (p: Uint8ClampedArray, o: number, r: number, g: number, b: number) => Math.max(Math.abs(p[o] - r), Math.abs(p[o + 1] - g), Math.abs(p[o + 2] - b));

/** Fração de pixels transparentes na moldura da imagem. */
function borderTransparency(p: Uint8ClampedArray, w: number, h: number) {
  const band = Math.max(2, Math.round(Math.min(w, h) * 0.012));
  let total = 0, clear = 0;
  const step = Math.max(1, Math.round((w + h) / 1500));
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (x >= band && x < w - band && y >= band && y < h - band) { x = w - band - 1; continue; }
      total++;
      if (p[(y * w + x) * 4 + 3] < 16) clear++;
    }
  }
  return total ? clear / total : 0;
}

/**
 * Remove o fundo liso a partir das bordas (como um balde de tinta).
 * Brancos de dentro da peça ficam, a não ser que "holes" esteja ligado.
 */
function removeBackground(p: Uint8ClampedArray, w: number, h: number, holes: boolean) {
  // cor do fundo: mediana dos pixels da borda
  const rs: number[] = [], gs: number[] = [], bs: number[] = [];
  const sample = (x: number, y: number) => { const o = (y * w + x) * 4; rs.push(p[o]); gs.push(p[o + 1]); bs.push(p[o + 2]); };
  const step = Math.max(1, Math.round((w + h) / 2000));
  for (let x = 0; x < w; x += step) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y += step) { sample(0, y); sample(w - 1, y); }
  const med = (a: number[]) => a.sort((m, n) => m - n)[a.length >> 1];
  const r = med(rs), g = med(gs), b = med(bs);
  let uniform = 0;
  for (let i = 0; i < rs.length; i++) if (Math.max(Math.abs(rs[i] - r), Math.abs(gs[i] - g), Math.abs(bs[i] - b)) <= 28) uniform++;
  if (uniform / rs.length < 0.6) return false;

  const T = 14, T2 = 46;
  const n = w * h;
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;
  const near = (i: number) => p[i * 4 + 3] > 0 && diff(p, i * 4, r, g, b) <= T;
  const push = (i: number) => { if (!bg[i] && near(i)) { bg[i] = 1; queue[tail++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (head < tail) {
    const i = queue[head++], x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < n - w) push(i + w);
  }
  if (holes) {
    // regiões fechadas da cor do fundo (furo de anel, vão entre braços), acima de 0,15% da imagem
    const seen = new Uint8Array(n);
    const minArea = Math.max(24, Math.round(n * 0.0015));
    for (let s = 0; s < n; s++) {
      if (bg[s] || seen[s] || !near(s)) continue;
      head = 0; tail = 0; queue[tail++] = s; seen[s] = 1;
      while (head < tail) {
        const i = queue[head++], x = i % w;
        const visit = (j: number) => { if (!seen[j] && !bg[j] && near(j)) { seen[j] = 1; queue[tail++] = j; } };
        if (x > 0) visit(i - 1);
        if (x < w - 1) visit(i + 1);
        if (i >= w) visit(i - w);
        if (i < n - w) visit(i + w);
      }
      if (tail >= minArea) for (let k = 0; k < tail; k++) bg[queue[k]] = 1;
    }
  }
  // borda suave de 1 px: transparência parcial e cor sem o halo branco do fundo
  for (let i = 0; i < n; i++) {
    if (bg[i]) continue;
    const x = i % w;
    const touches = (x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || (i >= w && bg[i - w]) || (i < n - w && bg[i + w]);
    if (!touches) continue;
    const o = i * 4, d = diff(p, o, r, g, b);
    if (d >= T2) continue;
    const a = Math.max(0, (d - T) / (T2 - T));
    if (a < 0.06) { bg[i] = 2; continue; }
    p[o] = Math.min(255, Math.max(0, (p[o] - (1 - a) * r) / a));
    p[o + 1] = Math.min(255, Math.max(0, (p[o + 1] - (1 - a) * g) / a));
    p[o + 2] = Math.min(255, Math.max(0, (p[o + 2] - (1 - a) * b) / a));
    p[o + 3] = Math.round(p[o + 3] * a);
  }
  for (let i = 0; i < n; i++) if (bg[i]) p[i * 4 + 3] = 0;
  return true;
}

/** Caixa da peça, ignorando pontinhos soltos na borda (sujeira de foto ou de compressão). */
function contentBox(p: Uint8ClampedArray, w: number, h: number) {
  const rows = new Uint32Array(h), cols = new Uint32Array(w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (p[(y * w + x) * 4 + 3] > 24) { rows[y]++; cols[x]++; }
    }
  }
  const minRow = Math.max(2, Math.round(w * 0.0015)), minCol = Math.max(2, Math.round(h * 0.0015));
  let y0 = 0, y1 = h - 1, x0 = 0, x1 = w - 1;
  while (y0 < h && rows[y0] < minRow) y0++;
  while (y1 > y0 && rows[y1] < minRow) y1--;
  while (x0 < w && cols[x0] < minCol) x0++;
  while (x1 > x0 && cols[x1] < minCol) x1--;
  if (y0 >= h || x0 >= w || x1 - x0 < 4 || y1 - y0 < 4) return null;
  return { x0, y0, x1, y1 };
}

/**
 * Quantas partes soltas a imagem tem depois do recorte (máscara reduzida, 4 vizinhos).
 * Foto de peça dá 1 parte; ficha técnica, desenho com cotas, tabela ou texto dão dezenas.
 * Medido no catálogo em 30/12/2026: fotos 1 parte (100%); fichas da Merkbak 13 a 24 partes, a maior com 45% a 71%.
 */
function countParts(p: Uint8ClampedArray, w: number, h: number) {
  const k = Math.min(1, 360 / Math.max(w, h));
  const mw = Math.max(1, Math.round(w * k)), mh = Math.max(1, Math.round(h * k));
  const mask = new Uint8Array(mw * mh);
  for (let y = 0; y < h; y++) {
    const row = Math.min(mh - 1, Math.floor(y * k)) * mw;
    for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 40) mask[row + Math.min(mw - 1, Math.floor(x * k))] = 1;
  }
  const queue = new Int32Array(mw * mh);
  const sizes: number[] = [];
  for (let s = 0; s < mask.length; s++) {
    if (mask[s] !== 1) continue;
    let head = 0, tail = 0;
    queue[tail++] = s; mask[s] = 2;
    while (head < tail) {
      const i = queue[head++], x = i % mw;
      if (x > 0 && mask[i - 1] === 1) { mask[i - 1] = 2; queue[tail++] = i - 1; }
      if (x < mw - 1 && mask[i + 1] === 1) { mask[i + 1] = 2; queue[tail++] = i + 1; }
      if (i >= mw && mask[i - mw] === 1) { mask[i - mw] = 2; queue[tail++] = i - mw; }
      if (i < mask.length - mw && mask[i + mw] === 1) { mask[i + mw] = 2; queue[tail++] = i + mw; }
    }
    if (tail >= 4) sizes.push(tail);
  }
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  return { parts: sizes.length, largest: Math.max(0, ...sizes) / total };
}

/** Parte da peça (pixels opacos) que ficou quase branca: papel, tabela ou fundo que não saiu. */
function whiteShare(p: Uint8ClampedArray) {
  let opaque = 0, white = 0;
  for (let i = 0; i < p.length; i += 16) {
    if (p[i + 3] < 200) continue;
    opaque++;
    if (p[i] > 238 && p[i + 1] > 238 && p[i + 2] > 238) white++;
  }
  return opaque ? white / opaque : 0;
}

const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, q));
const pct = (n: number) => `${Math.max(0, Math.min(45, n * 100)).toFixed(1)}%`;
const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Prepara a imagem para a animação e devolve o arquivo pronto com o laudo de qualidade. */
export async function prepareHeroImage(source: Blob | string, opts: PrepareOptions): Promise<PreparedHero> {
  const img = await decode(source);
  const W0 = img.w, H0 = img.h;
  if (!W0 || !H0) { img.close(); throw Error('A imagem está vazia.'); }
  const k = Math.min(1, WORK_MAX / Math.max(W0, H0));
  const w = Math.max(1, Math.round(W0 * k)), h = Math.max(1, Math.round(H0 * k));
  const work = makeCanvas(w, h);
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img.draw, 0, 0, w, h);
  img.close();
  let data: ImageData;
  try { data = ctx.getImageData(0, 0, w, h); }
  catch { throw Error('Esta imagem está em outro endereço e não pode ser tratada aqui. Baixe a imagem para o computador e use “Enviar imagem”.'); }
  const p = data.data;
  const checks: HeroCheck[] = [];

  // Já recortada? Moldura transparente ou bastante área transparente (PNG recortado rente à peça).
  const ring = borderTransparency(p, w, h);
  let clear = 0, seen = 0;
  for (let i = 3, step = Math.max(4, Math.round((w * h) / 250000) * 4); i < p.length; i += step) { seen++; if (p[i] < 16) clear++; }
  let background: PreparedHero['background'] = ring >= 0.85 || clear / Math.max(1, seen) >= 0.03 ? 'transparente' : 'mantido';
  if (background === 'mantido' && opts.background !== 'off') {
    const removed = removeBackground(p, w, h, opts.holes);
    if (removed && borderTransparency(p, w, h) >= 0.9) background = 'removido';
  }
  if (background === 'transparente') checks.push({ level: 'ok', text: 'Fundo transparente: a peça entra direto no azul do site.' });
  else if (background === 'removido') checks.push({ level: 'ok', text: 'Fundo removido automaticamente. Confira as bordas da peça na prévia ao lado.' });
  else checks.push({ level: 'block', text: opts.background === 'off'
    ? 'A imagem tem fundo e ele apareceria como um quadro no topo azul. Escolha “Remover o fundo” ou use um PNG com fundo transparente.'
    : 'Não deu para separar a peça do fundo. Use uma foto com fundo branco liso ou um PNG com fundo transparente.' });

  const box = background === 'mantido' ? { x0: 0, y0: 0, x1: w - 1, y1: h - 1 } : contentBox(p, w, h);
  if (!box) throw Error('Depois de tirar o fundo não sobrou nenhuma peça na imagem. Confira o arquivo.');
  const bw = box.x1 - box.x0 + 1, bh = box.y1 - box.y0 + 1;
  const contentPx = Math.round(Math.max(bw, bh) / k);
  if (contentPx < HERO_RULES.minPx) checks.push({ level: 'block', text: `Resolução baixa: a peça tem ${px(contentPx)} no lado maior e o mínimo é ${px(HERO_RULES.minPx)}. Ela ficaria borrada no site. Use uma foto maior.` });
  else if (contentPx < HERO_RULES.goodPx) checks.push({ level: 'warn', text: `Resolução aceitável (${px(contentPx)}). Em telas grandes pode perder um pouco de nitidez; o ideal é ${px(HERO_RULES.goodPx)} ou mais.` });
  else checks.push({ level: 'ok', text: `Resolução ótima (${px(contentPx)} no lado maior da peça).` });
  if (background !== 'mantido') {
    const { parts, largest } = countParts(p, w, h);
    if (parts >= 8 && largest < 0.8) checks.push({ level: 'block', text: 'Parece uma ficha técnica (desenho, tabela ou texto) ou várias peças soltas. Para a animação, use a foto de uma peça só.' });
    else if (parts >= 3 && largest < 0.9) checks.push({ level: 'warn', text: 'A imagem tem partes separadas. Confira se é uma peça só, sem textos, cotas ou desenhos.' });
    if (whiteShare(p) > 0.5) checks.push({ level: 'warn', text: 'Boa parte da peça ficou branca depois do recorte. Se for papel, tabela ou um fundo que não saiu, use outra foto.' });
  }
  const ratio = Math.max(bw, bh) / Math.min(bw, bh);
  if (ratio > 3.2) checks.push({ level: 'warn', text: 'Peça muito comprida: na animação ela aparece mais fina que as outras. Prefira uma foto mais “quadrada”, de três quartos.' });
  if (background !== 'mantido' && (box.x0 <= 1 || box.y0 <= 1 || box.x1 >= w - 2 || box.y1 >= h - 2)) {
    checks.push({ level: 'warn', text: 'A peça encosta na borda da foto. Confira se ela não está cortada.' });
  }
  ctx.putImageData(data, 0, 0);

  // quadro final: peça centralizada ocupando 90% do lado maior
  const target = Math.min(Math.max(bw, bh), Math.round(HERO_RULES.out * HERO_RULES.share));
  const f = target / Math.max(bw, bh);
  const S = Math.max(512, Math.round(target / HERO_RULES.share));
  const out = makeCanvas(S, S);
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  const dw = bw * f, dh = bh * f;
  octx.drawImage(work, box.x0, box.y0, bw, bh, (S - dw) / 2, (S - dh) / 2, dw, dh);

  let blob = await toBlob(out, 'image/webp', 0.9);
  if (blob && blob.size > 5_500_000) blob = await toBlob(out, 'image/webp', 0.8);
  if (!blob) throw Error('Não foi possível preparar a imagem neste navegador. Tente outro arquivo.');
  if (blob.size > 6_000_000) checks.push({ level: 'block', text: `O arquivo pronto ficou com ${fmtMB(blob.size)}; o limite é 6 MB. Use uma imagem mais simples ou menor.` });
  const share = target / S;
  const cw = dw / S, ch = dh / S;
  const fit: HeroFit = {
    main: round3(CENTER_SHARE / share),
    sat: round3(RING_SHARE / share),
    hit: `${pct((1 - ch) / 2 - 0.01)} ${pct((1 - cw) / 2 - 0.01)}`,
  };
  const level = checks.some((c) => c.level === 'block') ? 'block' : checks.some((c) => c.level === 'warn') ? 'warn' : 'ok';
  return { blob, preview: URL.createObjectURL(blob), size: blob.size, fit, px: contentPx, checks, level, background, ext: blob.type === 'image/png' ? 'png' : 'webp' };
}

/**
 * Conferência rápida de uma foto já carregada na tela (seletor do catálogo):
 * true quando parece ficha técnica, desenho com cotas, tabela ou texto.
 */
export function looksLikeSheet(img: HTMLImageElement): boolean {
  const W = img.naturalWidth, H = img.naturalHeight;
  if (!W || !H) return false;
  const k = Math.min(1, 480 / Math.max(W, H));
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  const ctx = makeCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  let p: Uint8ClampedArray;
  try { p = ctx.getImageData(0, 0, w, h).data; } catch { return false; }
  let clear = 0, seen = 0;
  for (let i = 3; i < p.length; i += 16) { seen++; if (p[i] < 16) clear++; }
  const cut = borderTransparency(p, w, h) >= 0.85 || clear / Math.max(1, seen) >= 0.03;
  if (!cut && !removeBackground(p, w, h, false)) return false;
  const { parts, largest } = countParts(p, w, h);
  return parts >= 8 && largest < 0.8;
}
