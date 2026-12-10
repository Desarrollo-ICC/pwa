"use client";
import { useEffect, useRef, useState } from "react";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";

interface Activity {
  id: number;
  season: string;
  category: string;
  name: string;
  description: string | null;
  price: string | null;
  image: string | null;
}

const CATEGORY_ORDER_VERANO = [
  "Caminatas y Trekking",
  "Bicicleta",
  "Contemplación y Recreación",
  "Bienestar y Talleres Indoor",
  "Niños",
  "Otras Actividades",
];

const CATEGORY_ORDER_INVIERNO = [
  "Deportes de Nieve",
  "Exploración & Naturaleza",
  "Bienestar y Talleres Indoor",
  "Niños",
];

// Intros de cada categoría (Figma) — editables en admin: Páginas de Información → ui-actividades
const CAT_INTROS: Record<string, string> = {
  "Caminatas y Trekking":       "Exploración del entorno natural. Snacks incluidos y cocktail en salidas de puesta de sol.",
  "Bicicleta":                  "Recorridos de diversos niveles por los alrededores del hotel y el Valle de las Trancas.",
  "Contemplación y Recreación": "Actividades de aprendizaje, respeto por la naturaleza y aventura.",
  "Bienestar y Talleres Indoor":"Actividades de activación corporal, arte y gastronomía.",
  "Niños":                      "Actividades de activación corporal, arte y gastronomía.",
  "Deportes de Nieve":          "Vive la montaña al máximo: adrenalina en la nieve, aventuras en la naturaleza y momentos de bienestar y relax.",
  "Exploración & Naturaleza":   "Vive la montaña al máximo: adrenalina en la nieve, aventuras en la naturaleza y momentos de bienestar y relax.",
};

const CAT_FALLBACKS: Record<string, string> = {
  "Caminatas y Trekking":       "/images/actividades.jpg",
  "Bicicleta":                  "/images/actividades.jpg",
  "Contemplación y Recreación": "/images/login-bg.jpg",
  "Bienestar y Talleres Indoor":"/images/spa.jpg",
  "Otras Actividades":          "/images/home-hero.jpg",
  "Niños":                      "/images/ninos.jpg",
  "Deportes de Nieve":          "/images/actividades.jpg",
  "Exploración & Naturaleza":   "/images/login-bg.jpg",
};

function catKey(cat: string) {
  return "act_cat_" + cat.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function shortDesc(desc: string | null): string {
  if (!desc) return "";
  return desc.split("\n")[0];
}

function extractBullets(desc: string | null): string[] {
  if (!desc) return [];
  return desc
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(1, 7);
}

// Íconos según el Figma (nombres de los frames en las cards):
// reloj-tres, montana, tacometro-mas-rapido, ruta, persona-sencilla, calendario
function bulletIcon(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("hora") || t.includes("minuto") || t.includes("duración")) return "fi-rs-clock-three";
  if (t.includes("altitud") || t.includes("msnm")) return "fi-ts-mountain";
  if (t.includes("dificultad") || t.includes("variable") || t.includes("pista")) return "fi-rs-tachometer-fastest";
  if (t.includes("km") || t.includes("distancia")) return "fi-ts-route";
  if (t.includes("pasajero") || t.includes("persona") || t.includes("guía") || t.includes("grupo")) return "fi-rs-person-simple";
  if (t.includes("costo") || t.includes("precio") || t.includes("adicional")) return "fi-rs-usd-circle";
  if (t.includes("reserva") || t.includes("recepción") || t.includes("anexo")) return "fi-ts-calendar";
  return "fi-ts-check-circle";
}

