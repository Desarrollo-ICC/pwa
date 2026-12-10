"use client";
import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { ChevronRight } from "lucide-react";
import RichText from "@/components/RichText";

interface Block {
  id: number; page: string; pageTitle: string; block: string;
  title: string | null; content: string | null; image: string | null;
}

const HERO_FALLBACK: Record<string, string> = {
  "circuitos-hidrotermales": "/images/spa.jpg",
  "sala-yoga": "/images/spa.jpg",
  "piscinas": "/images/spa.jpg",
  "clases-ski": "/images/actividades.jpg",
  "guarda-ski": "/images/actividades.jpg",
  "mi-estadia": "/images/habitacion.jpg",
  "check-in": "/images/habitacion.jpg",
  "servicios-incluidos": "/images/habitacion.jpg",
  "informacion-general": "/images/login-bg.jpg",
  "tiendas": "/images/home-hero.jpg",
};

// Imagen por destino para las tarjetas de los menús (Figma: cards con foto)
// Páginas que llevan barra superior de secciones (Figma: "Barra Superior ...")
const NAV_PAGES = new Set(["circuitos-hidrotermales"]);

const LINK_IMG: Record<string, string> = {
  "/info/servicios-incluidos":      "/images/home-hero.jpg",
  "/info/check-in":                 "/images/habitacion.jpg",
  "/info/guarderia":                "/images/ninos.jpg",
  "/habitacion":                    "/images/habitacion.jpg",
  "/info/uso-llaves":               "/images/habitacion.jpg",
  "/info/reglamento":               "/images/login-bg.jpg",
  "/info/tiendas":                  "/images/home-hero.jpg",
  "/info/espacios":                 "/images/login-bg.jpg",
  "/info/politicas-reserva":        "/images/login-bg.jpg",
  "/info/backcountry-store":        "/images/actividades.jpg",
  "/info/venta-recepcion":          "/images/home-hero.jpg",
  "/info/articulos-spa":            "/images/spa.jpg",
  "/actividades":                   "/images/actividades.jpg",
  "/info/clases-ski":               "/images/actividades.jpg",
  "/info/guarda-ski":               "/images/actividades.jpg",
  "/info/programa-viajero":         "/images/login-bg.jpg",
  "/info/plan-invierno":            "/images/actividades.jpg",
  "/info/preparativos":             "/images/actividades.jpg",
  "/info/estacionamientos":         "/images/home-hero.jpg",
};

// Caché en memoria por sesión: al volver a una página el hero y el contenido
// se pintan al instante (sin flash verde) mientras se refresca en segundo plano.
const pageCache = new Map<string, Block[]>();

