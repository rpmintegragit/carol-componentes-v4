#!/usr/bin/env node
// Troca o nome antigo (Carolfix e variações) por Carol Componentes no catálogo
// do site (data/catalog.json): textos, endereços (slug), caminhos de imagem e links.
// Idempotente: pode rodar de novo depois de qualquer coleta ou carga de produtos.
//   node scripts/clean-old-brand.mjs          → aplica e mostra o que mudou
//   node scripts/clean-old-brand.mjs --check  → só confere (sai com erro se achar o nome antigo)
// Pastas de arquivos com o nome antigo em public/ precisam ser renomeadas com git mv
// (o script avisa quais são). Regras em lib/brand.ts.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { cleanDeep, hasOldBrand } from '../lib/brand.ts';

const FILE = 'data/catalog.json';
const check = process.argv.includes('--check');
const raw = readFileSync(FILE, 'utf8');
const data = JSON.parse(raw);
const before = new Map(data.products.map((p) => [p.id, p.slug]));
const products = data.products.map((p) => cleanDeep(p));
const categories = cleanDeep(data.categories);

const slugs = new Set();
for (const p of products) {
  if (slugs.has(p.slug)) throw Error(`Endereço repetido depois da troca: ${p.slug}. Ajuste o slug do produto ${p.id} à mão.`);
  slugs.add(p.slug);
}
const changedSlugs = products.filter((p) => before.get(p.id) !== p.slug).map((p) => `${before.get(p.id)} → ${p.slug}`);
const next = JSON.stringify({ ...data, products, categories }, null, 2);

const oldFolders = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (hasOldBrand(name)) oldFolders.push(full);
    if (statSync(full).isDirectory()) walk(full);
  }
};
walk('public');

if (check) {
  const problems = [];
  if (hasOldBrand(raw)) problems.push(`${FILE} ainda cita o nome antigo.`);
  for (const f of oldFolders) problems.push(`Arquivo ou pasta com o nome antigo: ${f}`);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('Marca conferida: nenhuma citação ao nome antigo no catálogo nem nos nomes de arquivo.');
  process.exit(0);
}

if (next !== raw) writeFileSync(FILE, next);
console.log(next === raw ? 'Catálogo já estava limpo.' : `Catálogo atualizado (${products.filter((p, i) => JSON.stringify(p) !== JSON.stringify(data.products[i])).length} produtos).`);
if (changedSlugs.length) console.log('Endereços trocados:\n  ' + changedSlugs.join('\n  '));
if (oldFolders.length) console.log('Renomeie com git mv:\n  ' + oldFolders.join('\n  '));
