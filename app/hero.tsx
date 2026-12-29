"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Search,
  ArrowUpRight,
  ArrowRight,
  Download,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { Pic } from "./pic";
import { searchProducts } from "@/lib/search";
import { shortName, type Product } from "@/lib/catalog";
import { titleLines } from "@/lib/site-settings";

/*
  Hero da V4 no visual da referência das gestoras (29/12/2026): fundo azul-marinho,
  letras brancas e destaques em laranja. As três peças são fotos reais recortadas
  (public/images/hero). Elas trocam de lugar girando em volta do anel: a do alto
  vem para o centro em espiral, a do centro sai para baixo e a de baixo sobe pelo
  arco laranja. Todo o movimento usa transform, opacity e variáveis CSS (app/hero.css).
*/
type Piece = {
  slug: string;
  verb: string;
  line: string;
  img: string;
  /** escala da foto no centro e em volta do anel (cada foto tem um enquadramento) */
  main: number;
  sat: number;
  /** área clicável da peça dentro do quadro da foto (inset CSS) */
  hit: string;
};

// Ordem inicial igual à referência: Flexionar no centro, Nivelar no alto, Amortecer embaixo.
const TRIO: Piece[] = [
  {
    slug: "vibra-stop-flex-com-2-chapas",
    verb: "Flexionar",
    line: "Molas e suportes para absorção de vibrações",
    img: "/images/hero/flex-com-2-chapas.webp",
    main: 1,
    sat: 0.31,
    hit: "24% 22%",
  },
  {
    slug: "merkbak-pna-pe-nivelador-articulado",
    verb: "Nivelar",
    line: "Base articulada firme em qualquer piso",
    img: "/images/hero/pna-pe-nivelador.webp",
    main: 0.66,
    sat: 0.25,
    hit: "8% 30%",
  },
  {
    slug: "vibra-stop-tradicional-com-chapa",
    verb: "Amortecer",
    line: "Absorve vibração e impacto da operação",
    img: "/images/hero/tradicional-com-chapa.webp",
    main: 0.9,
    sat: 0.34,
    hit: "24% 15% 18% 25%",
  },
];

// Ângulo de cada posição em volta do anel (graus, sentido horário a partir das 3 horas).
// Posição 0 = centro, 1 = alto à direita, 2 = embaixo à esquerda.
const SLOT_ANGLE = [0, -34, 147];
const START_ANGLES = [56, 326, 147];
const ROTATE_MS = 6500;

const slotOf = (i: number, active: number) => (i - active + 3) % 3;

/** Novo ângulo acumulado de cada peça: o conjunto gira sempre no mesmo sentido. */
function nextAngles(prev: number[], from: number, to: number) {
  return prev.map((angle, i) => {
    const before = slotOf(i, from);
    const after = slotOf(i, to);
    if (before === after) return angle;
    if (after === 0) return angle + 90; // entra no centro em espiral
    let delta = (((SLOT_ANGLE[after] - angle) % 360) + 360) % 360;
    if (before === 0 && delta > 180) delta -= 360; // sai do centro pelo caminho curto
    return angle + delta;
  });
}

// Engrenagem do fundo (contorno com 12 dentes).
const GEAR = (() => {
  const teeth = 12,
    outer = 100,
    inner = 84,
    pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const p = (r: number, t: number) =>
      `${(Math.cos(t) * r).toFixed(2)} ${(Math.sin(t) * r).toFixed(2)}`;
    pts.push(
      p(inner, a),
      p(inner, a + step * 0.18),
      p(outer, a + step * 0.28),
      p(outer, a + step * 0.62),
      p(inner, a + step * 0.72),
    );
  }
  return `M ${pts.join(" L ")} Z`;
})();

const SWOOSH = "M 800 770 C 1010 700, 1230 650, 1500 470";
const LOW_RUN = "M -60 610 C 160 540, 400 570, 660 720";

const SPARKS = [
  [18, 22, 0],
  [74, 12, 1.4],
  [90, 46, 2.6],
  [62, 84, 0.8],
  [30, 70, 3.2],
  [8, 48, 2],
  [52, 6, 4.1],
  [84, 74, 1.1],
];

