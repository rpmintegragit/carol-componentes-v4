// QR Code em SVG (uqr, MIT, sem dependências): um único <path> nítido na impressão.
import { encode } from 'uqr';

export type QrShape = { size: number; d: string };

/** Desenho do QR (correção de erro M: aguenta etiqueta um pouco suja ou riscada). */
export function qrShape(text: string): QrShape {
  const qr = encode(text, { ecc: 'M', border: 0 });
  let d = '';
  qr.data.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      if (!row[x]) { x++; continue; }
      let w = 1;
      while (x + w < row.length && row[x + w]) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w;
    }
  });
  return { size: qr.size, d };
}

/** SVG completo, com margem branca de 4 módulos (exigida pelos leitores). */
export function qrSvg(text: string, color = '#000'): string {
  const { size, d } = qrShape(text);
  const q = 4, full = size + q * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-q} ${-q} ${full} ${full}" shape-rendering="crispEdges"><rect x="${-q}" y="${-q}" width="${full}" height="${full}" fill="#fff"/><path d="${d}" fill="${color}"/></svg>`;
}
