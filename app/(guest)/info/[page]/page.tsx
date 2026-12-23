"use client";
import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { ChevronRight } from "lucide-react";
import RichText, { inline } from "@/components/RichText";
import { LinkAltIcon, DownloadIcon } from "@/components/FigmaIcons";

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

// Bloques cuyo texto usa interlineado 24px en el Figma (line-height 150%); el resto va a 21px.
// Clave: título del bloque (o el inicio del contenido si no tiene título).
const LOOSE: Record<string, string[]> = {
  "recomendaciones": ["Equipamiento", "Disfruta la montaña", "Relájate después", "Vive la experiencia", "Si necesitas más"],
  "guarderia": ["1.", "2.", "3.", "4.", "5.", "6."],
  "check-in": ["Early Check-In", "Al Llegar", "Late Check-Out", "Al Salir"],
  "que-empacar": ["Ropa Recomendada", "Medicamentos"],
  "reglamento": ["1. Datos", "2. Monto", "5. Obligación", "6. Formas"],
  "politicas-reserva": ["Late Check-out", "Formas de Pago", "Normas del Hotel", "Cambios y Cancelaciones", "Cambios de Fecha", "Programas y Servicios", "Cierre del Centro", "Traslados"],
};
// Títulos de sección (32px) que en el Figma llevan una línea en blanco debajo (42px en vez de 20)
const TITLE_BLANK: Record<string, string[]> = {
  "circuitos-hidrotermales": ["Recomendaciones", "Contraindicaciones"],
  "piscinas": ["Reglamento"],
};
const hasBlank = (page: string, b: { title: string | null }) =>
  (TITLE_BLANK[page] ?? []).some(k => (b.title ?? "").trim().startsWith(k));
// Desfase vertical del título de cabecera en móvil: el Figma no lo ubica igual en todas las pantallas
// (estándar: 1 línea en y164, 2 líneas en y131)
const HERO_DY: Record<string, number> = {
  "recomendaciones": -4, "guarda-ski": -4, "emergencias": -4, "piscinas": -4, "tiendas": -4, "espacios": -4, "articulos-spa": -4,
  "servicios-incluidos": -5, "guarderia": -5, "check-in": -5, "antes-de-viajar": -13, "como-llegar": -13,
  "que-empacar": -11, "uso-llaves": 5, "sala-yoga": 2,
};
// Aire extra bajo un bloque en móvil (el Figma deja una línea en blanco al final de esos textos)
const EXTRA_PB: Record<string, Record<string, number>> = {
  "check-in": { "Early Check-In": 20, "Al Llegar": 19, "Late Check-Out": 20 },
  "guarderia": { "Horarios": 21, "Reglamento": 22 },
  "que-empacar": { "@intro": 20, "Temperaturas": 20, "Ropa": 20 },
  // Políticas del Hotel: el Figma parte algunas líneas distinto (1–3 líneas más por bloque)
  "reglamento": { "7. Prohibiciones": 21, "Condiciones": 63 },
};
// Margen bajo subtítulos (20px) que en el Figma no es el estándar de 4px
const H3_MB: Record<string, Record<string, number>> = {
  "reglamento": { "Condiciones": 9, "Actividades": 9, "Cierre": 9, "Traslado": 7, "Modificación": 5, "Programas": 5 },
};
const h3Mb = (page: string, b: { title: string | null }) => {
  const m = H3_MB[page]; if (!m) return undefined;
  const k = Object.keys(m).find(k => (b.title ?? "").trim().startsWith(k));
  return k ? m[k] : undefined;
};
const extraPb = (page: string, b: { title: string | null; block?: string | null }) => {
  const m = EXTRA_PB[page]; if (!m) return 0;
  const k = Object.keys(m).find(k => k.startsWith("@") ? b.block === k.slice(1) : (b.title ?? "").trim().startsWith(k));
  return k ? m[k] : 0;
};
const isLoose = (page: string, b: { title: string | null; content: string | null }) =>
  (LOOSE[page] ?? []).some(k => (b.title || b.content || "").trim().startsWith(k));

// Caché en memoria por sesión: al volver a una página el hero y el contenido
// se pintan al instante (sin flash verde) mientras se refresca en segundo plano.
const pageCache = new Map<string, Block[]>();

