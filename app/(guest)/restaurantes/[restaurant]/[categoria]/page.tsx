"use client";
import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { useUiTexts } from "@/components/useUiTexts";
import { RESTAURANTS, slugifyCat } from "../../config";

interface Item { id: number; category: string; subcategory: string | null; name: string; description: string | null; price: string | null; }

export default function RestaurantCategoryPage({ params }: { params: Promise<{ restaurant: string; categoria: string }> }) {
  const { restaurant, categoria } = use(params);
  const router = useRouter();
  const cfg = RESTAURANTS[restaurant];
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSub, setActiveSub] = useState<string | null>(null);
  const uiText = useUiTexts("ui-restaurantes");
  // Buffet (Arboleda): temáticas del día = bloques "card" activos de ui-arboleda-buffet
  const isBuffet = categoria === "buffet" && (cfg?.food ?? []).some(f => slugifyCat(f) === "buffet");
  const [buffet, setBuffet] = useState<{ title: string; themes: { id: number; title: string; image: string | null }[] } | null>(null);

  useEffect(() => {
    if (!isBuffet) return;
    fetch(`/api/info-pages?page=ui-${restaurant}-buffet`)
      .then(r => r.json())
      .then(d => {
        const blocks: { id: number; block: string; title: string | null; content: string | null; image: string | null }[] = d.blocks ?? [];
        setBuffet({
          title: blocks.find(b => b.block === "text" && b.title === "Título")?.content || "Temática de Hoy",
          themes: blocks.filter(b => b.block === "card").map(b => ({ id: b.id, title: b.title ?? "", image: b.image })),
        });
      })
      .catch(() => setBuffet({ title: "Temática de Hoy", themes: [] }));
  }, [isBuffet, restaurant]);

  useEffect(() => {
    if (!cfg) return;
    fetch(`/api/restaurantes/${cfg.apiKey}`)
      .then(r => r.json())
      .then(d => { setItems(d.items ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [cfg]);

  if (!cfg) return null;

  const catItems = items.filter(i => slugifyCat(i.category) === categoria);
  // Accesos fijos (Buffet / Carta): el título existe aunque no haya ítems activos
  const fixed = (cfg.food ?? []).find(f => slugifyCat(f) === categoria);
  const categoryName = catItems[0]?.category ?? (fixed ? uiText(`${fixed} — nombre del botón`, fixed) : "");
  const unavailable = (text: string) => (
    <div>
      <h2 className="d-h2 md:text-center" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: 1.2, color: "#54432B" }}>{uiText("No disponible — título", "No Disponible")}</h2>
      <p className="mt-4 md:mt-5" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: 1.3, color: "#54432B" }}>{text}</p>
    </div>
  );

  const bySub = catItems.reduce<Record<string, Item[]>>((acc, item) => {
    const key = item.subcategory ?? "General";
    (acc[key] ??= []).push(item);
    return acc;
  }, {});

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      {/* Barra Superior de subcategorías — bajo el header, sobre el hero.
          Figma: solo en cartas tipo card (Coctelería, Comida); Vinos/Destilados/Otras Bebidas no la llevan. */}
      {Object.keys(bySub).length > 1 && catItems.some(i => i.description) && (
        <div className="bg-[#215732] sticky top-[85px] md:top-[85px] z-40" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>
          <div className="flex items-center gap-[10px] h-[56px] md:h-[65px] overflow-x-auto no-scrollbar px-[30px] md:justify-center">
            {Object.keys(bySub).map(sub => (
              <button
                key={sub}
                onClick={() => { setActiveSub(sub); document.getElementById(`sub-${slugifyCat(sub)}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                className={`subtab shrink-0 w-[105px] h-[43px] md:w-[120px] rounded-[6px] px-1 text-[15px] leading-[18px] text-[#FFFBF3] text-center transition-all ${activeSub === sub ? "subtab-on font-medium" : "font-normal"}`}
                style={{ background: activeSub === sub ? "linear-gradient(180deg, #215732 0%, #47835A 50%, #215732 100%)" : undefined }}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hero */}
      <div className={`hero-h ${Object.keys(bySub).length > 1 && catItems.some(i => i.description) ? "hero-h-chips" : restaurant === "arboleda" && categoria === "vinos" ? "hero-h-wide" : ""} relative overflow-hidden shadow-lg`} style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
        <HeroImage src={cfg.image} alt={categoryName} />
        <div className="absolute inset-0 bg-black/40" />
        <div className="hero-title absolute inset-0 flex items-center justify-center px-6" style={{ "--hero-dy": `${HERO_DY[`${restaurant}/${categoria}`] ?? 0}px` } as React.CSSProperties}>
          <h1 className="text-white font-bold text-center drop-shadow-lg" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1.05, maxWidth: 340 }}>
            {HERO_TITLE[`${restaurant}/${categoria}`] ?? (categoryName || " ")}
          </h1>
        </div>
        <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
          <VolverButton />
        </div>
      </div>

      <div className="d-pt px-[30px] pb-24 md:pb-12 flex flex-col gap-5 md:gap-[50px] md:max-w-[860px] md:mx-auto" style={{ paddingTop: 45 }}>
        {loading && !isBuffet && <p className="text-[#9B9280] text-center py-8 text-[14px]">Cargando…</p>}
        {/* Buffet: temática del día o "No Disponible" */}
        {isBuffet && buffet && (buffet.themes.length > 0 ? (
          <>
            <h2 className="d-h2 text-center md:-mb-[30px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B" }}>{buffet.title}</h2>
            {buffet.themes.map(t => (
              <div key={t.id} className="d-card md:!rounded-[10px] overflow-hidden bg-[#F3ECE4] shadow-md" style={{ borderRadius: 24 }}>
                {t.image && <img src={t.image} alt={t.title} className="w-full object-cover h-[245px] md:h-[420px]" />}
                <p className="d-row-label md:!px-[15px] md:!pt-[14px] md:!pb-[10px] md:!leading-[36px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 24, lineHeight: "31px", color: "#3F2012", padding: "9px 21px 16px" }}>{t.title}</p>
              </div>
            ))}
          </>
        ) : unavailable(uiText("Buffet — texto no disponible", "El Buffet no se encuentra disponible. Consulta la carta del restaurant.")))}
        {!isBuffet && !loading && catItems.length === 0 && (
          fixed
            ? unavailable(uiText(`${fixed} — texto no disponible`, "La carta no se encuentra disponible."))
            : <p className="text-[#9B9280] text-center py-8 text-[14px]">Sin ítems en esta carta.</p>
        )}
        {Object.entries(bySub).map(([sub, subItems], subIdx) => {
          // Figma: ítems con descripción (coctelería, licores, comida) → cards desplegables;
          // listas simples (vinos, destilados) → filas nombre/precio dorado
          const cardStyle = subItems.some(i => i.description);
          return (
            <div key={sub} id={`sub-${slugifyCat(sub)}`} className={subIdx > 0 && cardStyle ? "md:mt-[51px]" : ""} style={{ scrollMarginTop: 150 }}>
              {/* Filete entre subcategorías (Ajustes 11.08) */}
              {subIdx > 0 && cardStyle && <div className="mt-[26px] mb-[44px] md:hidden" style={{ borderTop: "2px solid #D7D2CB" }} />}
              {cardStyle ? (
                <>
                  {(sub !== "General" || Object.keys(bySub).length > 1) && <h3 className="d-h1 md:!mb-[30px] md:!mt-0 font-playfair font-bold text-[#54432B] text-[32px] leading-[42px] text-center mb-5">{sub}</h3>}
                  <div className={`flex flex-col gap-5 ${categoria === "carta" ? "md:gap-[50px]" : "md:gap-[30px]"}`}>
                    {subItems.map(item => <DrinkCard key={item.id} item={item} tight={categoria === "carta"} />)}
                  </div>
                </>
              ) : (
                /* Figma: el título (Pisco, Whisky…) va DENTRO de la card, alineado a la izquierda */
                <div className="d-card bg-[#F3ECE4] rounded-[12px] shadow-sm px-[15px] pt-2 md:pt-[11px] flex flex-col">
                  <h3 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B", marginBottom: 9 }} className="d-label md:!leading-[31px] md:!mb-[6px]">{sub}</h3>
                  <div className="flex flex-col">
                    {subItems.map(item => (
                      <div key={item.id} className="d-list-row flex justify-between items-center gap-3 min-h-[30px] pt-1 pb-[5px]" style={{ borderTop: "1px solid #D7D2CB" }}>
                        <p className="flex-1" style={{ fontFamily: "Cooper Hewitt, sans-serif", fontSize: 15, lineHeight: "20px", color: "#54432B" }}>{item.name}</p>
                        {item.price && (
                          <span className="shrink-0" style={{ fontFamily: "Cooper Hewitt, sans-serif", fontWeight: 400, fontSize: 15, lineHeight: "20px", color: "#DBA33B" }}>{item.price}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <BottomNav />
    </div>
  );
}

// Card de trago/plato (Figma nov. 2026: sin desplegable — bg #F3ECE4 r12, título Poltawski Bold 20,
// descripción Cooper Hewitt 16, filete #D7D2CB y precio dorado 15 alineado a la derecha)
// `tight`: la Carta de escritorio del Figma usa cards de 150 (3px menos) separadas por 50
// Cabecera móvil según Figma: La Grieta titula "Licores" la carta de destilados; algunos títulos van 4px más arriba
const HERO_TITLE: Record<string, string> = { "la-grieta/destilados-y-licores": "Licores" };
const HERO_DY: Record<string, number> = { "la-grieta/destilados-y-licores": -4, "arboleda/otras-bebidas": -4, "arboleda/buffet": -4, "arboleda/carta": -4 };

function DrinkCard({ item, tight }: { item: Item; tight?: boolean }) {
  return (
    <div className={`shadow-sm md:!pt-[9px] ${tight ? "md:!pb-[6px]" : ""}`} style={{ backgroundColor: "#F3ECE4", borderRadius: 12, padding: "8px 15px 7px" }}>
      <h4 className="d-label md:!leading-[28px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B" }}>{item.name}</h4>
      {item.description && (
        <p className={`d-body mt-[5px] md:mt-2 md:!min-h-[46px] ${tight ? "md:-mb-[2px]" : ""}`} style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B", minHeight: 42 }}>
          {item.description}
          {/* Figma: la descripción reserva siempre una línea en blanco antes del filete */}
          <br />&nbsp;
        </p>
      )}
      {item.price && (
        <>
          <div style={{ borderTop: "1px solid #D7D2CB" }} />
          <p className="text-right mt-[7px] md:mt-[9px] md:!leading-[22px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "20px", color: "#DBA33B" }}>{item.price}</p>
        </>
      )}
    </div>
  );
}
