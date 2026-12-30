// Planilha de famílias (V4 4.3.0): modelo para baixar, leitura da planilha enviada e
// relatório de problemas. ExcelJS carrega só quando a gestora usa a função.
import type { Product } from './catalog';
import type { ProductLine } from './site-settings';
import { familyList, familyOf, familyKey, type CheckedRow, type SheetRow } from './families';

const NAVY = 'FF052B4D', ORANGE = 'FFF39A16', GRAY = 'FF6B8196', SOFT = 'FFF4F7FA', YELLOW = 'FFFFF7E6';
const MAX_ROWS = 5000;
const MAX_BYTES = 8_000_000;
export const SHEET = 'Classificação';
const LIST = 'Lista de famílias';

function download(buffer: ArrayBuffer | Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([buffer as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

type Sheet = import('exceljs').Worksheet;
function header(sheet: Sheet, titles: string[], widths: number[]) {
  const row = sheet.addRow(titles);
  row.height = 30;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.alignment = { vertical: 'middle', wrapText: true };
    cell.border = { bottom: { style: 'medium', color: { argb: ORANGE } } };
  });
  widths.forEach((w, i) => { sheet.getColumn(i + 1).width = w; });
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

/**
 * Baixa a planilha de classificação.
 * "exemplos": poucas linhas reais para seguir de modelo. "completa": todos os produtos com a família de hoje.
 */
export async function downloadFamilySheet(products: Product[], lines: ProductLine[], mode: 'exemplos' | 'completa') {
  const { Workbook } = await import('exceljs');
  const book = new Workbook();
  book.creator = 'Carol Componentes · área da equipe';
  book.created = new Date();
  const families = familyList(products);
  const famById = new Map(products.map((p) => [p.id, familyKey(familyOf(p))]));
  const linesOf = (name: string) => lines.filter((l) => l.productIds.some((id) => famById.get(id) === familyKey(name))).map((l) => l.name);

  const main = book.addWorksheet(SHEET, { properties: { tabColor: { argb: ORANGE } } });
  header(main, ['Código do produto', 'Família', 'Nome do produto (só para conferir)', 'Família de hoje (só para conferir)'], [26, 36, 58, 34]);
  main.getCell('A1').note = 'Use o código (SKU) do produto, igual aparece no site e na lista de produtos do admin. Também vale o código de uma medida do produto.';
  main.getCell('B1').note = 'Escolha na setinha ou digite o nome da família. Os nomes estão na aba Lista de famílias. Família nova só é criada se você confirmar no site.';
  let rows: Product[];
  if (mode === 'completa') rows = [...products].sort((a, b) => familyOf(a).localeCompare(familyOf(b), 'pt-BR') || a.name.localeCompare(b.name, 'pt-BR'));
  else {
    // um produto real de cada uma das 6 famílias maiores, para servir de exemplo
    const big = [...families].sort((a, b) => b.count - a.count).slice(0, 6).map((f) => f.name);
    rows = big.map((name) => products.find((p) => familyOf(p) === name)).filter((p): p is Product => !!p);
  }
  for (const p of rows) {
    const r = main.addRow([p.sku || String(p.id), familyOf(p), p.name, familyOf(p)]);
    r.getCell(3).font = { color: { argb: GRAY } };
    r.getCell(4).font = { color: { argb: GRAY } };
    if (mode === 'exemplos') r.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: YELLOW } }; });
  }
  const last = Math.max(MAX_ROWS + 1, rows.length + 1);
  const validations = (main as unknown as { dataValidations: { add: (range: string, v: object) => void } }).dataValidations;
  validations.add(`B2:B${last}`, {
    type: 'list',
    allowBlank: true,
    formulae: [`'${LIST}'!$A$2:$A$${families.length + 1}`],
    showErrorMessage: true,
    errorStyle: 'warning',
    errorTitle: 'Família nova?',
    error: 'Essa família não está na lista. Se continuar, ela será criada quando você confirmar a importação no site.',
    showInputMessage: true,
    promptTitle: 'Família',
    prompt: 'Escolha na lista ou digite o nome da família.',
  });
  main.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 4 } };

  const list = book.addWorksheet(LIST);
  header(list, ['Família', 'Produtos hoje', 'Aparece na linha do menu'], [40, 16, 60]);
  for (const f of families) {
    const r = list.addRow([f.name, f.count, linesOf(f.name).join(', ') || 'Nenhuma (aparece em Mais famílias)']);
    r.getCell(2).alignment = { horizontal: 'center' };
  }

  const help = book.addWorksheet('Como preencher');
  help.getColumn(1).width = 120;
  const t = help.addRow(['Como classificar os produtos por família']);
  t.font = { bold: true, size: 16, color: { argb: NAVY } };
  t.height = 28;
  [
    '1. Na aba Classificação, escreva em cada linha o código do produto (coluna A) e a família dele (coluna B).',
    '2. Na coluna B você pode escolher a família na setinha ou digitar. Os nomes certos estão na aba Lista de famílias.',
    '3. Maiúsculas, minúsculas e acentos não importam: "aneis de retencao" vale como "Anéis de retenção".',
    '4. Família que ainda não existe vira família nova, mas só depois que você confirmar no site.',
    '5. As colunas C e D são só para você conferir. O sistema lê apenas as colunas A e B.',
    mode === 'exemplos'
      ? '6. As linhas amarelas são exemplos reais do catálogo. Pode apagar e colar as suas; a ordem das linhas não importa.'
      : '6. Esta planilha já traz todos os produtos com a família de hoje. Mude só a coluna B dos que precisam trocar.',
    '7. Também vale o código de uma medida do produto: o sistema descobre de qual produto ela é.',
    '8. Salve como Excel (.xlsx) e envie em Famílias, Planilha Excel, Enviar planilha. Antes de aplicar, o site mostra tudo o que vai mudar e nada é alterado sem a sua confirmação.',
    `9. Limites: até ${MAX_ROWS.toLocaleString('pt-BR')} linhas e arquivo de até 8 MB.`,
  ].forEach((text) => { const r = help.addRow([text]); r.alignment = { wrapText: true, vertical: 'top' }; r.height = 34; });
  help.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } };

  const buffer = await book.xlsx.writeBuffer();
  const date = new Date().toISOString().slice(0, 10);
  download(buffer as ArrayBuffer, mode === 'completa' ? `familias-carol-todos-os-produtos-${date}.xlsx` : 'familias-carol-modelo.xlsx');
}