// Páginas de ski: título de respaldo si no queda ningún bloque habilitado
const SKI_PAGE_TITLES: Record<string, string> = { "guarda-ski": "Guarda Ski", "clases-ski": "Clases de Ski y Snowboard" };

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

  const pageTitle = blocks[0]?.pageTitle ?? SKI_PAGE_TITLES[page] ?? "";
  const heroImg = blocks.find(b => b.block === "hero")?.image ?? HERO_FALLBACK[page] ?? "/images/login-bg.jpg";
  const isEmergency = page === "emergencias";
  // Menu pages (only link blocks) render as image cards with a plain title — no hero (Figma)
  // Interruptor (bloque "switch" activo): la página muestra solo el aviso, p. ej.
  // "Servicio disponible sólo en temporada de ski." (entrega nov. 2026)
  const sw = blocks.find(b => b.block === "switch");
  const contentBlocks = blocks.filter(b => b.block !== "hero");
  // Páginas de ski sin contenido habilitado en el admin → mismo aviso de temporada (Figma)
  const skiOff = !loading && !sw && contentBlocks.length === 0 && page in SKI_PAGE_TITLES;
  const visibleBlocks: Block[] = sw
    ? [{ ...sw, block: "intro", title: null }]
    : skiOff
      ? [{ ...(blocks[0] ?? {}), id: -1, page, pageTitle, block: "intro", title: null, content: "Servicio disponible sólo en temporada de ski.", image: null } as Block]
      : contentBlocks;
  const isMenu = visibleBlocks.length > 0 && visibleBlocks.every(b => b.block === "link");

  const hasHero = blocks.some(b => b.block === "hero");

  // Menú con hero (Figma: Tiendas) → hero + filas simples con chevron
  if (isMenu && hasHero) {
    return (
      <div className="min-h-svh bg-[#FFFBF3]">
        <div className="hero-h relative overflow-hidden shadow-lg bg-[#22382D]" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
          {!loading && <HeroImage src={heroImg} alt={pageTitle} />}
          <div className="absolute inset-0 bg-black/40" />
          <div className="hero-title absolute inset-0 flex items-center justify-center px-6" style={{ "--hero-dy": `${HERO_DY[page] ?? 0}px` } as React.CSSProperties}>
            <h1 className={`text-white font-bold text-center drop-shadow-lg ${page === "venta-recepcion" ? "max-md:!max-w-[311px]" : ""}`} style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1.05, maxWidth: 340 }}>{pageTitle}</h1>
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
                  <span className="inline-flex items-end justify-center min-h-[40px] max-w-[251px] md:min-h-0 md:max-w-none md:!text-[28px] md:!leading-[37px] text-[#F3ECE4] font-bold text-center drop-shadow-md" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 24, lineHeight: "31px" }}>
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
        <div className="hero-title absolute inset-0 flex items-center justify-center px-6" style={{ "--hero-dy": `${HERO_DY[page] ?? 0}px` } as React.CSSProperties}>
          <h1 className={`text-white font-bold text-center drop-shadow-lg ${page === "venta-recepcion" ? "max-md:!max-w-[311px]" : ""}`} style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1.05, maxWidth: 340 }}>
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
                style={{
                  ...(sectionRule
                    ? { scrollMarginTop: 150, borderTop: "2px solid #D7D2CB", marginTop: 26, paddingTop: 44 }
                    : { scrollMarginTop: 150 }),
                  ...(extraPb(page, b) ? { ["--xpb" as string]: `${extraPb(page, b)}px` } : {}),
                }}
                // Figma: tras el párrafo de introducción, el primer subtítulo queda a 45px (no 20)
                className={extraPb(page, b) ? "max-md:pb-[var(--xpb)]" : b.block === "intro" && ((visibleBlocks[i + 1]?.block === "text" && visibleBlocks[i + 1]?.title) || visibleBlocks[i + 1]?.block === "price") ? "pb-[25px] md:pb-0" : b.block === "note" && visibleBlocks[i - 1]?.block === "price" ? "pt-[25px] md:pt-0" : undefined}
              >
                <BlockView page={page} b={asSection && b.block !== "section" ? { ...b, block: "section" } : b} emergency={isEmergency} loose={isLoose(page, b)} titleBlank={hasBlank(page, b)} h3Mb={h3Mb(page, b)} tight={page === "reglamento"} />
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