export function HeroV4({
  products,
  title,
  text,
  catalogPdf,
  query,
  onQuery,
  onProduct,
  onBrowse,
}: {
  products: Product[];
  title: string;
  text: string;
  catalogPdf: string;
  query: string;
  onQuery: (s: string) => void;
  onProduct: (p: Product) => void;
  onBrowse: () => void;
}) {
  const ref = useRef<HTMLElement>(null),
    search = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false),
    [index, setIndex] = useState(-1);
  const trio = TRIO.map((s) => ({
    ...s,
    p: products.find((p) => p.slug === s.slug),
  })).filter((x): x is Piece & { p: Product } => !!x.p);
  const complete = trio.length === 3;
  const [orbit, setOrbit] = useState({ active: 0, angles: START_ANGLES });
  const paused = useRef(false),
    visible = useRef(true),
    [still, setStill] = useState(false);
  const go = (to: number) =>
    setOrbit((o) =>
      o.active === to
        ? o
        : { active: to, angles: nextAngles(o.angles, o.active, to) },
    );
  const results = searchProducts(query).slice(0, 5);

  // Movimento reduzido: sem troca automática, sem parallax.
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);

  // Troca automática das peças (para com o mouse em cima, foco, aba oculta ou hero fora da tela).
  useEffect(() => {
    if (!complete || still) return;
    let t = 0;
    const tick = () => {
      if (paused.current || document.hidden || !visible.current) {
        t = window.setTimeout(tick, 1200);
        return;
      }
      setOrbit((o) => {
        const to = (o.active + 1) % 3;
        return { active: to, angles: nextAngles(o.angles, o.active, to) };
      });
    };
    t = window.setTimeout(tick, ROTATE_MS);
    return () => clearTimeout(t);
  }, [orbit.active, complete, still]);

  // Animações paradas quando o hero sai da tela (economiza bateria e deixa a rolagem leve).
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting;
        el.toggleAttribute("data-paused", !e.isIntersecting);
      },
      { rootMargin: "80px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Rolagem: as camadas andam em velocidades diferentes (profundidade).
  useEffect(() => {
    const el = ref.current;
    if (!el || still) return;
    let frame = 0;
    const tick = () => {
      frame = 0;
      if (!visible.current) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty(
        "--sy",
        Math.min(1, Math.max(0, -r.top / Math.max(1, r.height))).toFixed(4),
      );
    };
    const run = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    run();
    window.addEventListener("scroll", run, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", run);
    };
  }, [still]);

  // Parallax com o mouse, suavizado quadro a quadro (só mouse; toque não tem).
  useEffect(() => {
    const el = ref.current;
    if (!el || still || !matchMedia("(pointer: fine)").matches) return;
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      raf = 0,
      box = el.getBoundingClientRect();
    const loop = () => {
      x += (tx - x) * 0.075;
      y += (ty - y) * 0.075;
      el.style.setProperty("--mx", x.toFixed(4));
      el.style.setProperty("--my", y.toFixed(4));
      raf =
        Math.abs(tx - x) + Math.abs(ty - y) > 0.0008
          ? requestAnimationFrame(loop)
          : 0;
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const enter = () => {
      box = el.getBoundingClientRect();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1));
      start();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      start();
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", enter, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", enter);
    };
  }, [still]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!search.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const select = (p: Product) => {
    setOpen(false);
    setIndex(-1);
    onProduct(p);
  };
  const lines = titleLines(title);
  const current = complete ? trio[orbit.active] : null;
  const occupant = (slot: number) =>
    trio[(orbit.active + slot) % 3];

  return (
    <section
      id="inicio"
      className={`hx${still ? " hx-still" : ""}`}
      ref={ref}
      aria-label="Apresentação"
    >
      <div className="hx-bg" aria-hidden="true">
        <svg
          className="hx-lines"
          viewBox="0 0 1440 720"
          preserveAspectRatio="xMaxYMax slice"
        >
          <defs>
            <linearGradient id="hx-fiber" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8cc4ff" stopOpacity="0" />
              <stop offset=".35" stopColor="#8cc4ff" stopOpacity=".42" />
              <stop offset="1" stopColor="#8cc4ff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="hx-swoosh" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#f39a16" stopOpacity="0" />
              <stop offset=".35" stopColor="#f08a0c" stopOpacity=".95" />
              <stop offset=".72" stopColor="#ffb238" />
              <stop offset="1" stopColor="#ffd37a" stopOpacity=".9" />
            </linearGradient>
            <linearGradient id="hx-blue" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5aa8ff" stopOpacity="0" />
              <stop offset=".5" stopColor="#5aa8ff" stopOpacity=".38" />
              <stop offset="1" stopColor="#5aa8ff" stopOpacity="0" />
            </linearGradient>
            <filter id="hx-soft" x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
          </defs>
          <g className="hx-fibers" fill="none" stroke="url(#hx-fiber)">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <path
                key={i}
                d={`M ${1500 - i * 6} ${-20 + i * 18} C ${1290 - i * 14} ${110 + i * 22}, ${1225 + i * 6} ${330 + i * 12}, ${985 + i * 34} 760`}
                strokeWidth={i % 3 === 0 ? 1.4 : 0.8}
              />
            ))}
          </g>
          <g className="hx-swoosh" fill="none" strokeLinecap="round">
            <path
              className="hx-swoosh-glow"
              d={SWOOSH}
              stroke="url(#hx-swoosh)"
              strokeWidth="34"
            />
            <path d={SWOOSH} stroke="url(#hx-swoosh)" strokeWidth="9" />
          </g>
          <g className="hx-low" fill="none" stroke="url(#hx-blue)">
            <path d="M -60 640 C 180 575, 420 610, 690 735" strokeWidth="1.2" />
            <path d="M -60 676 C 210 620, 470 650, 720 760" strokeWidth="0.8" />
            <path d={LOW_RUN} strokeWidth="1" />
          </g>
        </svg>
        {/* brilhos que correm pelas linhas: SVG separado e sem filtro, para não redesenhar o desfoque */}
        <svg
          className="hx-run"
          viewBox="0 0 1440 720"
          preserveAspectRatio="xMaxYMax slice"
        >
          <path d={SWOOSH} stroke="#ffe7b8" strokeWidth="2.4" pathLength="100" />
          <path
            className="hx-low-run"
            d={LOW_RUN}
            stroke="#9fd0ff"
            strokeWidth="1.6"
            pathLength="100"
          />
        </svg>
        <div className="hx-gear-wrap">
          <svg className="hx-gear" viewBox="-110 -110 220 220">
            <path d={GEAR} />
            <circle r="62" />
            <circle r="40" />
          </svg>
        </div>
      </div>

      <div className="container hx-grid">
        <div className="hx-copy">
          <h1 className="hx-title">
            <span className="hx-bar" aria-hidden="true" />
            {lines.map((line, i) => (
              <span className="hx-line" key={i}>
                <span
                  className="hx-line-in"
                  style={{ "--i": i } as CSSProperties}
                >
                  {line.map((part, j) =>
                    part.hl ? (
                      <em className="hx-hl" key={j}>
                        {part.text}
                      </em>
                    ) : (
                      <span key={j}>{part.text}</span>
                    ),
                  )}
                </span>
              </span>
            ))}
          </h1>
          {text && <p className="hx-text hx-in">{text}</p>}
          <form
            ref={search}
            className="hx-search hx-in"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (index >= 0 && results[index]) select(results[index]);
              else setOpen(true);
            }}
          >
            <div className="hx-field">
              <Search size={20} aria-hidden="true" />
              <input
                aria-label="Buscar componente"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={open && !!query.trim()}
                aria-controls="quick-results"
                aria-activedescendant={
                  index >= 0 ? `quick-result-${index}` : undefined
                }
                placeholder="Qual peça move o seu projeto?"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  onQuery(e.target.value);
                  setIndex(-1);
                  setOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setOpen(true);
                    setIndex((i) => Math.min(results.length - 1, i + 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setIndex((i) => Math.max(-1, i - 1));
                  }
                }}
              />
              <button aria-label="Pesquisar">
                <ArrowRight size={21} />
              </button>
            </div>
            {open && query.trim() && (
              <div
                className="quick-results"
                id="quick-results"
                role="listbox"
                aria-label="Resultados da busca"
              >
                {results.length ? (
                  results.map((p, i) => (
                    <button
                      type="button"
                      role="option"
                      id={`quick-result-${i}`}
                      aria-selected={i === index}
                      key={p.id}
                      onClick={() => select(p)}
                    >
                      <Pic src={p.image} alt="" loading="lazy" />
                      <span>
                        <strong>{shortName(p)}</strong>
                        <small>
                          {p.categories[0]?.name} ·{" "}
                          {p.variations.length
                            ? `${p.variations.length} medidas`
                            : "Referência única"}
                        </small>
                      </span>
                      <ArrowUpRight size={18} />
                    </button>
                  ))
                ) : (
                  <p>
                    Nenhuma peça encontrada. Tente outro código ou uma medida.
                  </p>
                )}
                <button
                  type="button"
                  className="all-results"
                  onClick={() => {
                    setOpen(false);
                    onBrowse();
                  }}
                >
                  Ver no catálogo <ChevronRight size={17} />
                </button>
              </div>
            )}
          </form>
          <div className="hx-actions hx-in">
            <button type="button" className="hx-cta" onClick={onBrowse}>
              Explorar componentes <ArrowUpRight size={19} />
            </button>
            <a href={catalogPdf} download className="hx-pdf">
              <Download size={19} /> Catálogo técnico
            </a>
          </div>
          <p className="hx-sign hx-in">
            <MapPin size={16} /> Atendimento próximo. Envio para todo o Brasil.
          </p>
        </div>

        <div
          className="hx-stage"
          aria-label="Componentes em destaque"
          onPointerEnter={() => {
            paused.current = true;
          }}
          onPointerLeave={() => {
            paused.current = false;
          }}
          onFocus={() => {
            paused.current = true;
          }}
          onBlur={() => {
            paused.current = false;
          }}
        >
          <div className="hx-orbit">
            <div className="hx-glow" aria-hidden="true" />
            <div className="hx-ring hx-ring-glow" aria-hidden="true" />
            <div className="hx-ring hx-ring-line" aria-hidden="true" />
            <div className="hx-ring hx-comet" aria-hidden="true" />
            <svg className="hx-dots" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="49" pathLength="360" />
            </svg>
            <div className="hx-sparks" aria-hidden="true">
              {SPARKS.map(([x, y, d], i) => (
                <i
                  key={i}
                  style={
                    { left: `${x}%`, top: `${y}%`, "--d": `${d}s` } as CSSProperties
                  }
                />
              ))}
            </div>
            {complete &&
              trio.map((t, i) => {
                const slot = slotOf(i, orbit.active);
                return (
                  <button
                    type="button"
                    key={t.slug}
                    className="hx-piece"
                    data-slot={slot}
                    style={
                      {
                        "--hx-a": `${orbit.angles[i]}deg`,
                        "--km": t.main,
                        "--ks": t.sat,
                        "--n": i,
                      } as CSSProperties
                    }
                    onClick={() => (slot === 0 ? onProduct(t.p) : go(i))}
                    aria-label={
                      slot === 0
                        ? `Conhecer ${shortName(t.p)}`
                        : `Destacar ${shortName(t.p)}`
                    }
                  >
                    <span className="hx-par">
                      <span className="hx-enter">
                        <span className="hx-float">
                          <span className="hx-tilt">
                            <img
                              className="hx-img"
                              src={t.img}
                              alt=""
                              draggable={false}
                              fetchPriority={i === 0 ? "high" : undefined}
                            />
                          </span>
                        </span>
                      </span>
                    </span>
                    <span className="hx-hit" style={{ inset: t.hit }} />
                  </button>
                );
              })}
            {complete &&
              [1, 2].map((slot) => {
                const t = occupant(slot);
                return (
                  <button
                    type="button"
                    key={slot}
                    className="hx-tag"
                    data-pos={slot}
                    onClick={() => go((orbit.active + slot) % 3)}
                    aria-label={`Destacar ${shortName(t.p)}`}
                  >
                    <span className="hx-tag-in" key={t.slug}>
                      {t.verb} <ArrowUpRight size={15} />
                    </span>
                  </button>
                );
              })}
            {current && (
              <button
                type="button"
                className="hx-cap"
                onClick={() => onProduct(current.p)}
                aria-label={`Conhecer ${shortName(current.p)}`}
              >
                <span className="hx-cap-line" aria-hidden="true" />
                <span className="hx-cap-in" key={current.slug}>
                  <strong>{current.verb}</strong>
                  <small>{current.line}</small>
                </span>
                <ArrowUpRight size={20} className="hx-cap-arrow" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="container hx-bottom">
        <span>Peças para quem mantém a indústria em movimento.</span>
        <a href="#catalogo" aria-label="Descer para o catálogo">
          <span>Continue explorando</span>
          <ArrowRight size={18} />
        </a>
      </div>
    </section>
  );
}