function ActivityCard({ activity, catImage, notaRecepcion = "Para más información, acércate al mesón de recepción" }: { activity: Activity; catImage: string; notaRecepcion?: string }) {
  const bullets = extractBullets(activity.description);
  const imgSrc = activity.image ?? catImage;

  return (
    <div className="shrink-0 w-[335px] min-h-[546px] bg-[#F3ECE4] rounded-[24px] overflow-hidden shadow-sm snap-start">
      <div className="relative h-[245px] w-full bg-gray-200">
        <img src={imgSrc} alt={activity.name} className="absolute inset-0 w-full h-full object-cover" />
        {activity.price && (
          <div className="absolute top-3 right-3 bg-white/90 rounded-full px-3 py-1 text-[12px] font-semibold text-[#1B4332]">
            {activity.price}
          </div>
        )}
      </div>
      <div className="px-[18px] pt-[9px] pb-4">
        <h3 className="font-playfair font-bold text-[#3F2012] text-[24px] leading-[31px] mb-[7px]">
          {activity.name}
        </h3>
        <p className="d-body" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 400, fontSize: 16, lineHeight: "21px", color: "#3F2012", minHeight: 105 }}>
          {shortDesc(activity.description)}
        </p>
        {/* Divisor bajo la descripción — dorado como los íconos (Figma) */}
        <div className="mt-[9px] mb-[7px]" style={{ borderTop: "1px solid #DBA33B" }} />
        {bullets.length > 0 && (
          <ul className="flex flex-col gap-[7px]">
            {bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2">
                <i className={`${bulletIcon(b)} shrink-0`} style={{ fontSize: 14, color: "#DBA33B", lineHeight: "18px" }} />
                <span className="text-[#3F2012] text-[15px] leading-[18px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>{b}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function CentroDeSkiView({ onBack, skiActivities }: { onBack: () => void; skiActivities: Activity[] }) {
  const [weather, setWeather] = useState<{ temp: number; feels: number; humidity: number; wind: number; code: number } | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  // Tablas editables desde el admin (Páginas de Información → ui-centro-ski, filas "a | b | c | d")
  const [csUi, setCsUi] = useState<Record<string, string>>({});
  const csText = (k: string, fb: string) => (csUi[k] !== undefined && csUi[k] !== "" ? csUi[k] : fb);
  const [csLoaded, setCsLoaded] = useState(false);
  const csOff = csText("Aviso fuera de temporada", "");

  useEffect(() => {
    fetch("/api/info-pages?page=ui-centro-ski")
      .then(r => r.json())
      .then(d => {
        const blocks: { block?: string; title: string | null; content: string | null }[] = d.blocks ?? [];
        const m: Record<string, string> = {};
        for (const b of blocks) if (b.title && (b.block === "text" || b.block === "switch")) m[b.title] = b.content ?? "";
        setCsUi(m);
        setCsLoaded(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=-36.908&longitude=-71.432&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&wind_speed_unit=kmh"
    )
      .then((r) => r.json())
      .then((d) => {
        const c = d.current;
        setWeather({
          temp: Math.round(c.temperature_2m),
          feels: Math.round(c.apparent_temperature),
          humidity: Math.round(c.relative_humidity_2m),
          wind: Math.round(c.wind_speed_10m),
          code: c.weather_code,
        });
      })
      .catch(() => {});
  }, []);

  function weatherIcon(code: number) {
    if (code === 0) return "fi-ts-sun";
    if (code <= 3) return "fi-ts-cloud-sun";
    if (code <= 49) return "fi-ts-clouds";
    if (code <= 69) return "fi-ts-cloud-drizzle";
    if (code <= 79) return "fi-ts-cloud-snow";
    if (code <= 99) return "fi-ts-thunderstorm";
    return "fi-ts-sun";
  }

  const rentaPorDia = skiActivities.filter((a) => a.category === "SKI – Renta por Día");
  const rentaSemanal = skiActivities.filter((a) => a.category === "SKI – Renta Semanal");
  const servicios = skiActivities.filter((a) => a.category === "SKI – Servicios");

  const rows = [
    { key: "reporte", label: "Reporte de Andariveles y Pistas", href: "https://termaschillan.cl/informacion-centro-de-ski/" },
  ];

  return (
    <div className="pb-24">
      {/* Hero */}
      <div className="hero-h relative overflow-hidden w-full" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
        <img src="/images/fig-hero-centro-ski.jpg" alt="Centro de Ski" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/50" />
        <div className="hero-title absolute inset-0 flex items-center justify-center">
          <h2 className="font-playfair font-bold text-center drop-shadow-lg" style={{ fontSize: 40, lineHeight: 1, color: "white" }}>
            Centro de Ski
          </h2>
        </div>
        <div className="hero-volver absolute bottom-5 left-0 right-0 flex justify-center">
          <VolverButton onClick={onBack} />
        </div>
      </div>

      <div className="d-pt px-[30px] pt-[45px] pb-24 md:pb-12 mx-auto md:max-w-[860px]">
        {/* Intro (Figma) */}
        <p className="d-body" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, color: "#54432B", lineHeight: "21px" }}>
          {csOff || csText("Intro", "Ski con más de 35 km de pistas y opciones para todos los niveles. Vive una experiencia en un entorno natural privilegiado.")}
        </p>

        {/* Fuera de temporada (interruptor en ui-centro-ski): solo el aviso */}
        <div style={{ display: csOff || !csLoaded ? "none" : undefined }}>

        {/* Divisor dorado + nota del mesón (Figma) */}
        {csText("Nota mesón", "") && (
          <>
            <div className="mt-3" style={{ borderTop: "1px solid #DBA33B" }} />
            <div className="flex items-start gap-2 mt-2.5">
              <i className="fi-rs-calendar shrink-0" style={{ fontSize: 12, color: "#DBA33B", marginTop: 2 }} />
              <p className="text-[#9B9280] text-[12px]">{csText("Nota mesón", "")}</p>
            </div>
          </>
        )}

        <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46, marginBottom: 44 }} />

        {/* Clima (Figma: card 381×124 r24, gradiente, textos #86BA86) */}
        {weather ? (
          <div style={{ background: "linear-gradient(135deg, #215732 0%, #47835A 100%)", borderRadius: 24, height: 124, padding: "15px 18px 0" }}>
            <div className="flex items-start justify-between">
              <div>
                <p style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 14, lineHeight: "15px", color: "#86BA86" }} className="-mb-[2px]">{csText("Título clima", "Clima en Chillán")}</p>
                <p style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 48, lineHeight: "60px", height: 60, color: "#FFFBF3" }}>
                  {weather.temp}<span style={{ fontSize: 24, fontWeight: 400 }}>°c</span>
                </p>
              </div>
              <div className="flex items-center justify-center shrink-0" style={{ width: 59, height: 59, borderRadius: 12, background: "linear-gradient(135deg, #47835A 0%, #215732 100%)" }}>
                <i className={`${weatherIcon(weather.code)} text-white`} style={{ fontSize: 28 }} />
              </div>
            </div>
            <div className="-mt-[2px] mb-[7px]" style={{ borderTop: "1px solid #86BA86" }} />
            <div className="flex justify-between" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 14, lineHeight: "15px", color: "#86BA86" }}>
              <span>Sensación: {weather.feels}°C</span>
              <span>Humedad: {weather.humidity}%</span>
              <span>Viento: {weather.wind} km/h</span>
            </div>
          </div>
        ) : (
          <div className="animate-pulse" style={{ background: "#215732", height: 124, borderRadius: 24 }} />
        )}

        <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46 }} />

        {/* Botones compactos (Figma nov. 2026): Reporte y Mapa de Pistas → Nevados de Chillán */}
        <div className="flex flex-col items-center" style={{ gap: 45, marginTop: 44 }}>
          {[
            { label: csText("Reporte texto", "Reporte de Pistas y Andariveles"), href: csText("Reporte URL", "https://www.nevadosdechillan.com/reporte-montana") },
            { label: csText("Mapa texto", "Mapa de Pistas"), href: csText("Mapa URL", "") },
          ].filter(x => x.href).map(x => (
            <a
              key={x.label}
              href={x.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center text-center active:opacity-80"
              style={{ minHeight: 32, borderRadius: 25, padding: "0 31px", background: "linear-gradient(90deg, #215732 0%, #47835A 50%, #215732 100%)", color: "#FFFBF3", fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 500, fontSize: 20, lineHeight: 1.2 }}
            >
              {x.label}
            </a>
          ))}
        </div>
        </div>
      </div>
    </div>
  );
}

