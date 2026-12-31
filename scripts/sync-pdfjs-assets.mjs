// Copia para public/pdfjs/ os decodificadores que o pdf.js baixa sob demanda
// (imagens JPEG 2000 e JBIG2 e perfil de cor dos PDFs), na mesma versão do pacote instalado.
// Roda antes de cada build (scripts/build-pages.mjs) e pode rodar à mão depois de atualizar o pdfjs-dist.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const from = 'node_modules/pdfjs-dist';
const to = 'public/pdfjs';
const files = {
  wasm: ['openjpeg.wasm', 'openjpeg_nowasm_fallback.js', 'qcms_bg.wasm', 'jbig2.wasm', 'jbig2_nowasm_fallback.js',
    'LICENSE_OPENJPEG', 'LICENSE_PDFJS_OPENJPEG', 'LICENSE_QCMS', 'LICENSE_PDFJS_QCMS', 'LICENSE_JBIG2', 'LICENSE_PDFJS_JBIG2'],
  iccs: ['CGATS001Compat-v2-micro.icc', 'LICENSE'],
};
const version = JSON.parse(readFileSync(path.join(from, 'package.json'), 'utf8')).version;
let copied = 0;
for (const [dir, names] of Object.entries(files)) {
  mkdirSync(path.join(to, dir), { recursive: true });
  for (const name of names) {
    const src = path.join(from, dir, name), dst = path.join(to, dir, name);
    if (!existsSync(src)) { console.error(`pdf.js: falta ${src}. Rode npm install.`); process.exit(1); }
    if (existsSync(dst) && readFileSync(dst).equals(readFileSync(src))) continue;
    copyFileSync(src, dst);
    copied++;
  }
}
const note = `pdf.js ${version}: decodificadores copiados de node_modules/pdfjs-dist por scripts/sync-pdfjs-assets.mjs.\n`;
if (!existsSync(path.join(to, 'VERSAO.txt')) || readFileSync(path.join(to, 'VERSAO.txt'), 'utf8') !== note) writeFileSync(path.join(to, 'VERSAO.txt'), note);
console.log(`pdf.js ${version}: ${copied ? copied + ' arquivo(s) atualizado(s)' : 'arquivos já em dia'} em ${to}/`);
