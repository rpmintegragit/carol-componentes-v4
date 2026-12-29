"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Search,
  ArrowUpRight,
  ArrowRight,
  Download,
  MapPin,
  Phone,
  Truck,
  Package,
  MessageCircle,
  Check,
  ChevronRight,
} from "lucide-react";
import { Instagram, Facebook, Linkedin } from "./social-icons";
import { Pic } from "./pic";
import { searchProducts } from "@/lib/search";

// Vitrine do hero: as três peças em revezamento suave (sem o giro antigo).
const SHOWCASE = [
  {
    slug: "vibra-stop-tradicional-com-chapa",
    verb: "Amortecer",
    line: "Absorve vibração e impacto da operação",
    img: "/images/hero/tradicional-com-chapa.webp",
  },
  {
    slug: "vibra-stop-flex-com-2-chapas",
    verb: "Flexionar",
    line: "Mola de aço entre chapas para cargas dinâmicas",
    img: "/images/hero/flex-com-2-chapas.webp",
  },
  {
    slug: "merkbak-pna-pe-nivelador-articulado",
    verb: "Nivelar",
    line: "Base articulada firme em qualquer piso",
    img: "/images/hero/pna-pe-nivelador.webp",
  },
];
import {
  shortName,
  type Product,
  normalize,
} from "@/lib/catalog";
import { telHref, addressQuery, type Milestone, type SiteSettings } from "@/lib/site-settings";

export function MovementHero({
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
  const trio = SHOWCASE.map((s) => ({
    ...s,
    p: products.find((p) => p.slug === s.slug),
  })).filter((x): x is (typeof SHOWCASE)[number] & { p: Product } => !!x.p);
  const [active, setActive] = useState(0);
  const showcasePaused = useRef(false);
  useEffect(() => {
    if (trio.length < 2) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setActive(Math.floor(Math.random() * trio.length));
    const id = setInterval(() => {
      if (!showcasePaused.current && !document.hidden)
        setActive((a) => (a + 1) % trio.length);
    }, 6000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trio.length]);
  const results = searchProducts(query).slice(0, 5);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame = 0;
      const top = ref.current?.getBoundingClientRect().top || 0;
      ref.current?.style.setProperty(
        "--travel",
        String(Math.max(0, Math.min(1, -top / 650))),
      );
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!search.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  useEffect(() => {
    const image = ref.current?.querySelector<HTMLImageElement>(".wheel-image");
    if (image?.complete && image.naturalWidth)
      image.classList.add("wheel-ready");
  }, []);
  const select = (p: Product) => {
    setOpen(false);
    setIndex(-1);
    onProduct(p);
  };
  return (
    <section id="inicio" className="movement-hero" ref={ref}>
      <div className="container movement-opening">
        <div className="movement-copy">
          <h1>
            {title.split("\n").map((part, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {part}
              </span>
            ))}
          </h1>
          {text && <p className="movement-description">{text}</p>}
          <form
            ref={search}
            className="movement-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (index >= 0 && results[index]) select(results[index]);
              else setOpen(true);
            }}
          >
            <div className="search-control">
              <Search size={21} />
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
                <ArrowRight size={23} />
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
          <div className="movement-actions">
            <button className="button primary" onClick={onBrowse}>
              Explorar componentes <ArrowUpRight size={18} />
            </button>
            <a href={catalogPdf} download className="text-action">
              <Download size={18} /> Catálogo técnico
            </a>
          </div>
          <p className="national-signature">
            <MapPin size={16} /> Atendimento próximo. Envio para todo o Brasil.
          </p>
        </div>
        {trio.length === 3 && <div
          className="movement-assembly"
          aria-label="Componentes em destaque"
          onPointerEnter={() => { showcasePaused.current = true; }}
          onPointerLeave={() => { showcasePaused.current = false; }}
        >
          <div className="machining-orbit orbit-one" />
          <div className="machining-orbit orbit-two" />
          <span className="assembly-cross cross-top" />
          <span className="assembly-cross cross-bottom" />
          <button
            className="assembly-main showcase-stage"
            onClick={() => onProduct(trio[active].p)}
            aria-label={`Conhecer ${shortName(trio[active].p)}`}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const r = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - r.left) / r.width - 0.5;
              const y = (e.clientY - r.top) / r.height - 0.5;
              e.currentTarget.style.setProperty("--ry", `${(x * 7).toFixed(2)}deg`);
              e.currentTarget.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
            }}
            onPointerLeave={(e) => {
              e.currentTarget.style.setProperty("--ry", "0deg");
              e.currentTarget.style.setProperty("--rx", "0deg");
            }}
          >
            {trio.map((t, i) => (
              <img
                key={t.slug}
                className={`showcase-img ${i === active ? "on" : ""}`}
                src={t.img}
                alt={i === active ? shortName(t.p) : ""}
                fetchPriority={i === active ? "high" : undefined}
              />
            ))}
          </button>
          {trio
            .map((t, i) => ({ ...t, i }))
            .filter((t) => t.i !== active)
            .map((t, j) => (
              <button
                key={t.slug}
                className={`assembly-part ${j === 0 ? "assembly-lever" : "assembly-foot"}`}
                onClick={() => setActive(t.i)}
                aria-label={`Destacar ${shortName(t.p)}`}
              >
                <img className="alpha-img" src={t.img} alt="" loading="lazy" />
                <span>
                  {t.verb} <ArrowUpRight size={14} />
                </span>
              </button>
            ))}
          <div className="assembly-reference">
            <span className="reference-line" />
            <button onClick={() => onProduct(trio[active].p)}>
              <strong>{trio[active].verb}</strong>
              <span>{trio[active].line}</span>
              <ArrowUpRight size={20} />
            </button>
          </div>
        </div>}
      </div>
      <div className="movement-bottom container">
        <span>Peças para quem mantém a indústria em movimento.</span>
        <a href="#catalogo" aria-label="Descer para o catálogo">
          <span>Continue explorando</span>
          <ArrowRight size={19} />
        </a>
      </div>
    </section>
  );
}

