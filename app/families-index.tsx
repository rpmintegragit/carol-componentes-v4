'use client';
import type { Product } from '@/lib/catalog';
import { lineFamilies, type ProductLine } from '@/lib/site-settings';

/**
 * Índice completo no fim da página, organizado pelas mesmas linhas da faixa
 * do topo (editáveis no admin). Peças fora de qualquer linha aparecem em
 * "Mais famílias": nada some da navegação.
 */
export function FamiliesIndex({ lines, products, onFamily, onFreeFamily, onContact }: {
  lines: ProductLine[];
  products: Product[];
  onFamily: (lineId: string, name: string) => void;
  onFreeFamily: (name: string) => void;
  onContact: (source: string) => void;
}) {
  const visible = lines.filter((l) => l.visible);
  const inLines = new Set(visible.flatMap((l) => l.productIds));
  const loose = new Map<string, number>();
  for (const p of products) if (!inLines.has(p.id)) { const n = p.categories[0]?.name || 'Outros'; loose.set(n, (loose.get(n) || 0) + 1); }
  return (
    <section id="familias" className="families-index section" aria-labelledby="families-title">
      <div className="container">
        <div className="families-heading">
          <h2 id="families-title">Todas as linhas e famílias.</h2>
          <p>Escolha uma família para ver medidas, tabelas técnicas e fotos de cada componente.</p>
        </div>
        <div className="families-grid">
          {visible.map((l) => {
            const families = lineFamilies(l, products);
            return (
              <div className="families-group" key={l.id}>
                <h3>{l.name}</h3>
                {families.length ? (
                  <ul>
                    {families.map((f) => (
                      <li key={f.name}>
                        <button onClick={() => onFamily(l.id, f.name)}>
                          {f.name}
                          <span>{f.productIds.length}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <button className="families-consult" onClick={() => onContact(`Linha ${l.name}`)}>
                    Sob consulta com a equipe
                  </button>
                )}
              </div>
            );
          })}
          {loose.size > 0 && (
            <div className="families-group">
              <h3>Mais famílias</h3>
              <ul>
                {[...loose.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')).map(([name, count]) => (
                  <li key={name}>
                    <button onClick={() => onFreeFamily(name)}>
                      {name}
                      <span>{count}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
