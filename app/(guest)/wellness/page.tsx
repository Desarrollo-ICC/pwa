"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import BottomNav from "@/components/BottomNav";
import VolverButton from "@/components/VolverButton";

const DEFAULT_SECTIONS = [
  {
    href: "/wellness/spa",
    label: "Spa Alunco",
    image: "/images/spa.jpg",
    desc: "Tratamientos, circuitos hidrotermales y yoga",
  },
  {
    href: "/wellness/gimnasio",
    label: "Gimnasio",
    image: "/images/gimnasio.jpg",
    desc: "Clases, fitness y activación corporal",
  },
  {
    href: "/info/piscinas",
    label: "Piscinas",
    image: "/images/spa.jpg",
    desc: "Horarios y reglamento de higiene y seguridad",
  },
];

import { useUiTexts } from "@/components/useUiTexts";

type Section = { href: string; label: string; image: string; desc: string };

export default function WellnessPage() {
  const [sections, setSections] = useState<Section[]>(DEFAULT_SECTIONS);
  const uiText = useUiTexts("ui-bienestar");

  // Tarjetas editables desde el admin (Páginas de Información → ui-bienestar)
  useEffect(() => {
    fetch("/api/info-pages?page=ui-bienestar")
      .then(r => r.json())
      .then(d => {
        const rows = (d.blocks ?? []).filter((b: { block: string }) => b.block === "link");
        if (!rows.length) return;
        setSections(rows.map((b: { title: string; content: string; image: string | null }) => ({
          href: b.content,
          label: b.title,
          image: b.image ?? DEFAULT_SECTIONS.find(x => x.href === b.content)?.image ?? "/images/spa.jpg",
          desc: DEFAULT_SECTIONS.find(x => x.href === b.content)?.desc ?? "",
        })));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-svh bg-[#FFFBF3]">
      <div className="pt-10 md:pt-[85px] pb-24 md:pb-12">
        <div className="px-[30px] md:max-w-[860px] md:mx-auto overflow-hidden">
          <h1 className="d-h1 font-playfair font-bold text-center mb-[45px] md:mb-[42px]" style={{ fontSize: 40, lineHeight: "52px", color: '#54432B' }}>
            {uiText("Título", "Bienestar")}
          </h1>
          <div className="flex flex-col items-center gap-[45px] md:gap-[42px]">
            {sections.map((s) => (
              <Link key={s.href} href={s.href} className="block w-full md:max-w-none">
                <div className="relative rounded-3xl overflow-hidden shadow-md active:scale-[0.98] transition-transform card-enter w-full" style={{ height: 114 }}>
                  <img src={s.image} alt={s.label} className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <h2 className="inline-flex items-end justify-center min-h-[40px] max-w-[251px] md:min-h-0 md:max-w-none md:!text-[28px] md:!leading-[37px] font-playfair text-[#F3ECE4] font-bold text-center" style={{ fontSize: 24, lineHeight: "31px" }}>{s.label}</h2>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {/* Figma: botón Volver bajo las tarjetas */}
          <div className="flex justify-center mt-[45px] md:mt-[72px]">
            <VolverButton />
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
