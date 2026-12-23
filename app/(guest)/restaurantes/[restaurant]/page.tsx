"use client";
import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { useUiTexts } from "@/components/useUiTexts";
import { ChevronRight } from "lucide-react";
import { RESTAURANTS, slugifyCat } from "../config";

interface Item { id: number; category: string; subcategory: string | null; name: string; description: string | null; price: string | null; }
interface Schedule { id: number; info: string; }

export default function RestaurantPage({ params }: { params: Promise<{ restaurant: string }> }) {
  const { restaurant } = use(params);
  const router = useRouter();
  const cfg = RESTAURANTS[restaurant];
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const uiText = useUiTexts("ui-restaurantes");

  useEffect(() => {
    if (!cfg) return;
    fetch(`/api/restaurantes/${cfg.apiKey}`).then(r => r.json()).then(d => { setItems(d.items ?? []); setLoaded(true); }).catch(() => setLoaded(true));
    fetch(`/api/restaurantes/schedules?restaurant=${cfg.apiKey}`).then(r => r.json()).then(d => setSchedules(d.schedules ?? []));
  }, [cfg]);

  if (!cfg) return null;

  const FOOD = cfg.food ?? [];
  const foodSlugs = new Set(FOOD.map(slugifyCat));
  const menuCats = Array.from(new Set(items.filter(i => !foodSlugs.has(slugifyCat(i.category))).map(i => i.category)));
  const intro = uiText(`Intro — ${restaurant}`, "");
  const rule = <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46, marginBottom: 44 }} />;
  const h2 = { fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B", textAlign: "center" as const };
  const rowLink = (label: string, href: string) => (
    <Link
      key={href}
      href={href}
      className="d-row flex justify-between items-center px-4 rounded-[12px] bg-[#F3ECE4] shadow-sm active:opacity-80"
      style={{ height: 50 }}
    >
      <span className="d-row-label md:pt-1 md:leading-[36px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }}>{label}</span>
      <ChevronRight size={18} className="text-[#D7D2CB] shrink-0" />
    </Link>
  );

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      {/* Hero — logo del restaurante en vez del título (Figma nov. 2026) */}
      <div className={`hero-h ${restaurant === "muffin" ? "hero-tall" : ""} relative overflow-hidden shadow-lg`} style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
        <HeroImage src={cfg.image} alt={cfg.label} />
        <div className="absolute inset-0 bg-black/40" />
        <div className="hero-logo absolute inset-0 flex items-center justify-center px-8" style={{ paddingBottom: 30 }}>
          <h1 className="sr-only">{cfg.label}</h1>
          <img src={cfg.logo} alt={cfg.label} className="md:hidden" style={{ width: cfg.logoWidth, maxWidth: "100%", filter: "brightness(0) invert(1)" }} />
          <img src={cfg.logo} alt="" aria-hidden className="hidden md:block" style={{ width: cfg.logoWidthDesktop, maxWidth: "100%", filter: "brightness(0) invert(1)" }} />
        </div>
        <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
          <VolverButton />
        </div>
      </div>

      <div className="d-pt px-[30px] pb-24 md:pb-12 md:max-w-[860px] md:mx-auto" style={{ paddingTop: 45 }}>
        {/* Encabezado / descripción */}
        {intro && (
          <p className="d-body whitespace-pre-line" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: 1.3, color: "#54432B" }}>{intro}</p>
        )}

        {/* Horarios de Atención */}
        {schedules.length > 0 && (
          <>
            {intro && rule}
            <h2 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, color: "#54432B" }} className="d-label mb-3 md:mb-0 md:!leading-[40px]">
              {uiText("Título horarios", "Horarios de Atención:")}
            </h2>
            {schedules.map(s => {
              const info = s.info.trim();
              const p = { fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: 1.35, color: "#54432B" };
              if (/^[^:]{2,30}:$/.test(info)) return <p key={s.id} className={`d-body ${schedules[0]?.id === s.id ? "" : "mt-[22px] md:mt-[23px]"}`} style={{ ...p, fontWeight: 700 }}>{info}</p>;
              // "Horario General: de 12:00 a 24:00" → etiqueta en negrita (Figma)
              const m = info.match(/^(Horario[^:]*:)\s*(.+)$/i);
              return m
                ? <p key={s.id} className="d-body" style={p}><strong>{m[1]}</strong> {m[2]}</p>
                : <p key={s.id} className="d-body" style={p}>{info}</p>;
            })}
          </>
        )}

        {/* Comida → accesos fijos (Arboleda: Buffet y Carta) */}
        {FOOD.length > 0 && (
          <>
            {rule}
            <h2 style={h2} className="d-h2 mb-5">{uiText(`Título comida — ${restaurant}`, "Comida")}</h2>
            <div className="flex flex-col gap-5">
              {FOOD.map(f => rowLink(uiText(`${f} — nombre del botón`, f), `/restaurantes/${restaurant}/${slugifyCat(f)}`))}
            </div>
          </>
        )}

        {/* Carta única → se muestra en la misma página (Figma: Muffin Café), sin desplegables */}
        {menuCats.length === 1 && (
          <>
            {rule}
            <h2 style={h2} className="d-h2 mb-5 max-md:-mt-[2px]">{uiText(`Título carta — ${restaurant}`, cfg.menuHeading)}</h2>
            <div className="flex flex-col" style={{ gap: 20 }}>
              {Object.entries(
                items.filter(i => i.category === menuCats[0]).reduce<Record<string, Item[]>>((acc, item) => {
                  (acc[item.subcategory ?? "General"] ??= []).push(item);
                  return acc;
                }, {})
              ).map(([sub, subItems]) => (
                <MenuGroupCard key={sub} title={sub} items={subItems} />
              ))}
            </div>
          </>
        )}

        {/* Varias cartas → accesos (Figma: Arboleda, La Grieta) */}
        {menuCats.length > 1 && (
          <>
            {rule}
            <h2 style={h2} className="d-h2 mb-5">{uiText(`Título carta — ${restaurant}`, cfg.menuHeading)}</h2>
            <div className="flex flex-col gap-5">
              {menuCats.map(cat => rowLink(cat, `/restaurantes/${restaurant}/${slugifyCat(cat)}`))}
            </div>
          </>
        )}

        {items.length === 0 && !loaded && <p className="text-[#9B9280] text-center py-8 text-[14px]">Cargando menú...</p>}
      </div>

      <BottomNav />
    </div>
  );
}