export function MotionStory({ milestones, onContact }: { milestones: Milestone[]; onContact: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const stepsRef = useRef(milestones.length);
  stepsRef.current = milestones.length;
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame = 0;
      const rect = ref.current
        ?.querySelector(".history-journey")
        ?.getBoundingClientRect();
      if (!rect) return;
      const progress = Math.max(
        0,
        Math.min(
          1,
          (window.innerHeight * 0.78 - rect.top) /
            (window.innerWidth > 560
              ? window.innerHeight * 0.6
              : rect.height * 0.85),
        ),
      );
      ref.current?.style.setProperty("--journey", String(progress));
      const last = Math.max(0, stepsRef.current - 1);
      setActive(Math.min(last, Math.floor(progress * last + 0.02)));
    };
    const run = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    run();
    window.addEventListener("scroll", run, { passive: true });
    window.addEventListener("resize", run);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", run);
      window.removeEventListener("resize", run);
    };
  }, []);
  return (
    <section
      id="empresa"
      className="motion-story history-story section"
      ref={ref}
    >
      <div className="container">
        <div className="story-heading">
          <h2>
            Décadas de confiança.
            <br />
            Novos movimentos
            <br />
            para a indústria.
          </h2>
          <div>
            <p>
              Uma trajetória de conhecimento técnico, evolução do portfólio e
              parcerias duradouras. A tecnologia aproxima possibilidades; nossa
              experiência ajuda a transformá-las em soluções.
            </p>
            <p className="story-values">
              Ética, qualidade e agilidade acompanham cada capítulo. Uma nova
              marca, a mesma direção e o compromisso de ser sua aliada em uma
              indústria mais dinâmica, sustentável e inovadora.
            </p>
            <button className="text-action" onClick={onContact}>
              Converse com quem faz parte dessa história{" "}
              <ArrowUpRight size={18} />
            </button>
          </div>
        </div>
        <div className="journey history-journey">
          <div className="journey-track" aria-hidden="true">
            <span />
          </div>
          {milestones.map((m, i) => (
            <article
              className="journey-step"
              data-active={active >= i}
              key={m.year + i}
            >
              <div className="journey-dot" aria-hidden="true">
                <span />
              </div>
              <span className="milestone-year">{m.year}</span>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function NationalPresence({ contact, onContact }: { contact: SiteSettings["contact"]; onContact: () => void }) {
  const q = addressQuery(contact);
  return (
    <section id="localizacao" className="national-presence section">
      <div className="container presence-layout">
        <div className="presence-copy">
          <h2>
            Perto de você
            <br />
            em Joinville.
            <br />
            Presente em
            <br />
            todo o Brasil.
          </h2>
          <p>
            A proximidade está no atendimento. O destino pode ser a sua
            indústria, em qualquer lugar do país.
          </p>
          <div className="presence-nav">
            <div className="presence-selected">
              <span>{contact.state || "SC"}</span>
              <strong>Nosso ponto de encontro</strong>
              <MapPin size={21} />
            </div>
          </div>
          {contact.phone && (
            <a className="presence-phone" href={telHref(contact.phone)}>
              <Phone size={18} />
              {contact.phone}
            </a>
          )}
          <button className="text-action presence-contact" onClick={onContact}>
            Converse sobre sua entrega
          </button>
        </div>
        <div className="presence-panel">
          <div className="presence-information">
            <MapPin size={29} className="presence-pin" />
            <span className="presence-watermark" aria-hidden="true">
              {contact.state || "SC"}
            </span>
            <p>Nossa base, sua conexão</p>
            <h3>{contact.city}{contact.state === "SC" ? ", Santa Catarina" : contact.state ? ` — ${contact.state}` : ""}</h3>
            <address>
              {[contact.street, contact.district].filter(Boolean).join(" — ")}
              <br />
              {[contact.city, contact.state].filter(Boolean).join(" — ")}
              {contact.zip && (
                <>
                  <br />
                  CEP {contact.zip}
                </>
              )}
            </address>
            <div className="presence-buttons">
              <a
                className="button primary"
                href={`https://www.google.com/maps/dir/?api=1&destination=${q}`}
                target="_blank"
                rel="noreferrer"
              >
                Como chegar <ArrowUpRight size={18} />
              </a>
            </div>
          </div>
          <div className="presence-map">
            <iframe
              title="Mapa da Carol Componentes em Joinville"
              src={`https://maps.google.com/maps?q=${q}&z=15&output=embed&hl=pt-BR`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <a
              className="map-route"
              href={`https://www.google.com/maps/search/?api=1&query=${q}`}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={15} /> Abrir mapa completo{" "}
              <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SocialConnections() {
  const channels = [
    {
      name: "Instagram",
      icon: Instagram,
      title: "A Carol no seu dia a dia.",
      text: "Conheça nosso canal de imagens e publicações. Salve o que interessa e acompanhe a equipe.",
      url: "https://www.instagram.com/carolfixbrasil/",
      action: "Explorar Instagram",
    },
    {
      name: "Facebook",
      icon: Facebook,
      title: "Mantenha a conversa por perto.",
      text: "Acesse a página já utilizada pela equipe para consultar publicações e acompanhar as novidades.",
      url: "https://www.facebook.com/carolrolamentos.joinville.9",
      action: "Ver página no Facebook",
    },
    {
      name: "LinkedIn",
      icon: Linkedin,
      title: "Conexões que movem a indústria.",
      text: "Conheça a trajetória e a presença da equipe de Joinville na rede profissional.",
      url: "https://www.linkedin.com/company/carol-rolamentos-joinville/",
      action: "Conhecer no LinkedIn",
    },
  ];
  return (
    <section id="conexoes" className="social-connections section">
      <div className="container">
        <div className="social-heading">
          <h2>
            A conversa continua.
            <br />
            Além das peças.
          </h2>
          <p>
            Encontre a Carol também nas redes. Escolha seu canal e acompanhe as
            publicações diretamente na plataforma.
          </p>
        </div>
        <div className="social-channels">
          {channels.map((c) => (
            <a
              key={c.name}
              href={c.url}
              target="_blank"
              rel="noreferrer"
              className="social-channel"
            >
              <div className="social-platform">
                <span className="social-logo">
                  <c.icon width={42} height={42} />
                </span>
                <span>{c.name}</span>
                <ExternalSocial />
              </div>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
              <span className="social-action">{c.action}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
function ExternalSocial() {
  return <ArrowUpRight size={18} aria-hidden="true" />;
}
