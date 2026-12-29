"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import { Instagram, Facebook, Linkedin } from "./social-icons";
import { telHref, addressQuery, type Milestone, type SiteSettings } from "@/lib/site-settings";

// O hero da V4 fica em app/hero.tsx. Aqui seguem a história, a presença e as redes.

export function MotionStory({ milestones, onContact }: { milestones: Milestone[]; onContact: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const stepsRef = useRef(milestones.length);
  useEffect(() => {
    stepsRef.current = milestones.length;
  }, [milestones.length]);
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
