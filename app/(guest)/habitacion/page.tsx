"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { useUiTexts } from "@/components/useUiTexts";
import RichText from "@/components/RichText";

interface InfoItem { id: number; section: string; title: string; content: string; }

// caché en memoria para navegación instantánea
let habCache: InfoItem[] | null = null;

// Nav tabs (Barra Superior Habitación — Figma) → anchor to sections in the single scroll
const NAV: { key: string; label: string }[] = [
  { key: "lavanderia",     label: "Lavandería" },
  { key: "caja",           label: "Caja de Seguridad" },
  { key: "minibar",        label: "Minibar" },
  { key: "room_service",   label: "Room Service" },
  { key: "almohadas",      label: "Menú de Almohadas" },
  { key: "climatizacion",  label: "Climatización" },
  { key: "redes",          label: "Redes y Contraseñas" },
  { key: "tv",             label: "TV" },
  { key: "guarda_maletas", label: "Guarda Maletas" },
  { key: "hidratacion",    label: "Punto de Hidratación" },
];

// Textos con interlineado 24px en el Figma (line-height 150%); el resto va a 21px
const LOOSE_TITLES = ["Visco Gel", "Temperatura", "Ventilador", "Recomendaciones", "Retiro", "Importante"];

// Secciones cuyo título lleva una línea en blanco debajo en el Figma (42px en vez de 20)
const BLANK_AFTER_TITLE = new Set(["caja", "minibar", "room_service", "almohadas"]);

function SectionTitle({ children, blank }: { children: React.ReactNode; blank?: boolean }) {
  return (
    <h2 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B", textAlign: "center" }} className={`d-h2 ${blank ? "mb-[42px] md:mb-[47px]" : "mb-5 md:mb-[30px]"}`}>
      {children}
    </h2>
  );
}

export default function HabitacionPage() {
  const router = useRouter();
  const [info, setInfo] = useState<InfoItem[]>(habCache ?? []);
  const uiText = useUiTexts("ui-habitacion");
  const [heroImg, setHeroImg] = useState<string | null>(habCache ? (habCache.find(i => i.section === "hero_image")?.content ?? "/images/habitacion.jpg") : null);
  const [active, setActive] = useState("lavanderia");
  const [openLav, setOpenLav] = useState<string | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    fetch("/api/habitacion/info").then(r => r.json()).then(d => {
      const items: InfoItem[] = d.info ?? [];
      habCache = items;
      setInfo(items);
      const hero = items.find(i => i.section === "hero_image");
      setHeroImg(hero?.content ?? "/images/habitacion.jpg");
    }).catch(() => setHeroImg("/images/habitacion.jpg"));
  }, []);

  const rowsBySection = useMemo(() => {
    const m: Record<string, InfoItem[]> = {};
    for (const i of info) (m[i.section] ??= []).push(i);
    return m;
  }, [info]);

  const visible = NAV.filter(s => (rowsBySection[s.key]?.length ?? 0) > 0);

  const scrollTo = (key: string) => {
    setActive(key);
    sectionRefs.current[key]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      {/* Nav bar — below header, above hero (Figma: Barra Superior Habitación) */}
      <div className="bg-[#215732] sticky top-[85px] md:top-[85px] z-40" style={{ minHeight: 56, boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>
        <div className="flex items-center gap-[10px] h-[56px] md:h-auto overflow-x-auto no-scrollbar px-[30px] md:py-3 md:[justify-content:safe_center]">
          {visible.map(t => (
            <button
              key={t.key}
              onClick={() => scrollTo(t.key)}
              className={`shrink-0 subtab w-[105px] h-[43px] md:w-auto rounded-[6px] px-1 text-[15px] leading-[18px] text-[#FFFBF3] text-center transition-all ${active === t.key ? "subtab-on font-medium" : "font-normal"}`}
              style={{ background: active === t.key ? "linear-gradient(180deg, #215732 0%, #47835A 50%, #215732 100%)" : undefined }}
            >
              {uiText(`Sección — ${t.key}`, t.label)}
            </button>
          ))}
        </div>
      </div>

      {/* Hero */}
      <div className="hero-h hero-h-chips relative overflow-hidden shadow-lg bg-[#22382D]" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
        <HeroImage src={heroImg} alt="Habitación" />
        <div className="absolute inset-0 bg-black/35" />
        <div className="hero-title absolute inset-0 flex items-center justify-center">
          <h1 className="text-white font-bold text-center drop-shadow-lg" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1 }}>{uiText("Título", "Habitación")}</h1>
        </div>
        <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
          <VolverButton />
        </div>
      </div>

      {/* Single continuous scroll — sections in Figma order, separated by hairlines */}
      <div className="d-pt px-[30px] pt-[45px] pb-24 md:pb-12 md:max-w-[860px] md:mx-auto">
        {visible.map((sec, idx) => (
          <section
            key={sec.key}
            ref={el => { sectionRefs.current[sec.key] = el; }}
            // Figma: filete 2px #D7D2CB con 46px arriba y 44px abajo (desktop: 1px #D9D9D9, 72/72)
            className={idx > 0 ? "mt-[46px] pt-[44px] md:mt-[72px] md:pt-[72px] md:!border-t md:!border-[#D9D9D9]" : ""}
            style={idx > 0 ? { borderTop: "2px solid #D7D2CB", scrollMarginTop: 150 } : { scrollMarginTop: 150 }}
          >
            <SectionBody
              secKey={sec.key}
              label={uiText(`Sección — ${sec.key}`, sec.label)}
              rows={rowsBySection[sec.key] ?? []}
              openLav={openLav}
              setOpenLav={setOpenLav}
            />
          </section>
        ))}
      </div>

      <BottomNav />
    </div>
  );
}

