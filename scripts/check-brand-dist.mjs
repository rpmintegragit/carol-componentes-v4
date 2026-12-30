#!/usr/bin/env node
// Trava de marca no build: o site publicado não pode citar o nome antigo
// (Carolfix e variações) em nenhum texto, dado, link ou nome de arquivo.
// Roda no fim do build:pages; se achar algo, o build falha e lista onde está.
// Para limpar o catálogo: node scripts/clean-old-brand.mjs (regras em lib/brand.ts).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const DIST = process.argv[2] || 'dist-pages';
// "fix" seguido de letras de "fixação", "fixador", "fixar"... não é o nome antigo.
const OLD = /carol[\s._-]*fix(?!a[çc]|ad|ar|[aeo]\b|am\b|ou\b)/i;
const TEXT = /\.(html?|js|mjs|css|json|xml|txt|svg|webmanifest|map)$/i;
const found = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(DIST, full);
    if (OLD.test(name)) found.push(`nome de arquivo: ${rel}`);
    if (statSync(full).isDirectory()) { walk(full); continue; }
    if (!TEXT.test(name)) continue;
    const text = readFileSync(full, 'utf8');
    const m = OLD.exec(text);
    if (m) found.push(`${rel}: …${text.slice(Math.max(0, m.index - 50), m.index + 40).replace(/\s+/g, ' ')}…`);
  }
};
walk(DIST);
if (found.length) {
  console.error(`Trava de marca: o nome antigo apareceu em ${found.length} lugar(es) do site:\n  ` + found.slice(0, 40).join('\n  '));
  console.error('Rode node scripts/clean-old-brand.mjs e renomeie as pastas indicadas com git mv.');
  process.exit(1);
}
console.log(`Trava de marca: ${DIST} sem nenhuma citação ao nome antigo.`);