export default function InfoPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = use(params);
  const router = useRouter();
  const [blocks, setBlocks] = useState<Block[]>(() => pageCache.get(page) ?? []);
  const [loading, setLoading] = useState(() => !pageCache.has(page));
  const [activeSec, setActiveSec] = useState<number | null>(null);

  useEffect(() => {
    if (pageCache.has(page)) { setBlocks(pageCache.get(page)!); setLoading(false); }
    else { setBlocks([]); setLoading(true); }
    fetch(`/api/info-pages?page=${encodeURIComponent(page)}`)
      .then(r => r.json())
      .then(d => { pageCache.set(page, d.blocks ?? []); setBlocks(d.blocks ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [page]);

  const pageTitle = blocks[0]?.pageTitle ?? "";
  const heroImg = blocks.find(b => b.block === "hero")?.image ?? HERO_FALLBACK[page] ?? "/images/login-bg.jpg";
  const isEmergency = page === "emergencias";
  // Menu pages (only link blocks) render as image cards with a plain title — no hero (Figma)
  // Interruptor (bloque "switch" activo): la página muestra solo el aviso, p. ej.
  // "Servicio disponible sólo en temporada de ski." (entrega nov. 2026)
  const sw = blocks.find(b => b.block === "switch");
  const visibleBlocks = sw
    ? [{ ...sw, block: "intro", title: null }]
    : blocks.filter(b => b.block !== "hero");
  const isMenu = visibleBlocks.length > 0 && visibleBlocks.every(b => b.block === "link");

  const hasHero = blocks.some(b => b.block === "hero");

  // Menú con hero (Figma: Tiendas) → hero + filas simples con chevron
  if (isMenu && hasHero) {
    return (
      <div className="min-h-svh bg-[#FFFBF3]">
        <div className="hero-h relative overflow-hidden shadow-lg bg-[#22382D]" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
          {!loading && <HeroImage src={heroImg} alt={pageTitle} />}
          <div className="absolute inset-0 bg-black/40" />
          <div className="hero-title absolute inset-0 flex items-center justify-center px-6">
            <h1 className="text-white font-bold text-center drop-shadow-lg" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1.05, maxWidth: 340 }}>{pageTitle}</h1>
          </div>
          <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
            <VolverButton />
          </div>
        </div>
        <div className="d-pt px-[30px] pb-24 md:pb-12 md:max-w-[860px] md:mx-auto flex flex-col" style={{ paddingTop: 45, gap: 20 }}>
          {visibleBlocks.map(b => (
            <Link
              key={b.id}
              href={b.content ?? "#"}
              className="d-row flex justify-between items-center px-[15px] rounded-[12px] bg-[#F3ECE4] shadow-sm active:opacity-80"
              style={{ height: 50 }}
            >
              <span className="d-row-label" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }}>{b.title}</span>
              <ChevronRight size={18} className="text-[#D7D2CB] shrink-0" />
            </Link>
          ))}
        </div>
        <BottomNav />
      </div>
    );
  }

  if (isMenu) {
    return (
      <div className="min-h-svh bg-[#FFFBF3]">
        <div className="pt-10 md:pt-[85px] px-[30px] pb-24 md:pb-12 md:max-w-[860px] md:mx-auto">
          <h1 className="d-h1 text-center mb-[45px] md:mb-[42px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 40, lineHeight: "52px", color: "#54432B" }}>
            {pageTitle}
          </h1>
          <div className="flex flex-col items-center gap-[45px] md:gap-[42px]">
            {visibleBlocks.map(b => (
              <Link
                key={b.id}
                href={b.content ?? "#"}
                className="relative w-full md:max-w-none rounded-3xl overflow-hidden shadow-md active:scale-[0.98] transition-transform"
                style={{ height: 114 }}
              >
                <img src={b.image ?? LINK_IMG[b.content ?? ""] ?? "/images/login-bg.jpg"} alt={b.title ?? ""} className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center px-4">
                  <span className="inline-flex items-end justify-center min-h-[40px] max-w-[251px] md:min-h-0 md:max-w-none md:!text-[28px] md:!leading-[37px] text-white font-bold text-center drop-shadow-md" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 24, lineHeight: "31px" }}>
                    {b.title}
                  </span>
                </div>
              </Link>
            ))}
            <VolverButton />
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  // Barra superior de secciones (Figma: "Barra Superior ...") — bajo el header, sobre el hero
  const navBlocks = NAV_PAGES.has(page) ? visibleBlocks.filter(b => b.block === "text" && b.title) : [];
  const anchorId = (b: Block) => `sec-${b.id}`;

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      {(navBlocks.length > 1 || (NAV_PAGES.has(page) && loading)) && (
        <div className="bg-[#215732] sticky top-[85px] md:top-[85px] z-40" style={{ minHeight: 56, boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>
          <div className="flex items-center gap-[10px] h-[56px] md:h-auto overflow-x-auto no-scrollbar px-[30px] md:py-3 md:justify-center">
            {navBlocks.map(b => (
              <button
                key={b.id}
                onClick={() => { setActiveSec(b.id); document.getElementById(anchorId(b))?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                className={`shrink-0 subtab w-[140px] h-[43px] md:w-auto rounded-[6px] px-1 text-[15px] leading-[18px] text-[#FFFBF3] text-center transition-all ${activeSec === b.id ? "subtab-on font-medium" : "font-normal"}`}
                style={activeSec === b.id ? { background: "linear-gradient(180deg, #215732 0%, #47835A 50%, #215732 100%)" } : undefined}
              >
                {b.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hero */}
      <div
        className={`hero-h ${navBlocks.length > 1 ? "hero-h-chips" : ""} relative overflow-hidden shadow-lg bg-[#22382D]`}
        style={{
          borderBottomLeftRadius: 40,
          borderBottomRightRadius: 40,
          background: isEmergency ? "linear-gradient(119.4deg, #AF4E2B 8.15%, #DB7C59 54.08%, #AF4E2B 100%)" : undefined,
        }}
      >
        {!isEmergency && !loading && <HeroImage src={heroImg} alt={pageTitle} />}
        {!isEmergency && <div className="absolute inset-0 bg-black/40" />}
        <div className="hero-title absolute inset-0 flex items-center justify-center px-6">
          <h1 className="text-white font-bold text-center drop-shadow-lg" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1.05, maxWidth: 340 }}>
            {pageTitle || " "}
          </h1>
        </div>
        <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
          <VolverButton white={isEmergency} />
        </div>
      </div>

      {/* Blocks */}
      <div className="d-pt px-[30px] pt-[45px] pb-24 md:pb-12 md:max-w-[860px] md:mx-auto flex flex-col gap-5">
        {loading && <p className="text-[#9B9280] text-center py-10 text-[14px]">Cargando…</p>}
        {!loading && visibleBlocks.length === 0 && (
          <p className="text-[#9B9280] text-center py-10 text-[14px]">Sin información disponible aún.</p>
        )}
        {(() => {
          const out: React.ReactNode[] = [];
          for (let i = 0; i < visibleBlocks.length; i++) {
            const b = visibleBlocks[i];
            if (b.block === "note" && visibleBlocks[i + 1]?.block === "card") {
              // Figma (Sala de Yoga): nota con línea dorada + calendario, y filete antes de las tarjetas
              out.push(
                <div key={b.id}>
                  <div className="flex items-start gap-[9px] mt-px pt-[6px]" style={{ borderTop: "1px solid #DBA33B" }}>
                    <i className="fi-rs-calendar shrink-0" style={{ fontSize: 14, color: "#DBA33B", lineHeight: "20px" }} />
                    <p className="text-[#54432B] text-[15px] leading-[20px] whitespace-pre-line" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>{b.content}</p>
                  </div>
                  <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46, marginBottom: 24 }} />
                </div>
              );
              continue;
            }
            if (b.block === "card") {
              // agrupa tarjetas consecutivas en un carrusel (Figma)
              const group: Block[] = [];
              while (i < visibleBlocks.length && visibleBlocks[i].block === "card") group.push(visibleBlocks[i++]);
              i--;
              out.push(
                <div key={`cards-${group[0].id}`} className="flex overflow-x-auto no-scrollbar gap-[47px] md:gap-5 -mx-[30px] px-[30px] pb-2" style={{ scrollSnapType: "x mandatory", scrollPaddingLeft: 30 }}>
                  {group.map(c => {
                    // desc = líneas normales; metas = líneas que empiezan con @ (Figma: fila con ícono dorado)
                    const allLines = (c.content ?? "").split("\n");
                    const desc = allLines.filter(l => !l.startsWith("@")).join("\n").trim();
                    const metas = allLines.filter(l => l.startsWith("@")).map(l => l.slice(1).trim());
                    const metaIcon = (m: string) => {
                      const t = m.toLowerCase();
                      if (t.includes("reserva") || t.includes("recepción")) return "fi-rs-calendar";
                      if (t.includes("hora")) return "fi-rs-clock-three";
                      return "fi-rs-marker";
                    };
                    return (
                      <div key={c.id} className="shrink-0 w-[335px] min-h-[546px] bg-[#F3ECE4] rounded-[24px] overflow-hidden shadow-sm snap-start">
                        <img src={c.image ?? heroImg} alt={c.title ?? ""} className="w-full h-[245px] object-cover" />
                        <div className="px-[18px] pt-[9px] pb-4">
                          <h3 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 24, lineHeight: "31px", color: "#3F2012" }} className="mb-[9px]">{c.title}</h3>
                          <p className="whitespace-pre-line" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#3F2012", minHeight: 105 }}>{desc}</p>
                          {metas.length > 0 && (
                            <>
                              <div className="mt-[7px] mb-[7px]" style={{ borderTop: "1px solid #DBA33B" }} />
                              <div className="flex flex-col gap-[7px]">
                                {metas.map((m, k) => (
                                  <div key={k} className="flex items-start gap-2">
                                    <i className={`${metaIcon(m)} shrink-0`} style={{ fontSize: 14, color: "#DBA33B", lineHeight: "18px" }} />
                                    <span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "18px", color: "#3F2012" }}>{m}</span>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
              continue;
            }
            // Filete sobre títulos de sección (Figma: 2px #D7D2CB, 46px de aire)
            // En páginas con chips (Circuitos) cada bloque con título es una sección grande centrada (Figma)
            const asSection = b.block === "section" || (NAV_PAGES.has(page) && b.block === "text" && !!b.title);
            const sectionRule = asSection && out.length > 0;
            out.push(
              <div
                key={b.id}
                id={`sec-${b.id}`}
                style={
                  sectionRule
                    ? { scrollMarginTop: 150, borderTop: "2px solid #D7D2CB", marginTop: 26, paddingTop: 44 }
                    : { scrollMarginTop: 150 }
                }
                // Figma: tras el párrafo de introducción, el primer subtítulo queda a 45px (no 20)
                className={b.block === "intro" && visibleBlocks[i + 1]?.block === "text" && visibleBlocks[i + 1]?.title ? "pb-[25px] md:pb-0" : undefined}
              >
                <BlockView b={asSection && b.block !== "section" ? { ...b, block: "section" } : b} emergency={isEmergency} />
              </div>
            );
          }
          return out;
        })()}
      </div>

      <BottomNav />
    </div>
  );
}

function BlockView({ b, emergency }: { b: Block; emergency: boolean }) {
  const lines = (b.content ?? "").split("\n").filter(l => l.trim());

  // Navigation link (menu pages)
  if (b.block === "link") {
    return (
      <Link
        href={b.content ?? "#"}
        className="d-row d-card flex justify-between items-center px-4 py-4 rounded-2xl bg-[#F3ECE4] border border-[#EDE6D8] shadow-sm active:opacity-80"
      >
        <span className="d-row-label" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 18, color: "#54432B" }}>{b.title}</span>
        <ChevronRight size={18} className="text-[#9B9280] shrink-0" />
      </Link>
    );
  }

  // Lead paragraph
  if (b.block === "intro") {
    return (
      <p className="d-body text-[#54432B] text-[16px] leading-[21px] whitespace-pre-line" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>
        {b.content}
      </p>
    );
  }

  // Small print
  if (b.block === "note") {
    return (
      <p className="text-[#9B9280] text-[15px] leading-relaxed whitespace-pre-line" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>{b.content}</p>
    );
  }

  // Price table — desplegable cerrado por defecto (Ajustes 11.08)
  if (b.block === "price") {
    return <PriceCard title={b.title} lines={lines} />;
  }

  // Bulleted list
  if (b.block === "list") {
    return (
      <div>
        {b.title && !b.title.endsWith("— Pasos") && <h3 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }} className="d-label leading-[41px] -mb-[11px] md:leading-[1.15] md:mb-2">{b.title}</h3>}
        <ul className={`flex flex-col ${lines.some(l => /·.+—/.test(l)) ? "gap-5" : "gap-2.5"}`}>
          {lines.map((l, i) => {
            const step = l.match(/^(.+?·.+?)\s+—\s+(.+)$/);
            if (step) {
              return (
                <li key={i}>
                  <p className="d-label leading-[41px] -mb-[11px] md:leading-[1.15] md:mb-1.5" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }}>{step[1].replace(" · ", " | ")}</p>
                  <p className="d-body text-[#54432B] text-[16px] leading-[21px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>{step[2]}</p>
                </li>
              );
            }
            return (
              <li key={i} className="flex items-start gap-2.5">
                <span className="w-1 h-1 bg-[#54432B] shrink-0 mt-[8px] md:mt-[10px] ml-[10px]" />
                <span className="d-body text-[#54432B] text-[16px] leading-[21px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>{l}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // Emergency phone blocks render the content as a call button
  if (emergency && /^[+\d\s]+$/.test((b.content ?? "").trim())) {
    const tel = (b.content ?? "").replace(/\s/g, "");
    return (
      <div className="emerg-call flex flex-col items-center gap-[27px] md:gap-4 text-center max-md:-mt-[2px] pb-[36px] md:pb-[26px]">
        <p className="d-body text-[#54432B] text-[16px] leading-[21px] max-w-[384px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>{b.title}</p>
        <a href={`tel:${tel}`} className="inline-flex items-center justify-center bg-[#DB7C59] text-[#F3ECE4] h-8 md:h-[37px] min-w-[117px] px-4 rounded-[24px] transition-colors hover:bg-[#C96A4B] active:bg-[#AF4E2B]" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 500, fontSize: 20, lineHeight: "26px" }}>
          {b.content}
        </a>
      </div>
    );
  }

  // Filete divisor (Figma: 2px #D7D2CB)
  if (b.block === "divider") {
    return <div className="md:!my-[30px] md:!border-t md:!border-[#D9D9D9]" style={{ borderTop: "2px solid #D7D2CB", marginTop: 26, marginBottom: 26 }} />;
  }

  // Botón verde de enlace externo (Figma: "Botón verde 2" ancho completo, gradiente, texto Medium 20)
  if (b.block === "button") {
    return (
      <a
        href={b.content ?? "#"}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center self-center text-center active:opacity-80"
        style={{
          minHeight: 32,
          borderRadius: 25,
          padding: "0 32px",
          background: "linear-gradient(90deg, #215732 0%, #47835A 50%, #215732 100%)",
          color: "#FFFBF3",
          fontFamily: "'Cooper Hewitt', sans-serif",
          fontWeight: 500,
          fontSize: 20,
          lineHeight: 1.2,
        }}
      >
        {b.title}
      </a>
    );
  }

  // Título de sección grande (Figma: Poltawski Bold 32, centrado — p.ej. "Traslados")
  if (b.block === "section") {
    return (
      <div>
        {b.title && <h2 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B", textAlign: "center" }} className={`d-h2 ${b.content ? "mb-5" : ""}`}>{b.title}</h2>}
        {b.content && <RichText text={b.content} />}
      </div>
    );
  }

  // Default: title + body
  return (
    <div>
      {b.title && <h3 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }} className={`d-label leading-[41px] ${b.title.trim().endsWith(":") ? "-mb-px" : "-mb-[11px]"} md:leading-[1.15] md:mb-1.5`}>{b.title}</h3>}
      <RichText text={b.content ?? ""} />
    </div>
  );
}

// Card de precios desplegable (Ajustes 11.08: comienzan cerrados, muestran N productos)
function PriceCard({ title, lines }: { title: string | null; lines: string[] }) {
  const [open, setOpen] = useState(false);
  const rows = (
    <div className="flex flex-col divide-y divide-[#D7D2CB]">
      {lines.map((l, i) => {
        const [name, price] = l.split(/\s+—\s+/);
        return (
          <div key={i} className="d-list-row flex justify-between items-center py-2.5">
            <span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, color: "#54432B" }}>{name}</span>
            {price && <span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, color: "#DBA33B" }}>{price}</span>}
          </div>
        );
      })}
    </div>
  );
  if (!title) return <div className="d-card bg-[#F3ECE4] rounded-2xl border border-[#EDE6D8] shadow-sm px-4 py-2">{rows}</div>;
  return (
    <div className="d-card bg-[#F3ECE4] rounded-2xl border border-[#EDE6D8] shadow-sm px-4 py-2">
      <button onClick={() => setOpen(o => !o)} className="w-full flex justify-between items-center gap-3 py-2">
        <span className="d-label text-left" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 18, color: "#54432B" }}>{title}</span>
        <span className="flex items-center gap-2 shrink-0">
          <span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 13, color: "#9B9280" }}>{lines.length} productos</span>
          <i className={`${open ? "fi-rs-angle-up" : "fi-rs-angle-down"}`} style={{ fontSize: 13, color: "#B9AE9C" }} />
        </span>
      </button>
      {open && rows}
    </div>
  );
}
