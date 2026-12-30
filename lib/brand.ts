// Marca única do site: Carol Componentes.
// O nome antigo (Carolfix, Carol Fix, CAROLFIX, carol-fix...) não aparece em lugar
// nenhum do site: textos, endereços de imagem, links e dados que chegarem depois
// pelo admin, pela planilha, pela coleta de catálogo ou por outra integração.
// Este arquivo não importa nada: roda no navegador, no Worker e nos scripts de build.

export const BRAND = 'Carol Componentes';
export const BRAND_DOMAIN = 'carolcomponentes.com.br';
const LOCAL_CATALOG = '/downloads/catalogo-carol-componentes.pdf';

// "fix" seguido de letras de "fixação", "fixador", "fixar", "fixa"... não é o nome antigo.
const NOT_WORD = '(?!a[çc]|ad|ar|[aeo]\\b|am\\b|ou\\b)';
const OLD = new RegExp('carol[\\s._-]*fix' + NOT_WORD, 'i');
const OLD_ALL = new RegExp('carol[\\s._-]*fix' + NOT_WORD, 'gi');
const OLD_SITE = /https?:\/\/(?:www\.)?carol[\s._-]*fix\.com\.br[^\s"'<>)]*/gi;
const OLD_DOMAIN = /\bcarol[\s._-]*fix\.com\.br\b/gi;
const OLD_FOLDER = /\/carol[._-]?fix\//gi;

/** true quando o texto cita o nome antigo. */
export const hasOldBrand = (text: unknown) => typeof text === 'string' && OLD.test(text);

/** Troca o nome antigo por Carol Componentes, preservando o estilo (caixa alta continua em caixa alta). */
export function cleanBrand(text: string): string {
  if (!hasOldBrand(text) || text.startsWith('data:')) return text;
  // endereços e caminhos de arquivo: nome em minúsculas com hífen (carol-componentes)
  const url = !/\s/.test(text) && /^(\/|https?:|demo-file:|blob:)/.test(text);
  return text
    // links para o site antigo: o catálogo em PDF vira o catálogo da Carol na mesma página; o resto sai.
    .replace(OLD_SITE, (link) => {
      const page = /#page=(\d+)/i.exec(link);
      return /\.pdf/i.test(link) ? LOCAL_CATALOG + (page ? '#page=' + page[1] : '') : '';
    })
    .replace(OLD_DOMAIN, BRAND_DOMAIN)
    .replace(OLD_FOLDER, '/carol-componentes/')
    .replace(OLD_ALL, (m) => (url ? 'carol-componentes' : m === m.toUpperCase() ? BRAND.toUpperCase() : BRAND));
}

/** Endereço (slug) sem o prefixo antigo: "carolfix-aneis-din-471" vira "aneis-din-471". */
export function cleanSlug(slug: string): string {
  if (!hasOldBrand(slug)) return slug;
  return slug.replace(/^carol[-_]?fix-+/i, '').replace(/carol[-_]?fix/gi, 'carol-componentes').replace(/^-+|-+$/g, '') || 'produto';
}

/** Limpa qualquer estrutura de dados (produto, configuração, linha de planilha). */
export function cleanDeep<T>(value: T, key = ''): T {
  if (typeof value === 'string') return (key === 'slug' ? cleanSlug(value) : cleanBrand(value)) as T;
  if (Array.isArray(value)) return value.map((v) => cleanDeep(v, key)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = cleanDeep(v, k);
    return out as T;
  }
  return value;
}

/** Atalho rápido para listas grandes: só percorre se houver alguma citação. */
export function cleanList<T>(list: T[]): T[] {
  return hasOldBrand(JSON.stringify(list)) ? list.map((item) => cleanDeep(item)) : list;
}
