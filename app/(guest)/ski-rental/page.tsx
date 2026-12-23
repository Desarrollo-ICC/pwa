"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { useUiTexts } from "@/components/useUiTexts";

interface Activity { id: number; season: string; category: string; name: string; price: string | null; }

// Ski Rental — sección propia (feedback DSÑ 06-08, Figma: PWA- Ski Rental).
// Los precios viven en `activities` (categorías SKI –) y se editan desde el admin de Actividades.
const GROUPS: { cat: string; title: string }[] = [
  { cat: "SKI – Renta por Día", title: "Renta por Día" },
  { cat: "SKI – Renta Semanal", title: "Renta por Semana" },
  { cat: "SKI – Servicios", title: "Servicios" },
];

const INTRO =
  "Para que disfrute al máximo su experiencia en la montaña, ponemos a su disposición nuestro servicio de Ski Rental, desde las 8:30 hasta las 18:00 hrs.\n\nReserve su equipo con anticipación, idealmente el día previo a su uso, para asegurar tallas, modelos y accesorios requeridos.";

export default function SkiRentalPage() {
  const router = useRouter();
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const uiText = useUiTexts("ui-ski-rental");

  useEffect(() => {
    fetch("/api/actividades")
      .then(r => r.json())
      .then(d => { setItems((d.activities ?? []).filter((a: Activity) => a.category.startsWith("SKI –"))); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  // Aviso del Figma: interruptor activo en el admin, o no queda ningún ítem de arriendo habilitado
  const offMsg = uiText("Aviso fuera de temporada", "") || (!loading && items.length === 0 ? "Servicio disponible sólo en temporada de ski." : "");

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      {/* Hero */}
      <div className="hero-h relative overflow-hidden shadow-lg bg-[#22382D]" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
        <HeroImage src="/images/fig-hero-ski-rental.jpg" alt="Ski Rental" />
        <div className="absolute inset-0 bg-black/40" />
        <div className="hero-title absolute inset-0 flex items-center justify-center px-6" style={{ "--hero-dy": "-4px" } as React.CSSProperties}>
          <h1 className="text-white font-bold text-center drop-shadow-lg" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontSize: 40, lineHeight: 1.05 }}>{uiText("Título", "Ski Rental")}</h1>
        </div>
        <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
          <VolverButton />
        </div>
      </div>

      <div className="d-pt px-[30px] pt-[45px] pb-24 md:pb-12 md:max-w-[860px] md:mx-auto flex flex-col gap-5 md:gap-6">
        {(loading || !uiText.loaded) && <p className="text-[#9B9280] text-center py-10 text-[14px]">Cargando…</p>}
        {/* Fuera de temporada (interruptor en ui-ski-rental) */}
        {!loading && uiText.loaded && offMsg && (
          <p className="d-body" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: 1.4, color: "#54432B" }}>{offMsg}</p>
        )}
        {!loading && uiText.loaded && !offMsg && (
          <>
            {/* Intro (Figma) */}
            <p className="d-body whitespace-pre-line" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B" }}>
              {uiText("Intro", INTRO)}
            </p>
            {/* Filete + advertencia del dólar (Figma) */}
            <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 26, marginBottom: 24 }} />
            {/* Advertencia opcional: vacía por defecto (ajuste nov. 2026); editable en ui-ski-rental */}
            {uiText("Advertencia", "") && (
              <p style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 700, fontSize: 16, color: "#C66E4E" }}>
                {uiText("Advertencia", "")}
              </p>
            )}
          </>
        )}
        {!loading && uiText.loaded && !offMsg && GROUPS.map(g => {
          const rows = items.filter(i => i.category === g.cat);
          if (!rows.length) return null;
          return <RentalGroupCard key={g.cat} title={uiText(`Título — ${g.cat}`, g.title)} rows={rows} />;
        })}
      </div>

      <BottomNav />
    </div>
  );
}

// Grupo de precios (Figma nov. 2026: card abierta — título Poltawski Bold 20, filas de 30px con filete,
// "Equipo Completo / Ski / Snow …" en dos líneas con el precio dorado en la primera)
function RentalGroupCard({ title, rows }: { title: string; rows: Activity[] }) {
  const txt = { fontFamily: "Cooper Hewitt, sans-serif", fontSize: 15, lineHeight: "30px" };
  return (
    <div className="d-card bg-[#F3ECE4] rounded-[12px] shadow-sm px-[15px] pt-2 pb-[3px] flex flex-col">
      <h3 className="d-label" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B", marginBottom: 6 }}>{title}</h3>
      {rows.map(r => {
        const m = r.name.match(/^(.+?)\s+(Ski \/ Snow.*)$/i);
        return (
          <div key={r.id} className="flex justify-between items-start gap-3" style={{ boxShadow: "inset 0 1px 0 #D7D2CB" }}>
            <p className="relative top-[3px] md:top-0" style={{ ...txt, color: "#54432B" }}>{m ? <>{m[1]}<br />{m[2]}</> : r.name}</p>
            {r.price && <span className="relative top-[3px] md:top-0 shrink-0" style={{ ...txt, color: "#DBA33B" }}>{r.price}</span>}
          </div>
        );
      })}
    </div>
  );
}
