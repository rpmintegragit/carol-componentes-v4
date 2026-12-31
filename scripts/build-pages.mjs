import {spawnSync} from 'node:child_process';
import {copyFileSync,writeFileSync,mkdirSync} from 'node:fs';
// Saída: dist-pages (GitHub Pages) ou outra pasta via CAROL_PAGES_OUT (ex.: dist-producao, build do domínio próprio).
const OUT=process.env.CAROL_PAGES_OUT||'dist-pages';
// Decodificadores do pdf.js (visualizador do catálogo) na versão instalada.
const pdfjs=spawnSync(process.execPath,['scripts/sync-pdfjs-assets.mjs'],{stdio:'inherit'});
if(pdfjs.status!==0)process.exit(pdfjs.status||1);
const result=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--config','vite.pages.config.ts'],{stdio:'inherit'});
if(result.status!==0)process.exit(result.status||1);
copyFileSync(OUT+'/index.html',OUT+'/404.html');
writeFileSync(OUT+'/.nojekyll','');

mkdirSync(OUT+'/admin',{recursive:true});copyFileSync(OUT+'/index.html',OUT+'/admin/index.html');

// SEO: paginas estaticas por produto (HTTP 200), sitemap, robots e OG da home.
const seo=spawnSync(process.execPath,['scripts/generate-seo.mjs'],{stdio:'inherit'});
if(seo.status!==0)process.exit(seo.status||1);

// Trava de marca: nenhuma citação ao nome antigo no site publicado (textos, dados, links e nomes de arquivo).
const brand=spawnSync(process.execPath,['scripts/check-brand-dist.mjs',OUT],{stdio:'inherit'});
if(brand.status!==0)process.exit(brand.status||1);