// Grupo de carta (Figma nov. 2026: lista abierta, sin desplegable; filas de 30px)
function MenuGroupCard({ title, items }: { title: string; items: Item[] }) {
  return (
    <div className={`d-card bg-[#F3ECE4] rounded-[12px] shadow-sm px-[15px] pt-2 md:pt-[11px] flex flex-col ${items.length === 5 ? "max-md:pb-[5px]" : "max-md:pb-[3px]"}`}>
      <h3 className="d-label md:!leading-[31px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B", marginBottom: 6 }}>{title}</h3>
      {(
        <div className="flex flex-col">
          {items.map(item => (
            <div key={item.id} className="d-list-row flex justify-between items-center gap-3 min-h-[30px] pt-[5px] pb-1" style={{ borderTop: "1px solid #D7D2CB" }}>
              <div className="flex-1">
                <p style={{ fontFamily: "Cooper Hewitt, sans-serif", fontSize: 15, lineHeight: "20px", color: "#54432B" }}>{item.name}</p>
                {item.description && <p className="text-[#9B9280] text-[12px] mt-0.5">{item.description}</p>}
              </div>
              {item.price && <span className="shrink-0" style={{ fontFamily: "Cooper Hewitt, sans-serif", fontWeight: 400, fontSize: 15, lineHeight: "20px", color: "#DBA33B" }}>{item.price}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
