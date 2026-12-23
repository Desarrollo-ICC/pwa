"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AngleUpIcon } from "@/components/FigmaIcons";

// Feedback DSÑ 06-08: se prescinde de la botonera inferior.
// En su lugar, botón sticky "Subir" (Figma: componente "Volver Arriba") presente en toda la PWA.
export default function BottomNav() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const scrolled = () =>
      Math.max(window.scrollY, document.documentElement.scrollTop || 0, document.body.scrollTop || 0);
    const onScroll = () => setVisible(scrolled() > 24);
    onScroll();
    // captura: también detecta scroll de contenedores internos
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true } as EventListenerOptions);
  }, []);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!visible || !mounted) return null;

  // Portal a <body>: la animación page-transition retiene un transform que
  // convierte a los ancestros en containing block y rompe position:fixed.
  return createPortal(
    <button
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        document.documentElement.scrollTo?.({ top: 0, behavior: "smooth" });
        document.body.scrollTo?.({ top: 0, behavior: "smooth" });
      }}
      aria-label="Volver arriba"
      className="fixed z-40 flex items-center justify-center rounded-full active:opacity-80"
      style={{
        // Figma "Volver Arriba": 32×32, a 13px del borde, gradiente del "Botón verde", flecha 18 #FFFBF3
        right: 13,
        bottom: "max(20px, env(safe-area-inset-bottom))",
        width: 32,
        height: 32,
        background: "linear-gradient(105deg, #215732 0%, #47835A 50%, #215732 100%)",
        color: "#FFFBF3",
      }}
    >
      <AngleUpIcon size={18} />
    </button>,
    document.body
  );
}
