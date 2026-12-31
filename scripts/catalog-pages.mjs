// Confere o localizador de páginas do catálogo (lib/pdf-pages.ts) contra o PDF do site.
//
//   node scripts/catalog-pages.mjs            relatório: página dos dados x página achada no PDF
//   node scripts/catalog-pages.mjs --todos    também lista os outros produtos achados no PDF
//   node scripts/catalog-pages.mjs <arquivo.pdf>   testa outro PDF (ex.: uma edição nova)
//   node scripts/catalog-pages.mjs --gravar   grava data/catalog-pages.json (índice do PDF do site,
//                                             usado pelo site enquanto a gestora não troca o PDF)
//
// Sai com código 1 quando algum produto que cita o catálogo não for achado na página dos dados
// (só quando o PDF testado é o do site). Usado pela validação antes de publicar.
import { readFileSync, writeFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { buildIndex, CATALOG_PDF_PATH, citesCatalog, dataPage, locate, readPagesText } from '../lib/pdf-pages.ts';

const args = process.argv.slice(2);
const all = args.includes('--todos');
const save = args.includes('--gravar');
const file = args.find((a) => !a.startsWith('--')) || 'public/downloads/catalogo-carol-componentes.pdf';
const own = file.endsWith('public/downloads/catalogo-carol-componentes.pdf');
const products = JSON.parse(readFileSync('data/catalog.json', 'utf8')).products;

const doc = await getDocument({ data: new Uint8Array(readFileSync(file)), useSystemFonts: false, isEvalSupported: false }).promise;
const t0 = Date.now();
const pages = await readPagesText(doc);
console.log(`${file}: ${pages.length} páginas lidas em ${Date.now() - t0} ms; páginas sem texto: ${pages.filter((t) => t.length < 20).length}`);

const citing = products.filter((p) => citesCatalog(p));
const found = locate(pages, products);
let wrong = 0;
console.log(`\nProdutos que citam o catálogo: ${citing.length}`);
for (const p of citing) {
  const m = found.get(p.id);
  const before = dataPage(p);
  const ok = m && m.page === before;
  if (!ok) wrong++;
  console.log(`${ok ? 'ok  ' : 'DIF '} ${String(p.id).padEnd(7)} ${p.slug.padEnd(42)} dados p.${String(before).padEnd(3)} achada p.${m ? String(m.page).padEnd(3) : '-  '} ${m ? `${m.level} ${m.score}/${m.second}(p.${m.secondPage}) ${m.found.slice(0, 5).join(' | ')}` : 'não achado'}`);
}
if (all) {
  const others = products.filter((p) => !citesCatalog(p)).map((p) => [p, found.get(p.id)]).filter(([, m]) => m);
  console.log(`\nOutros produtos achados no PDF: ${others.length}`);
  for (const [p, m] of others) console.log(`     ${String(p.id).padEnd(7)} ${p.slug.slice(0, 46).padEnd(46)} p.${String(m.page).padEnd(3)} ${m.level} ${m.score}/${m.second}(p.${m.secondPage}) ${m.found.slice(0, 4).join(' | ')}`);
}
console.log(`\n${citing.length - wrong} de ${citing.length} na página esperada.`);
const index = buildIndex(CATALOG_PDF_PATH, pages.length, found, products);
console.log(`Outros produtos confirmados por 2 ou mais códigos (aparecem em "Nesta página"): ${Object.keys(index.also).length}`);
if (all) for (const [id, page] of Object.entries(index.also)) console.log(`     p.${String(page).padEnd(3)} ${products.find((p) => String(p.id) === id).slug}`);
if (own && wrong) process.exit(1);
if (save) {
  if (!own) { console.error('--gravar só vale para o PDF do site (public/downloads/catalogo-carol-componentes.pdf).'); process.exit(1); }
  // Data fixa (não a hora do build): o arquivo só muda quando o PDF ou os produtos mudam.
  const stats = (await import('node:fs')).statSync(file);
  writeFileSync('data/catalog-pages.json', JSON.stringify({ ...index, at: Math.round(stats.mtimeMs) }, null, 1) + '\n');
  console.log('Gravado data/catalog-pages.json');
}