function BlockView({ b, emergency, loose, titleBlank, h3Mb, tight, page = "" }: { b: Block; emergency: boolean; loose?: boolean; titleBlank?: boolean; h3Mb?: number; tight?: boolean; page?: string }) {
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
        {inline(b.content ?? "")}
      </p>
    );
  }

  // Small print
  if (b.block === "note") {
    return (
      <p className="d-body text-[#54432B] text-[16px] leading-[21px] whitespace-pre-line" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>{b.content}</p>
    );
  }

  // Price table — card abierta (Figma nov. 2026)
  if (b.block === "price") {
    return <PriceCard title={b.title} lines={lines} extra={page === "venta-recepcion" ? ({ 5: 2, 6: 3 } as Record<number, number>)[lines.length] ?? 0 : 0} />;
  }

  // Bulleted list
  if (b.block === "list") {
    return (
      <div>
        {b.title && !b.title.endsWith("— Pasos") && <h3 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }} className="d-label leading-[26px] mb-1 md:leading-[1.15] md:mb-2">{b.title}</h3>}
        <ul className={`flex flex-col ${lines.some(l => /·.+—/.test(l)) ? "gap-5" : "gap-2.5"}`}>
          {lines.map((l, i) => {
            const step = l.match(/^(.+?·.+?)\s+—\s+(.+)$/);
            if (step) {
              return (
                <li key={i}>
                  <p className="d-label leading-[26px] mb-1 md:leading-[1.15] md:mb-1.5" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }}>{step[1].replace(" · ", " | ")}</p>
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
    return <div className="md:!my-[30px] md:!border-t md:!border-[#D9D9D9]" style={{ borderTop: "2px solid #D7D2CB", marginTop: 26, marginBottom: page === "check-in" ? 24 : 26 }} />;
  }

  // Botón verde de enlace (Figma: "Botón verde 2", gradiente, texto Medium 20 y pictograma a 12px del borde:
  // "enlace-alt" si abre un sitio externo, "descargar" si entrega un archivo)
  if (b.block === "button") {
    const isFile = /\.(pdf|jpe?g|png|webp)(\?|$)/i.test(b.content ?? "");
    return (
      <a
        href={b.content ?? "#"}
        target="_blank"
        rel="noopener noreferrer"
        className={`flex w-fit mx-auto items-center text-center active:opacity-80 ${isFile ? "justify-start" : "justify-center"}`}
        style={{
          minHeight: 32,
          borderRadius: 25,
          padding: isFile ? "0 20px 0 13px" : "0 18px 0 12px",
          gap: isFile ? 14 : 15,
          minWidth: page === "como-llegar" ? 225 : undefined,
          background: "linear-gradient(90deg, #215732 0%, #47835A 50%, #215732 100%)",
          color: "#FFFBF3",
          fontFamily: "'Cooper Hewitt', sans-serif",
          fontWeight: 500,
          fontSize: 20,
          lineHeight: 1.2,
        }}
      >
        {isFile ? <DownloadIcon size={19} className="shrink-0" /> : <LinkAltIcon size={17} className="shrink-0" />}
        {b.title}
      </a>
    );
  }

  // Título de sección grande (Figma: Poltawski Bold 32, centrado — p.ej. "Traslados")
  if (b.block === "section") {
    return (
      <div>
        {b.title && <h2 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B", textAlign: "center" }} className={`d-h2 ${b.content ? (titleBlank ? "mb-[42px] md:mb-5" : "mb-5") : ""}`}>{b.title}</h2>}
        {b.content && <RichText text={b.content} />}
      </div>
    );
  }

  // Default: title + body
  return (
    <div>
      {b.title && <h3 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B", ...(h3Mb ? { ["--h3mb" as string]: `${h3Mb}px` } : {}) }} className={`d-label leading-[26px] ${h3Mb ? "max-md:mb-[var(--h3mb)]" : b.title.trim().endsWith(":") ? "mb-[14px]" : "mb-1"} md:leading-[1.15] md:mb-1.5`}>{b.title}</h3>}
      <RichText text={b.content ?? ""} loose={loose} tight={tight} />
    </div>
  );
}

// Card de precios (Figma nov. 2026: card abierta r12 — título Poltawski Bold 20 a 8px,
// filas de 30px con filete #D7D2CB, nombre 15 y precio dorado a la derecha)
function PriceCard({ title, lines, extra = 0 }: { title: string | null; lines: string[]; extra?: number }) {
  const txt = { fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "30px" };
  return (
    <div className={`d-card bg-[#F3ECE4] rounded-[12px] shadow-sm px-[15px] ${title ? "pt-2" : "pt-0"} pb-[3px] flex flex-col`} style={extra ? { paddingBottom: 3 + extra } : undefined}>
      {title && <h3 className="d-label" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B", marginBottom: 6 }}>{title}</h3>}
      {lines.map((l, i) => {
        const [name, price] = l.split(/\s+—\s+/);
        return (
          <div key={i} className="flex justify-between items-start gap-3" style={{ boxShadow: title || i > 0 ? "inset 0 1px 0 #D7D2CB" : undefined }}>
            <span className="relative top-[3px] md:top-0" style={{ ...txt, color: "#54432B" }}>{name}</span>
            {price && <span className="relative top-[3px] md:top-0 shrink-0 text-right" style={{ ...txt, color: "#DBA33B" }}>{price}</span>}
          </div>
        );
      })}
    </div>
  );
}