function ActivitySlider({ activities, catImage, notaRecepcion }: { activities: Activity[]; catImage: string; notaRecepcion?: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  function scroll(dir: "left" | "right") {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.querySelector<HTMLElement>("[data-card]")?.offsetWidth ?? 340;
    el.scrollBy({ left: dir === "right" ? cardWidth + 16 : -(cardWidth + 16), behavior: "smooth" });
  }

  return (
    <div className="relative">
      {/* Desktop arrows */}
      <button
        onClick={() => scroll("left")}
        className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white shadow-md border border-gray-100 items-center justify-center text-[#54432B] hover:bg-[#F3ECE4] transition-colors"
        aria-label="Anterior"
      >
        <i className="fi-ts-angle-left" style={{ fontSize: 16 }} />
      </button>
      <button
        onClick={() => scroll("right")}
        className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white shadow-md border border-gray-100 items-center justify-center text-[#54432B] hover:bg-[#F3ECE4] transition-colors"
        aria-label="Siguiente"
      >
        <i className="fi-ts-angle-right" style={{ fontSize: 16 }} />
      </button>

      <div
        ref={scrollRef}
        className="flex overflow-x-auto no-scrollbar gap-[47px] md:gap-4 px-[30px] md:px-[9%] pb-4 md:py-4"
        style={{ scrollSnapType: "x mandatory", scrollPaddingLeft: 30 }}
      >
        {activities.map((a) => (
          <div key={a.id} data-card>
            <ActivityCard activity={a} catImage={catImage} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ActividadesPage() {
  const [season, setSeason] = useState<"verano" | "invierno">("verano");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  // true si la categoría se abrió por deep link (?cat=) desde otra sección (p.ej. menú Ski):
  // en ese caso "Volver" debe regresar a la página anterior, no a la lista de actividades.
  const [openedFromLink, setOpenedFromLink] = useState(false);
  // Lee ?cat= sin useSearchParams (evita requerir un boundary de Suspense en el build)
  useEffect(() => {
    const cat = new URLSearchParams(window.location.search).get("cat");
    if (cat) {
      setSelectedCat(cat);
      setOpenedFromLink(true);
      if (cat === "Centro de Ski" || cat.startsWith("SKI")) setSeason("invierno");
    }
  }, []);
  const backFromCat = () => {
    if (openedFromLink) window.history.back();
    else setSelectedCat(null);
  };
  const [catImgMap, setCatImgMap] = useState<Record<string, string>>({});
  const [clubs, setClubs] = useState<Activity[]>([]);
  // Textos editables desde el admin (Páginas de Información → ui-actividades)
  const [ui, setUi] = useState<Record<string, { title: string; content: string }>>({});

  useEffect(() => {
    fetch("/api/actividades")
      .then((r) => r.json())
      .then((d) => setActivities(d.activities ?? []));
    fetch("/api/info-pages?page=ui-actividades")
      .then((r) => r.json())
      .then((d) => {
        const m: Record<string, { title: string; content: string }> = {};
        for (const b of (d.blocks ?? [])) m[b.title ?? b.block] = { title: b.title ?? "", content: b.content ?? "" };
        setUi(m);
      })
      .catch(() => {});
    fetch("/api/familia")
      .then((r) => r.json())
      .then((d) => {
        const rows = (d.programs ?? []).filter((p: { type: string }) => p.type === "club");
        setClubs(rows.map((p: { id: number; name: string; description: string | null; image: string | null }) => ({
          id: 100000 + p.id, season: "", category: "Niños", name: p.name, description: p.description, price: null, image: p.image,
        })));
      });
    fetch("/api/habitacion/info")
      .then((r) => r.json())
      .then((d) => {
        const allCats = [...CATEGORY_ORDER_VERANO, ...CATEGORY_ORDER_INVIERNO];
        const map: Record<string, string> = {};
        for (const item of (d.info ?? [])) {
          if (item.section?.startsWith("act_cat_")) {
            const cat = allCats.find(c => catKey(c) === item.section);
            if (cat) map[cat] = item.content;
          }
        }
        setCatImgMap(map);
      });
  }, []);

  const uiText = (key: string, fallback: string) => ui[key]?.content ?? fallback;
  // Interruptor (ui-actividades → "Aviso actividades no disponibles" activo):
  // las categorías muestran solo la descripción y el aviso, sin las cards de actividades.
  const actsOffMsg = uiText("Aviso actividades no disponibles", "");
  const actsOff = !!actsOffMsg;
  const getCatImg = (cat: string) => catImgMap[cat] ?? CAT_FALLBACKS[cat] ?? "/images/actividades.jpg";

  const CATEGORY_ORDER = season === "verano" ? CATEGORY_ORDER_VERANO : CATEGORY_ORDER_INVIERNO;

  const filtered = activities.filter((a) => a.season === season);
  const byCategory = filtered.reduce<Record<string, Activity[]>>((acc, a) => {
    if (!acc[a.category]) acc[a.category] = [];
    acc[a.category].push(a);
    return acc;
  }, {});

  const allCategories = season === "invierno"
    ? CATEGORY_ORDER_INVIERNO
    : [
        ...CATEGORY_ORDER_VERANO,
        ...Object.keys(byCategory).filter((c) => !CATEGORY_ORDER_VERANO.includes(c)),
      ];

  const catActivities = selectedCat ? (byCategory[selectedCat] ?? []) : [];
  const freeActs = catActivities.filter((a) => !a.price);
  const paidActs = catActivities.filter((a) => a.price);
  const isOtras = selectedCat === "Otras Actividades";

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      <div className={selectedCat ? "" : "pt-10 md:pt-14"}>

        {!selectedCat ? (
          /* ── Category list ── */
          <div className="flex flex-col">
          {/* Cuidado del Entorno — arriba del selector (Figma nov. 2026) */}
          <div className="px-[30px] md:pt-2 md:max-w-[860px] md:mx-auto w-full">
            <h2 className="d-h2 text-center" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B" }}>{uiText("Título Cuidado del Entorno", "Cuidado del Entorno")}</h2>
            <p className="d-body mt-3 md:mt-4" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B" }}>{uiText("Cuidado del Entorno", "Nos comprometemos a mantener el bosque en su estado natural y te pedimos que nos acompañes en ese cuidado:")}</p>
            <ul className="md:mt-4 flex flex-col md:gap-1" style={{ listStyle: "disc", paddingLeft: 24 }}>
              {uiText("Cuidado del Entorno — puntos", "Regresa siempre con tu basura al hotel.\nEvita fumar o encender fuego fuera de las áreas permitidas.\nDurante el verano el riesgo de incendios es muy alto. Tu precaución protege el entorno de todos.").split("\n").filter(Boolean).map((t, i) => (
                <li className="d-body" key={i} style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B" }}>{t}</li>
              ))}
            </ul>
            <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46 }} />
          </div>
          {/* Selector de Temporada (Figma: cápsula 382×50 r25, mitad activa con gradiente,
              texto Poltawski Bold 24 — activo #FFFBF3, inactivo #54432B) */}
          <div className="px-[30px] pt-[44px] md:pt-8 pb-3 bg-[#FFFBF3] flex justify-center">
            <div className="grid grid-cols-2 w-full" style={{ maxWidth: 382, height: 50, borderRadius: 25, backgroundColor: "#F3ECE4", overflow: "hidden" }}>
              {(["verano", "invierno"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => { setSeason(s); setSelectedCat(null); }}
                  className="transition-all"
                  style={{
                    fontFamily: "'Poltawski Nowy', Georgia, serif",
                    fontWeight: 700,
                    fontSize: 24,
                    // recto en el borde donde se une con el otro botón (Figma)
                    borderRadius: s === "verano" ? "25px 0 0 25px" : "0 25px 25px 0",
                    background: season === s ? "linear-gradient(90deg, #215732 0%, #47835A 53%, #215732 100%)" : "transparent",
                    color: season === s ? "#FFFBF3" : "#54432B",
                  }}
                >
                  {s === "verano" ? uiText("Verano", "Verano") : uiText("Invierno", "Invierno")}
                </button>
              ))}
            </div>
          </div>
          <div className="px-[30px] pt-[33px] pb-6 md:py-6 md:max-w-[860px] md:mx-auto w-full">
            <h1 className={`d-h1 font-playfair font-bold text-center ${uiText("Intro general", "") ? "mb-4" : "mb-[45px]"}`} style={{ fontSize: 40, lineHeight: "52px", color: '#54432B' }}>
              {uiText("Título", "Experiencias y Actividades")}
            </h1>
            {uiText("Intro general", "") && (
              <p className="d-body text-center mb-[45px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B" }}>
                {uiText("Intro general", "")}
              </p>
            )}
            {allCategories.length === 0 && activities.length === 0 && (
              <p className="text-[#9B9280] text-center py-10 text-[14px]">Cargando actividades…</p>
            )}
            {allCategories.length > 0 && (
              <div className="flex flex-col items-center gap-[45px] md:gap-[42px] pb-6">
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => { setOpenedFromLink(false); setSelectedCat(cat); window.scrollTo(0, 0); }}
                    className="relative w-full rounded-3xl overflow-hidden shadow-md active:scale-[0.98] transition-transform card-enter"
                    style={{ height: 114 }}
                  >
                    <img src={getCatImg(cat)} alt={cat} className="absolute inset-0 w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="font-playfair font-bold text-center" style={{ fontSize: 24, lineHeight: 1, color: 'white' }}>{cat}</span>
                    </div>
                  </button>
                ))}
                <VolverButton />
              </div>
            )}
          </div>
          </div>
        ) : selectedCat === "Centro de Ski" ? (
          <CentroDeSkiView onBack={backFromCat} skiActivities={activities.filter(a => a.season === "invierno" && a.category.startsWith("SKI –"))} />
        ) : (
          <div className="pb-24 md:pb-12">
            {/* Hero — full width */}
            <div className="hero-h relative overflow-hidden w-full" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
              <img
                src={getCatImg(selectedCat)}
                alt={selectedCat}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40" />
              {/* Category title centered */}
              <div className="hero-title absolute inset-0 flex items-center justify-center">
                <h2 className="font-playfair font-bold text-center drop-shadow-lg" style={{ fontSize: 40, lineHeight: 1.05, color: 'white', maxWidth: 340 }}>
                  {selectedCat}
                </h2>
              </div>
              {/* Volver button bottom center */}
              <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
                <VolverButton onClick={backFromCat} />
              </div>
            </div>

            <div className="md:pt-2 md:max-w-4xl md:mx-auto">
              {(actsOff || selectedCat !== "Otras Actividades") && (actsOff || CAT_INTROS[selectedCat] || ui[`Intro — ${selectedCat}`]) && (
                /* Figma móvil: intro 16/21 en y365 → filete dorado → nota 15 con calendario → filete 2px a 46 */
                <div className="px-[30px] pt-[45px] md:pt-4 md:mx-4">
                  <p className="d-body" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B" }}>{uiText(`Intro — ${selectedCat}`, CAT_INTROS[selectedCat] ?? "")}</p>
                  <div className="md:mt-3" style={{ borderTop: "1px solid #DBA33B" }} />
                  <div className="flex items-start gap-[9px] mt-[6px]">
                    <i className="fi-rs-calendar shrink-0" style={{ fontSize: 14, color: "#DBA33B", lineHeight: "20px" }} />
                    <p style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "20px", color: "#54432B" }}>{actsOffMsg || uiText("Nota mesón", "Conoce las actividades disponibles consultando en el mesón de experiencias.")}</p>
                  </div>
                  {!actsOff && <div style={{ borderTop: "2px solid #D7D2CB", marginTop: 46, marginBottom: 44 }} />}
                </div>
              )}
              {actsOff ? null : catActivities.length === 0 ? (
                <p className="text-[#9B9280] text-center py-10 text-[14px] px-4">Próximamente actividades disponibles</p>
              ) : isOtras ? (
                /* Figma "PWA- Otras Actividades": título 32 centrado → intro izq → divisor
                   dorado + nota mesón → cards; filete 2px entre las dos secciones */
                <>
                  {freeActs.length > 0 && (
                    <>
                      <h3 className="d-h2 font-playfair font-bold text-center px-4 mt-4" style={{ fontSize: 32, lineHeight: 1.1, color: '#54432B' }}>Actividades Gratuitas</h3>
                      <div className="px-5 pt-3 pb-2 mx-4">
                        <p className="text-[#3D2B1F] text-[14px] leading-relaxed">{uiText("Actividades Gratuitas", "Acceso a espacios deportivos y recreativos en las dependencias del hotel.")}</p>
                        <div className="mt-3" style={{ borderTop: "1px solid #DBA33B" }} />
                        <div className="flex items-start gap-2 mt-2.5">
                          <i className="fi-rs-calendar shrink-0" style={{ fontSize: 12, color: "#DBA33B", marginTop: 2 }} />
                          <p className="text-[#9B9280] text-[12px]">{uiText("Nota mesón", "Conoce las actividades disponibles consultando en el mesón de experiencias.")}</p>
                        </div>
                      </div>
                      <ActivitySlider activities={freeActs} catImage={getCatImg(selectedCat)} notaRecepcion={uiText("Nota recepción card", "Para más información, acércate al mesón de recepción")} />
                    </>
                  )}
                  {paidActs.length > 0 && (
                    <>
                      <div className="d-rule mx-8 mt-8 mb-8" style={{ borderTop: "2px solid #D7D2CB" }} />
                      <h3 className="d-h2 font-playfair font-bold text-center px-4" style={{ fontSize: 32, lineHeight: 1.1, color: '#54432B' }}>Actividades con Costo Extra</h3>
                      <div className="px-5 pt-3 pb-2 mx-4">
                        <p className="text-[#3D2B1F] text-[14px] leading-relaxed">{uiText("Actividades con Costo Extra", "Experiencias para explorar el entorno.")}</p>
                        <div className="mt-3" style={{ borderTop: "1px solid #DBA33B" }} />
                        <div className="flex items-start gap-2 mt-2.5">
                          <i className="fi-rs-calendar shrink-0" style={{ fontSize: 12, color: "#DBA33B", marginTop: 2 }} />
                          <p className="text-[#9B9280] text-[12px]">{uiText("Nota mesón", "Conoce las actividades disponibles consultando en el mesón de experiencias.")}</p>
                        </div>
                      </div>
                      <ActivitySlider activities={paidActs} catImage={getCatImg(selectedCat)} notaRecepcion={uiText("Nota recepción card", "Para más información, acércate al mesón de recepción")} />
                    </>
                  )}
                </>
              ) : selectedCat === "Niños" ? (
                <>
                  {catActivities.length > 0 && (
                    <>
                      <h3 className="d-h2 font-playfair font-bold text-center px-4 mt-4 mb-1" style={{ fontSize: 32, lineHeight: 1, color: '#54432B' }}>{uiText("Título Niños temporada", "Actividades de Temporada")}</h3>
                      <ActivitySlider activities={catActivities} catImage={getCatImg(selectedCat)} notaRecepcion={uiText("Nota recepción card", "Para más información, acércate al mesón de recepción")} />
                    </>
                  )}
                  {clubs.length > 0 && (
                    <>
                      <h3 className="d-h2 font-playfair font-bold text-center px-4 mt-4 mb-1" style={{ fontSize: 32, lineHeight: 1, color: '#54432B' }}>{uiText("Título Niños clubs", "Actividades")}</h3>
                      <ActivitySlider activities={clubs} catImage={getCatImg(selectedCat)} notaRecepcion={uiText("Nota recepción card", "Para más información, acércate al mesón de recepción")} />
                    </>
                  )}
                </>
              ) : (
                <ActivitySlider activities={catActivities} catImage={getCatImg(selectedCat)} notaRecepcion={uiText("Nota recepción card", "Para más información, acércate al mesón de recepción")} />
              )}
            </div>

            {/* Nota full day: en el Figma solo existe en Caminatas y Trekking */}
            {!actsOff && selectedCat === "Caminatas y Trekking" && (
              <div className="px-5 mt-6 mb-8 text-center">
                <p style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 700, fontSize: 16, lineHeight: 1, color: '#DB7C59', textAlign: 'center' }}>
                  {uiText("Nota full day", "Las actividades full day son operadas por proveedor externo y tienen costo adicional.")}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
