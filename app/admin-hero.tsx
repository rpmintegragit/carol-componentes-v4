'use client';
// Aba "Peças da abertura" do /admin (V4 4.3.0): troca das três peças que giram em
// volta do anel no topo da página inicial. Cada peça pode vir de uma imagem enviada
// ou de uma foto já cadastrada em qualquer produto. A imagem passa pelo mesmo
// tratamento das peças originais (lib/hero-image.ts) e só entra com qualidade
// suficiente; a animação usa o resultado sem nenhum ajuste manual.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban, Check, CircleAlert, CircleCheck, ImagePlus, Lightbulb, LoaderCircle, PackageSearch, RotateCcw, Search, Sparkles, Upload, X,
} from 'lucide-react';
import { shortName, cardImage, normalize, isDocScan, type Product } from '@/lib/catalog';
import { defaultHeroPieces, HERO_SCALE, type HeroPiece } from '@/lib/site-settings';
import { prepareHeroImage, looksLikeSheet, HERO_RULES, type PreparedHero, type PrepareOptions } from '@/lib/hero-image';
import { friendlyError } from '@/lib/friendly-error';
import { HeroOrbit } from './hero';
import { useDraft, SaveBar, Intro, FileButton, Mover, moveItem, type SiteTools } from './admin-site';

const SLOT = ['começa no centro', 'começa no alto do anel', 'começa embaixo do anel'];
const IMAGE_TYPES = 'image/png,image/jpeg,image/webp';
const photosOf = (p: Product) => Array.from(new Set([p.image, ...(p.images || [])])).filter((u) => u && !u.endsWith('photo-pending.svg'));
const fmtPx = (n: number) => n.toLocaleString('pt-BR') + ' px';
/** Legenda sugerida ao escolher um produto: a parte descritiva do nome, curta. */
const captionFor = (p: Product) => {
  const name = shortName(p);
  const tail = name.split(/\s+[–—-]\s+/).slice(1).join(' ').trim() || name;
  return tail.length <= 64 ? tail : tail.slice(0, 64).replace(/\s+\S*$/, '');
};

type Job = {
  slot: number;
  source: Blob | string;
  original: string;
  origin: 'envio' | 'catalogo';
  product?: Product;
  note: string;
};

function quality(p: HeroPiece) {
  if (p.origin === 'padrao') return { level: 'ok', text: 'Imagem original do site' };
  if (p.px >= HERO_RULES.goodPx) return { level: 'ok', text: `Qualidade ótima · ${fmtPx(p.px)}` };
  if (p.px >= HERO_RULES.minPx) return { level: 'warn', text: `Qualidade boa · ${fmtPx(p.px)}` };
  return { level: 'ok', text: 'Imagem conferida' };
}