function SectionBody({ secKey, label, rows, openLav, setOpenLav }: {
  secKey: string;
  label: string;
  rows: InfoItem[];
  openLav: string | null;
  setOpenLav: (v: string | null) => void;
}) {
  // ── Lavandería — collapsible price cards (Figma) ──
  if (secKey === "lavanderia") {
    return (
      <>
        <SectionTitle>{label}</SectionTitle>
        {/* Figma nov. 2026: listas abiertas (sin desplegable), filas de 30px */}
        <div className="flex flex-col gap-5">
          {rows.map(item => {
            const lines = (item.content ?? "").split("\n").filter(l => l.trim());
            return (
              <div key={item.id} className="d-card bg-[#F3ECE4] rounded-[12px] shadow-sm px-[15px] pt-2">
                <h3 className="d-label md:!mb-[6px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B", marginBottom: 9 }}>{item.title}</h3>
                {lines.map((l, i) => {
                  const [name, price] = l.split(/\s+—\s+/);
                  return (
                    <div key={i} className="d-list-row flex justify-between items-center gap-3 min-h-[30px] pt-1 pb-[5px]" style={{ borderTop: "1px solid #D7D2CB" }}>
                      <span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "20px", color: "#54432B" }}>{name}</span>
                      {price && <span className="shrink-0" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "20px", color: "#DBA33B" }}>{price}</span>}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </>
    );
  }

  // ── Generic info section — plain text on cream (Figma style, no cards) ──
  // First row whose title equals the section label provides the intro paragraph.
  const intro = rows.find(r => r.title === label || r.title === label.replace("Menú de ", "Menú de "));
  const rest = rows.filter(r => r !== intro);
  return (
    <>
      <SectionTitle blank={BLANK_AFTER_TITLE.has(secKey)}>{label}</SectionTitle>
      {intro && (
        <div className={rest.length > 0 ? `${secKey === "almohadas" ? "mb-[66px]" : "mb-5"} md:mb-[30px] md:[&_.d-body]:!text-[16px] md:[&_.d-body]:!leading-[21px]` : secKey === "redes" ? "max-md:pb-[21px]" : ""}><RichText text={intro.content} /></div>
      )}
      <div className="flex flex-col gap-5 md:gap-[30px]">
        {rest.map(item => {
          // Sin encabezado (Figma): la "Nota" de cierre y los párrafos sueltos cuyo texto empieza con su propio título
          const isNote = (item.title ?? "").trim() === "Nota";
          const bare = !isNote && !!item.title && (item.content ?? "").trim().startsWith(item.title.trim());
          return (
          <div key={item.id} className={isNote ? "max-md:mt-[18px]" : bare ? "max-md:my-[25px]" : ""}>
            {item.title && !isNote && !bare && (
              <h3 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B" }} className={`d-label ${(item.title ?? "").startsWith("Fibra") ? "mb-0" : "mb-1"} md:!leading-[41px] md:!mb-0`}>
                {item.title}
              </h3>
            )}
            <RichText text={item.content} loose={LOOSE_TITLES.some(t => (item.title ?? "").trim().startsWith(t))} />
          </div>
          );
        })}
      </div>
    </>
  );
}
