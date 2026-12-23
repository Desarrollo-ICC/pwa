"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";
import HeroImage from "@/components/HeroImage";
import { useUiTexts } from "@/components/useUiTexts";

interface GymClass { id: number; name: string; description: string | null; price: string | null; schedule: string | null; }

export default function GimnasioPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [classesLoaded, setClassesLoaded] = useState(false);
  const uiText = useUiTexts("ui-gimnasio");
  const [heroImg, setHeroImg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/gym/classes").then(r => r.json()).then(d => { setClasses(d.classes ?? []); setClassesLoaded(true); }).catch(() => setClassesLoaded(true));
    fetch("/api/familia").then(r => r.json()).then(d => {
      const hero = (d.programs ?? []).find((p: { type: string; image: string | null }) => p.type === "hero_gimnasio");
      setHeroImg(hero?.image ?? "/images/gimnasio.jpg");
    }).catch(() => setHeroImg("/images/gimnasio.jpg"));
  }, []);

  // Aviso del Figma: interruptor activo en el admin, o no queda ninguna clase habilitada
  const noClasses = uiText("Aviso sin actividades", "") || (classesLoaded && classes.length === 0 ? "No hay Actividades Disponibles" : "");

  return (
    <div className="min-h-svh bg-[#FFFBF3]">
      <div>
        <div className="hero-h relative overflow-hidden shadow-lg bg-[#22382D]" style={{ borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }}>
          <HeroImage src={heroImg} alt="Gimnasio" />
          <div className="absolute inset-0 bg-black/40" />
          <div className="hero-title absolute inset-0 flex items-center justify-center" style={{ "--hero-dy": "-4px" } as React.CSSProperties}>
            <h1 className="font-playfair text-white font-bold text-center drop-shadow-lg" style={{ fontSize: 40, lineHeight: 1 }}>{uiText("Título", "Gimnasio")}</h1>
          </div>
          <div className="hero-volver absolute bottom-6 left-0 right-0 flex justify-center">
            <VolverButton />
          </div>
        </div>

        <div className="px-[30px] pb-24 md:pb-12 flex flex-col gap-4 md:max-w-[860px] md:mx-auto" style={{ paddingTop: 45 }}>
          {/* Horarios — texto plano, sin card (Figma) */}
          <div>
            <p style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B" }} className="d-label mb-[14px]">{uiText("Título horarios", "Horarios de Atención:")}</p>
            <p className="d-body" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B" }}>{uiText("Horarios", "Horario Continuo.")}</p>
          </div>

          {/* Filete + título de sección (Figma) */}
          <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 30, marginBottom: 28 }} />
          <h2 className="d-h2" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B", textAlign: "center" }}>{noClasses ? uiText("Título sin actividades", "Actividades") : uiText("Título sección", "Actividades")}</h2>
          {!uiText.loaded || !classesLoaded ? (
            <p className="text-[#9B9280] text-center py-6 text-[14px]">Cargando clases...</p>
          ) : noClasses ? (
            <p className="d-body" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: 1.4, color: "#54432B" }}>{noClasses}</p>
          ) : (
            <div className="flex flex-col gap-5 max-md:mt-[5px]">{classes.map(c => <GymCard key={c.id} c={c} />)}</div>
          )}

          {/* Reglamento de Higiene y Seguridad (Figma nov. 2026 — igual que Piscinas) */}
          {uiText("Reglamento — puntos", "") && (
            <>
              <div className="d-rule" style={{ borderTop: "2px solid #D7D2CB", marginTop: 30, marginBottom: 28 }} />
              <h2 className="d-h2 max-md:mb-[26px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 32, lineHeight: "42px", color: "#54432B", textAlign: "center" }}>{uiText("Título reglamento", "Reglamento de Higiene y Seguridad")}</h2>
              <p className="d-body" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: 1.3, color: "#54432B" }}>{uiText("Reglamento — intro", "")}</p>
              <ul className="flex flex-col gap-4" style={{ listStyle: "disc", paddingLeft: 24 }}>
                {uiText("Reglamento — puntos", "").split("\n").filter(Boolean).map((t, i) => (
                  <li className="d-body" key={i} style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: 1.3, color: "#54432B" }}>{t}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}

// Card de clase (Figma nov. 2026: sin desplegable — título Poltawski Bold 20, desc 16,
// filete, reloj dorado + horario (izq) | precio dorado (der))
function GymCard({ c }: { c: GymClass }) {
  const txt = { fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "20px" };
  return (
    <div className="shadow-sm" style={{ backgroundColor: "#F3ECE4", borderRadius: 12, padding: "8px 15px 2px" }}>
      <h3 className="d-label" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B" }}>{c.name}</h3>
      {c.description && (
        <p className="d-body mt-[5px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B", minHeight: 63 }}>{c.description}</p>
      )}
      {(c.price || c.schedule) && (
        <div className="flex items-center justify-between gap-3" style={{ borderTop: "1px solid #D7D2CB", padding: "7px 0 5px" }}>
          <span className="flex items-center gap-1.5">
            {c.schedule && <i className="fi-rs-clock-three" style={{ fontSize: 14, color: "#DBA33B", lineHeight: 1 }} />}
            <span style={{ ...txt, color: "#54432B" }}>{c.schedule}</span>
          </span>
          <span style={{ ...txt, color: "#DBA33B" }}>{c.price}</span>
        </div>
      )}
    </div>
  );
}
