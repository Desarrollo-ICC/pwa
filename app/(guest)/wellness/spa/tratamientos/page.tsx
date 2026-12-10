"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { useUiTexts } from "@/components/useUiTexts";

interface SpaService { id: number; category: string; name: string; description: string | null; duration: string | null; price: string | null; }
interface Schedule { venue: string; hours: string; }

const CATEGORY_ORDER = ["Masajes y Terapias", "Masajes y terapias", "Rituales de Renovación", "Rituales de Renovación Corporal", "Faciales y Jacuzzi", "Tratamientos Faciales y Jacuzzi", "Peluquería y Manicure", "Circuitos de Agua"];

export default function SpaTratamientosPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState("");
  const [services, setServices] = useState<SpaService[]>([]);
  const uiText = useUiTexts("ui-tratamientos");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [heroImg, setHeroImg] = useState<string | null>(null);
  const [reglamento, setReglamento] = useState("");
  const [reglamentoOpen, setReglamentoOpen] = useState(false);

  const categories = Array.from(new Set(services.map(s => s.category)))
    .sort((a, b) => {
      const ai = CATEGORY_ORDER.indexOf(a);
      const bi = CATEGORY_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });

  useEffect(() => {
    if (categories.length > 0 && !activeCategory) setActiveCategory(categories[0]);
  }, [categories.join()]);

  useEffect(() => {
    fetch("/api/spa/services").then(r => r.json()).then(d => setServices(d.services ?? []));
    fetch("/api/spa/reglamento").then(r => r.json()).then(d => setReglamento(d.reglamento ?? ""));
    fetch("/api/spa/schedules").then(r => r.json()).then(d => setSchedules(d.schedules ?? []));
    fetch("/api/familia").then(r => r.json()).then(d => {
      const hero = (d.programs ?? []).find((p: { type: string; image: string | null }) => p.type === "hero_spa");
      setHeroImg(hero?.image ?? "/images/spa.jpg");
    }).catch(() => setHeroImg("/images/spa.jpg"));
  }, []);

  const filtered = services.filter(s => s.category === activeCategory);

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      {/* Barra Superior Wellness — bajo el header, sobre el hero (Figma) */}
      <div className="bg-[#215732] sticky top-[85px] md:top-[85px] z-40" style={{ minHeight: 56, boxShadow: "0 2px 8px rgba(0,0,0,0.12)" }}>
        <div className="flex items-center gap-[10px] h-[56px] md:h-auto overflow-x-auto no-scrollbar px-[30px] md:py-3 md:justify-center">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 subtab w-[105px] h-[43px] md:w-auto rounded-[6px] px-1 text-[15px] leading-[18px] text-[#FFFBF3] text-center transition-all ${activeCategory === cat ? "subtab-on font-medium" : "font-normal"}`}
              style={{ background: activeCategory === cat ? "linear-gradient(180deg, #215732 0%, #47835A 50%, #215732 100%)" : undefined }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Hero */}
      <div className="hero-h hero-h-chips relative overflow-hidden shadow-lg bg-[#22382D]" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
        <HeroImage src={heroImg} alt="Menú de Tratamientos" />
        <div className="absolute inset-0 bg-black/40" />
        <div className="hero-title absolute inset-0 flex items-center justify-center">
          <h1 className="text-white font-bold text-center drop-shadow-lg" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1.05, maxWidth: 340 }}>{uiText("Título", "Menú de Tratamientos")}</h1>
        </div>
        <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
          <VolverButton />
        </div>
      </div>

      {/* Contenido */}
      <div className="px-[30px] pb-24 md:pb-12 flex flex-col md:max-w-[860px] md:mx-auto" style={{ paddingTop: 45, gap: 20 }}>
        {/* Título sección */}
        <h2 className="d-h2 text-center" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B" }}>{activeCategory}</h2>

        {/* Servicios */}
        {filtered.length > 0 ? filtered.map(service => (
          <TreatmentCard key={service.id} service={service} />
        )) : (
          <p className="text-[#9B9280] text-center py-8 text-[14px]">Cargando servicios...</p>
        )}

        {/* Reglamento */}
        {reglamento && (
          <div className="mt-4 bg-[#F3ECE4] rounded-2xl border border-[#EDE6D8] overflow-hidden">
            <button
              onClick={() => setReglamentoOpen(o => !o)}
              className="w-full flex items-center justify-between px-4 py-3 text-left"
            >
              <span className="font-playfair font-bold text-[#3D2B1F] text-[18px]">{uiText("Título reglamento", "Reglamento de Seguridad e Higiene")}</span>
              <i className={`fi-rs-angle-${reglamentoOpen ? "up" : "down"} text-[#3D2B1F]`} style={{ fontSize: 14 }} />
            </button>
            {reglamentoOpen && (
              <div className="px-4 pb-4 border-t border-[#EDE6D8]">
                {reglamento.split("\n").map((line, i) => (
                  line.trim() ? (
                    <p key={i} className="text-[#3D2B1F] text-[13px] leading-relaxed mt-2">{line}</p>
                  ) : <div key={i} className="mt-1" />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

// Card de tratamiento (Figma nov. 2026: sin desplegable — bg #F3ECE4 r12, título Poltawski Bold 20,
// desc Cooper Hewitt 16, y una fila por variante: reloj dorado + duración (izq) | precio dorado (der),
// separadas por filetes #D7D2CB). "30 min - 50 min" / "$30.000 - $50.000" → dos filas.
function TreatmentCard({ service }: { service: SpaService }) {
  const split = (v: string | null) => (v ?? "").split(/\s+[-–—]\s+/).map(x => x.trim()).filter(Boolean);
  const durations = split(service.duration);
  const prices = split(service.price);
  const n = Math.max(durations.length, prices.length);
  const rows = Array.from({ length: n }, (_, i) => ({
    duration: durations[i] ?? (durations.length === 1 ? durations[0] : ""),
    price: prices[i] ?? (prices.length === 1 ? prices[0] : ""),
  }));
  const txt = { fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "20px" };
  return (
    <div className="shadow-sm" style={{ backgroundColor: "#F3ECE4", borderRadius: 12, padding: "8px 15px 2px" }}>
      <h3 className="d-label" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B" }}>
        {service.name}
      </h3>
      {service.description && (
        <p className="d-body mt-[5px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B", minHeight: 63 }}>
          {service.description}
        </p>
      )}
      <div>
        {rows.map((r, i) => (
          <div key={i} className="flex items-center justify-between gap-3" style={{ borderTop: "1px solid #D7D2CB", padding: "6px 0 5px" }}>
            <span className="flex items-center gap-[6px]">
              {r.duration && <i className="fi-rs-clock-three" style={{ fontSize: 14, color: "#DBA33B", lineHeight: 1 }} />}
              <span style={{ ...txt, color: "#54432B" }}>{r.duration}</span>
            </span>
            <span style={{ ...txt, color: "#DBA33B" }}>{r.price}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