function cellText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(v).replace('.', ',');
  if (typeof v === 'boolean') return v ? 'SIM' : 'NÃO';
  if (v instanceof Date) return v.toLocaleDateString('pt-BR');
  if (typeof v === 'object') {
    const o = v as { richText?: { text: string }[]; text?: unknown; result?: unknown; error?: string };
    if (Array.isArray(o.richText)) return o.richText.map((r) => r.text).join('');
    if (o.text !== undefined) return cellText(o.text);
    if (o.result !== undefined) return cellText(o.result);
  }
  return '';
}

/** Lê a planilha enviada. Aceita o modelo baixado do site ou qualquer planilha com as colunas Código e Família. */
export async function readFamilySheet(file: File): Promise<{ rows: SheetRow[]; sheet: string }> {
  if (!/\.xlsx$/i.test(file.name)) throw Error('Envie a planilha salva como Excel (.xlsx). Arquivos .xls antigos ou .csv: abra no Excel e use Salvar como, Pasta de Trabalho do Excel.');
  if (file.size > MAX_BYTES) throw Error('A planilha passa de 8 MB. Deixe só as colunas de código e família e tente de novo.');
  const { Workbook } = await import('exceljs');
  const book = new Workbook();
  try { await book.xlsx.load(await file.arrayBuffer()); }
  catch { throw Error('Não foi possível abrir a planilha. Confira se o arquivo não está protegido por senha ou corrompido.'); }
  const sheets = [...book.worksheets].sort((a, b) => Number(familyKey(b.name) === familyKey(SHEET)) - Number(familyKey(a.name) === familyKey(SHEET)));
  for (const ws of sheets) {
    for (let h = 1; h <= Math.min(10, ws.rowCount); h++) {
      const titles: string[] = [];
      ws.getRow(h).eachCell({ includeEmpty: true }, (c, col) => { titles[col] = familyKey(cellText(c.value)); });
      const code = titles.findIndex((x) => x && /codigo|sku|referencia/.test(x) && !/conferir/.test(x));
      const fam = titles.findIndex((x) => x && /familia/.test(x) && !/conferir|hoje|atual/.test(x));
      if (code < 1 || fam < 1) continue;
      if (ws.rowCount - h > MAX_ROWS) throw Error(`A planilha tem mais de ${MAX_ROWS.toLocaleString('pt-BR')} linhas. Divida em duas partes.`);
      const rows: SheetRow[] = [];
      for (let n = h + 1; n <= ws.rowCount; n++) {
        const r = ws.getRow(n);
        const c = cellText(r.getCell(code).value).replace(/\s+/g, ' ').trim();
        const f = cellText(r.getCell(fam).value).replace(/\s+/g, ' ').trim();
        if (c || f) rows.push({ row: n, code: c, family: f });
      }
      if (!rows.length) throw Error('A planilha está sem linhas preenchidas depois do título. Preencha código e família.');
      return { rows, sheet: ws.name };
    }
  }
  throw Error('Não achei as colunas "Código do produto" e "Família". Use o modelo baixado nesta tela ou deixe esses dois títulos na primeira linha.');
}

/** Baixa só as linhas com problema, com o motivo ao lado, para corrigir e enviar de novo. */
export async function downloadProblems(rows: CheckedRow[]) {
  const { Workbook } = await import('exceljs');
  const book = new Workbook();
  const ws = book.addWorksheet(SHEET);
  header(ws, ['Código do produto', 'Família', 'Linha na planilha enviada', 'O que corrigir'], [26, 36, 22, 80]);
  for (const r of rows) {
    const row = ws.addRow([r.code, r.family, r.row, r.message]);
    row.getCell(4).font = { color: { argb: 'FF9A3412' } };
    row.getCell(4).alignment = { wrapText: true };
  }
  const buffer = await book.xlsx.writeBuffer();
  download(buffer as ArrayBuffer, 'familias-carol-corrigir.xlsx');
}