export function HeroEditor(t: SiteTools) {
  const [pieces, setPieces, dirty, reset] = useDraft(t.site.hero.pieces, t.setDirty);
  const [job, setJob] = useState<Job | null>(null);
  const [picker, setPicker] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const defaults = useMemo(() => defaultHeroPieces(t.products), [t.products]);
  const patch = (i: number, change: Partial<HeroPiece>) => setPieces((ps) => ps.map((p, j) => (j === i ? { ...p, ...change } : p)));
  const preview = pieces.map((p) => ({ ...p, image: t.view(p.image) }));
  const families = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of t.products) { const f = p.categories[0]?.name || 'Outros'; map.set(f, [...(map.get(f) || []), p]); }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')).map(([f, list]) => [f, list.sort((a, b) => shortName(a).localeCompare(shortName(b), 'pt-BR'))] as const);
  }, [t.products]);

  const closeJob = () => setJob((j) => { if (j && typeof j.source !== 'string') URL.revokeObjectURL(j.original); return null; });
  const startFile = (slot: number, file: File) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { alert('Use uma imagem JPG, PNG ou WebP.'); return; }
    setJob({ slot, source: file, original: URL.createObjectURL(file), origin: 'envio', note: `Imagem enviada: ${file.name}` });
  };
  const startProduct = (slot: number, p: Product, src: string, n: number) => {
    setPicker(null);
    setJob({ slot, source: src, original: src, origin: 'catalogo', product: p, note: `Foto ${n} do produto ${shortName(p)}` });
  };
  async function use(prepared: PreparedHero) {
    if (!job) return;
    const slot = job.slot;
    const up = await t.upload(prepared.blob, `peca-abertura-${slot + 1}.${prepared.ext}`);
    setPieces((ps) => ps.map((p, j) => (j !== slot ? p : {
      ...p,
      image: up.url,
      main: prepared.fit.main,
      sat: prepared.fit.sat,
      hit: prepared.fit.hit,
      origin: job.origin,
      note: job.note,
      px: prepared.px,
      ...(job.product && job.product.id !== p.productId ? { productId: job.product.id, line: captionFor(job.product) } : {}),
    })));
    closeJob();
  }
  const save = () => t.run(async () => {
    const empty = pieces.findIndex((p) => !p.verb.trim());
    if (empty >= 0) throw Error(`Escreva a palavra em destaque da peça ${empty + 1}.`);
    await t.save({ ...t.site, hero: { pieces } }, 'Peças da abertura publicadas. Abra o site para ver a animação com as imagens novas.');
  });

  return (
    <div className="adm-panel">
      <Intro icon={<Sparkles size={26} />} title="Peças da abertura">
        São as três peças que giram em volta do anel no topo da página inicial. Troque cada uma enviando uma imagem do computador ou escolhendo a foto de qualquer produto do catálogo. O sistema recorta a peça, tira o fundo branco e ajusta o tamanho sozinho, para a animação continuar igual.
      </Intro>

      <div className="adm-hero-top">
        <section className="adm-card adm-hero-preview-card" aria-label="Pré-visualização da animação">
          <span className="adm-preview-label">Como aparece no site · animação real</span>
          <div className="hx adm-hero-live">
            <HeroOrbit pieces={preview} products={t.products} still={false} onProduct={() => {}} onBrowse={() => {}} />
          </div>
          <p className="adm-help">A peça 1 começa no centro. A cada 6,5 segundos o conjunto gira e a próxima vem para o meio. Passe o mouse sobre a animação para pausar.</p>
        </section>
        <details className="adm-card adm-hero-tips" open>
          <summary><Lightbulb size={18} /> Como ter o melhor resultado</summary>
          <ul>
            <li><strong>Uma peça por imagem</strong>, inteira, sem cortes nas bordas, sem texto, marca d&apos;água ou tabela.</li>
            <li><strong>Fundo transparente (PNG ou WebP)</strong> é o ideal. Foto com <strong>fundo branco liso</strong> também serve: o fundo sai sozinho.</li>
            <li><strong>Tamanho:</strong> a partir de 1.200 × 1.200 px fica ótimo. A peça precisa ter pelo menos {fmtPx(HERO_RULES.minPx)} no lado maior; abaixo disso o sistema não aceita, para não ficar borrada.</li>
            <li><strong>Ângulo:</strong> peça em três quartos (levemente de lado) mostra melhor o volume do que de frente.</li>
            <li><strong>Arquivo:</strong> JPG, PNG ou WebP de até 15 MB. O sistema otimiza e deixa leve para o site.</li>
            <li>Peças com furo (anéis, arruelas): prefira PNG transparente ou marque a opção de limpar o fundo dos furos na conferência.</li>
          </ul>
        </details>
      </div>

      <div className="adm-hero-grid">
        {pieces.map((p, i) => {
          const q = quality(p);
          const product = p.productId ? t.products.find((x) => x.id === p.productId) : undefined;
          return (
            <article className="adm-card adm-hero-slot" key={i} aria-label={`Peça ${i + 1}`}>
              <header className="adm-hero-slot-head">
                <span className="adm-line-num">{i + 1}</span>
                <span><strong>Peça {i + 1}</strong><small>{SLOT[i]}</small></span>
                <Mover index={i} total={3} label={`peça ${i + 1}`} onMove={(to) => setPieces(moveItem(pieces, i, to))} />
              </header>
              <div
                className={`adm-hero-thumb${over === i ? ' over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setOver(i); }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => { e.preventDefault(); setOver(null); const f = e.dataTransfer.files?.[0]; if (f) startFile(i, f); }}
              >
                <img src={t.view(p.image)} alt={`Peça ${i + 1}: ${p.verb}`} onError={(e) => { e.currentTarget.src = defaults[i].image; }} />
                <span className={`adm-quality ${q.level}`}>{q.level === 'ok' ? <CircleCheck size={14} /> : <CircleAlert size={14} />} {q.text}</span>
                <span className="adm-hero-drop-hint"><ImagePlus size={18} /> Solte a imagem aqui</span>
              </div>
              <p className="adm-hero-origin">{p.origin === 'padrao' ? 'Foto original entregue com o site.' : p.note || 'Imagem enviada.'}</p>
              <div className="adm-hero-actions">
                <FileButton accept={IMAGE_TYPES} onFile={(f) => startFile(i, f)} disabled={t.busy} className="admin-primary"><Upload size={17} /> Enviar imagem</FileButton>
                <button type="button" disabled={t.busy} onClick={() => setPicker(i)}><PackageSearch size={17} /> Escolher do catálogo</button>
                {p.origin !== 'padrao' && <button type="button" className="adm-hero-restore" onClick={() => { if (confirm(`Voltar a peça ${i + 1} para a imagem original do site?`)) patch(i, { ...defaults[i] }); }}><RotateCcw size={16} /> Voltar à original</button>}
              </div>
              <label>Palavra em destaque
                <input value={p.verb} maxLength={24} placeholder="Ex.: Flexionar" onChange={(e) => patch(i, { verb: e.target.value })} />
              </label>
              <label>Frase da legenda
                <input value={p.line} maxLength={90} placeholder="Ex.: Molas e suportes para absorção de vibrações" onChange={(e) => patch(i, { line: e.target.value })} />
                <small className="adm-help">Aparece embaixo da palavra quando a peça está no centro.</small>
              </label>
              <label>Ao clicar na peça, abrir
                <select value={p.productId ?? ''} onChange={(e) => patch(i, { productId: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">O catálogo completo</option>
                  {families.map(([family, list]) => (
                    <optgroup label={family} key={family}>
                      {list.map((x) => <option value={x.id} key={x.id}>{shortName(x)}{x.sku ? ` · ${x.sku}` : ''}</option>)}
                    </optgroup>
                  ))}
                </select>
                {p.productId && !product && <small className="adm-help warn">O produto ligado a esta peça não existe mais no catálogo: o clique abre o catálogo completo.</small>}
              </label>
              <label className="adm-hero-scale">
                <span>Tamanho na animação <output>{Math.round(p.scale * 100)}%</output></span>
                <input type="range" min={HERO_SCALE.min * 100} max={HERO_SCALE.max * 100} step={5} value={Math.round(p.scale * 100)} onChange={(e) => patch(i, { scale: Number(e.target.value) / 100 })} />
                <small className="adm-help">100% é o tamanho automático. Ajuste só se a peça parecer maior ou menor que as outras na prévia.</small>
              </label>
            </article>
          );
        })}
      </div>

      <SaveBar dirty={dirty} busy={t.busy} onSave={save} onDiscard={reset} what="peças da abertura" />
      {picker !== null && <CatalogPicker products={t.products} slot={picker} onClose={() => setPicker(null)} onPick={(p, src, n) => startProduct(picker, p, src, n)} />}
      {job && <PrepareDialog job={job} onClose={closeJob} onUse={use} />}
    </div>
  );
}

// ---------------------------------------------------------------------
// Conferência da imagem: mostra o resultado no azul do site e o laudo.
// ---------------------------------------------------------------------
function useModal(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    document.addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, []);
  return ref;
}

function PrepareDialog({ job, onClose, onUse }: { job: Job; onClose: () => void; onUse: (p: PreparedHero) => Promise<void> }) {
  const [opts, setOpts] = useState<PrepareOptions>({ background: 'auto', holes: false });
  // resultado de cada combinação de opções: enquanto a combinação atual não volta, mostra "preparando"
  const [done, setDone] = useState<{ key: string; result: PreparedHero | null; error: string } | null>(null);
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const ref = useModal(onClose);
  const key = `${opts.background}|${opts.holes}`;
  useEffect(() => {
    let alive = true;
    prepareHeroImage(job.source, opts)
      .then((r) => { if (alive) setDone({ key: `${opts.background}|${opts.holes}`, result: r, error: '' }); else URL.revokeObjectURL(r.preview); })
      .catch((e) => { if (alive) setDone({ key: `${opts.background}|${opts.holes}`, result: null, error: friendlyError(e, 'Não foi possível preparar esta imagem.') }); });
    return () => { alive = false; };
  }, [job, opts]);
  const working = done?.key !== key;
  const result = working ? null : done?.result || null;
  const error = sendError || (working ? '' : done?.error || '');
  useEffect(() => () => { if (done?.result) URL.revokeObjectURL(done.result.preview); }, [done]);
  const blocked = !result || result.level === 'block';
  const confirm = async () => {
    if (!result || blocked) return;
    setSending(true); setSendError('');
    try { await onUse(result); } catch (e) { setSendError(friendlyError(e, 'Não foi possível enviar a imagem. Tente novamente.')); setSending(false); }
  };
  const bgLabel = result?.background === 'transparente' ? 'Fundo transparente' : result?.background === 'removido' ? 'Fundo removido' : 'Fundo mantido';
  return (
    <div className="adm-modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !sending) onClose(); }}>
      <div className="adm-modal-box adm-prepare" role="dialog" aria-modal="true" aria-labelledby="prep-title" tabIndex={-1} ref={ref}>
        <header className="adm-modal-head">
          <div><p>Peça {job.slot + 1} · conferência da imagem</p><h2 id="prep-title">Veja como a peça fica no site</h2></div>
          <button type="button" className="adm-modal-close" aria-label="Fechar" onClick={onClose} disabled={sending}><X size={20} /></button>
        </header>
        <div className="adm-prepare-body">
          <figure className="adm-prepare-original">
            <img src={job.original} alt="Imagem escolhida" />
            <figcaption>Imagem escolhida</figcaption>
          </figure>
          <figure className="adm-prepare-result">
            <div className="adm-prepare-stage">
              {working && <span className="adm-prepare-working"><LoaderCircle className="spin" size={26} /> Preparando a peça…</span>}
              {result && !working && <img src={result.preview} alt="Peça pronta para a animação" />}
            </div>
            <figcaption>{result ? `Pronta para a animação · ${bgLabel}` : 'Resultado'}</figcaption>
          </figure>
          <div className="adm-prepare-side">
            <h3>Conferência automática</h3>
            {error && <p className="adm-check block"><Ban size={17} /> {error}</p>}
            {result && (
              <ul className="adm-checks">
                {result.checks.map((c, i) => (
                  <li key={i} className={`adm-check ${c.level}`}>
                    {c.level === 'ok' ? <CircleCheck size={17} /> : c.level === 'warn' ? <CircleAlert size={17} /> : <Ban size={17} />}
                    <span>{c.text}</span>
                  </li>
                ))}
              </ul>
            )}
            <fieldset className="adm-prepare-opts" disabled={working || sending}>
              <legend>Fundo da imagem</legend>
              <div className="adm-segment" role="group" aria-label="Fundo da imagem">
                {([['auto', 'Automático'], ['on', 'Remover o fundo'], ['off', 'Manter como está']] as const).map(([v, label]) => (
                  <button type="button" key={v} aria-pressed={opts.background === v} onClick={() => setOpts((o) => ({ ...o, background: v }))}>{label}</button>
                ))}
              </div>
              <label className="admin-check adm-prepare-holes">
                <input type="checkbox" checked={opts.holes} onChange={(e) => setOpts((o) => ({ ...o, holes: e.target.checked }))} />
                <span>Também limpar o fundo que aparece pelos furos da peça (anéis, arruelas, alças)</span>
              </label>
            </fieldset>
            {result?.level === 'warn' && <p className="adm-help">Dá para usar. Os avisos acima são só recomendações.</p>}
          </div>
        </div>
        <footer className="adm-modal-foot">
          <button type="button" onClick={onClose} disabled={sending}>Cancelar</button>
          <button type="button" className="admin-primary" disabled={blocked || working || sending} onClick={confirm}>
            {sending ? <LoaderCircle className="spin" size={18} /> : <Check size={18} />} {sending ? 'Enviando…' : 'Usar esta imagem'}
          </button>
        </footer>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------
// Escolher a foto de um produto já cadastrado.
// ---------------------------------------------------------------------
function CatalogPicker({ products, slot, onClose, onPick }: { products: Product[]; slot: number; onClose: () => void; onPick: (p: Product, src: string, n: number) => void }) {
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('');
  const [chosen, setChosen] = useState<Product | null>(null);
  const [limit, setLimit] = useState(60);
  const ref = useModal(onClose);
  const families = useMemo(() => [...new Set(products.map((p) => p.categories[0]?.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [products]);
  const q = normalize(query.trim());
  const list = products.filter((p) => photosOf(p).some((u) => !isDocScan(u)) &&
    (!family || p.categories[0]?.name === family) &&
    (!q || normalize(`${p.name} ${p.sku} ${p.brand} ${p.categories[0]?.name || ''}`).includes(q)));
  return (
    <div className="adm-modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-modal-box adm-picker" role="dialog" aria-modal="true" aria-labelledby="pick-title" tabIndex={-1} ref={ref}>
        <header className="adm-modal-head">
          <div><p>Peça {slot + 1} · escolher do catálogo</p><h2 id="pick-title">{chosen ? shortName(chosen) : 'Qual produto vai para a abertura?'}</h2></div>
          <button type="button" className="adm-modal-close" aria-label="Fechar" onClick={onClose}><X size={20} /></button>
        </header>
        {chosen ? (
          <div className="adm-picker-photos">
            <p className="adm-help">Escolha a foto. Na próxima tela você confere como a peça fica no site antes de usar. Fotos pequenas demais aparecem bloqueadas.</p>
            <div className="adm-picker-grid">
              {photosOf(chosen).map((src, n) => <PickerPhoto key={src} src={src} n={n + 1} onPick={() => onPick(chosen, src, n + 1)} />)}
            </div>
            <div className="adm-modal-foot"><button type="button" onClick={() => setChosen(null)}>Voltar à lista de produtos</button></div>
          </div>
        ) : (
          <>
            <div className="adm-filterbar adm-picker-filters">
              <label className="adm-search-field"><Search size={18} /><input autoFocus placeholder="Buscar por nome, código ou marca" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(60); }} aria-label="Buscar produto" /></label>
              <label className="adm-select-label">Família
                <select value={family} onChange={(e) => { setFamily(e.target.value); setLimit(60); }}><option value="">Todas as famílias</option>{families.map((f) => <option key={f}>{f}</option>)}</select>
              </label>
              <span className="adm-picker-count">{list.length} {list.length === 1 ? 'produto com foto' : 'produtos com foto'}</span>
            </div>
            <div className="adm-picker-grid" role="list">
              {list.slice(0, limit).map((p) => {
                const photos = photosOf(p).filter((u) => !isDocScan(u));
                return (
                  <button type="button" role="listitem" key={p.id} className="adm-picker-item" onClick={() => setChosen(p)}>
                    <img src={cardImage(p.image)} alt="" loading="lazy" onError={(e) => { e.currentTarget.src = p.image; }} />
                    <strong>{shortName(p)}</strong>
                    <small>{[p.sku, p.categories[0]?.name].filter(Boolean).join(' · ')}</small>
                    <em>{photos.length} {photos.length === 1 ? 'foto' : 'fotos'}</em>
                  </button>
                );
              })}
              {!list.length && <p className="adm-empty">Nenhum produto com foto encontrado com esse filtro.</p>}
            </div>
            {list.length > limit && <div className="adm-modal-foot"><button type="button" onClick={() => setLimit((n) => n + 60)}>Mostrar mais produtos</button></div>}
          </>
        )}
      </div>
    </div>
  );
}

/** Foto de um produto no seletor: mostra o tamanho real e bloqueia o que não serve para a animação. */
function PickerPhoto({ src, n, onPick }: { src: string; n: number; onPick: () => void }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [sheet, setSheet] = useState(false);
  const scan = isDocScan(src) || sheet;
  const drawing = /(^|\/)desenho-\d+[^/]*$/i.test(src);
  const side = size ? Math.max(size.w, size.h) : 0;
  const small = !!size && side < HERO_RULES.minPx;
  const blocked = scan || small;
  const label = sheet ? 'Ficha técnica, desenho ou tabela: não serve para a animação'
    : scan ? 'Página do catálogo (tabela): não serve para a animação'
    : small ? `Resolução baixa (${fmtPx(side)}): não serve para a animação`
    : drawing ? `Desenho técnico${size ? ` · ${fmtPx(side)}` : ''}: prefira uma foto`
    : size ? `Foto ${n} · ${size.w.toLocaleString('pt-BR')} × ${size.h.toLocaleString('pt-BR')} px` : `Foto ${n} · medindo…`;
  return (
    <button type="button" className={`adm-picker-photo${blocked ? ' scan' : ''}${drawing && !blocked ? ' drawing' : ''}`} disabled={blocked} onClick={onPick} title={label}>
      <img src={src} alt={`Foto ${n}`} loading="lazy" onLoad={(e) => { const img = e.currentTarget; setSize({ w: img.naturalWidth, h: img.naturalHeight }); if (Math.max(img.naturalWidth, img.naturalHeight) >= HERO_RULES.minPx) setSheet(looksLikeSheet(img)); }} />
      <span>{label}</span>
    </button>
  );
}
