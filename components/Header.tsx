"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useLanguage, type Locale } from "@/components/LanguageProvider";

interface HeaderProps {
  transparent?: boolean;
  /** Inicio de sesión (Figma): solo logo e idioma, sin navegación */
  minimal?: boolean;
}

// Orden y namings según Figma (feedback DSÑ 06-08)
const NAV_ITEMS = [
  { href: "/home",                      labelKey: "nav.home",       iconClass: "fi-ts-house-blank" },
  { href: "/info/mi-estadia",           labelKey: "nav.stay",       iconClass: "fi-ts-bed-alt" },
  { href: "/restaurantes",              labelKey: "nav.restaurants",iconClass: "fi-ts-utensils" },
  { href: "/wellness",                  labelKey: "nav.wellness",   iconClass: "fi-ts-hot-tub" },
  { href: "/actividades",               labelKey: "nav.activities", iconClass: "fi-ts-mountain" },
  { href: "/info/ski",                  labelKey: "nav.ski",        iconClass: "fi-ts-skiing" },
  { href: "/info/informacion-general",  labelKey: "nav.info",       iconClass: "fi-ts-info" },
  { href: "/info/emergencias",          labelKey: "nav.emergency",  iconClass: "fi-ts-phone-call" },
];

const LANGS: { code: Locale; flag: string; label: string }[] = [
  { code: "es", flag: "/images/flag-cl.png", label: "ESP" },
  { code: "en", flag: "/images/flag-us.png", label: "ENG" },
  { code: "pt", flag: "/images/flag-br.png", label: "POR" },
];

function LangSelector() {
  const { locale, setLocale } = useLanguage();
  const [open, setOpen] = useState(false);
  const current = LANGS.find(l => l.code === locale) ?? LANGS[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-[10px] active:opacity-80"
        aria-label="Cambiar idioma"
      >
        <img
          src={current.flag}
          alt={current.label}
          className="rounded-full object-cover shrink-0"
          style={{ width: 28, height: 28 }}
        />
        <span style={{ fontFamily: "'Cooper Hewitt', system-ui, sans-serif", fontWeight: 400, fontSize: 15, color: "#FFFBF3" }}>{current.label}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[90]" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-9 z-[91] bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col p-1 gap-0.5 min-w-[90px]">
            {LANGS.map(l => (
              <button
                key={l.code}
                onClick={() => { setLocale(l.code); setOpen(false); }}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-semibold transition-all ${
                  locale === l.code ? "bg-[#1B4332]/10 text-[#1B4332]" : "text-[#3D2B1F]"
                }`}
              >
                <img
                  src={l.flag}
                  alt={l.label}
                  className="rounded-full object-cover shrink-0"
                  style={{ width: 22, height: 22 }}
                />
                {l.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Header({ transparent = false, minimal = false }: HeaderProps) {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Nombres de las secciones editables en el admin (accesos del Home, ui-home): el menú usa los mismos
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    if (minimal) return;
    fetch("/api/info-pages?page=ui-home")
      .then(r => r.json())
      .then(d => {
        const m: Record<string, string> = {};
        for (const b of d.blocks ?? []) if (b.block === "link" && b.title && b.content) m[b.content] = b.title;
        setNames(m);
      })
      .catch(() => {});
  }, [minimal]);

  const bg = transparent ? "bg-transparent" : "bg-[#0E371B]";

  return (
    <>
      <header
        className={`sticky top-0 left-0 right-0 w-full z-50 ${bg}`}
        style={{ boxShadow: transparent ? "none" : "0 2px 8px rgba(0,0,0,0.18)" }}
      >
        {/* ── Mobile header (hidden on md+) ── */}
        <div className="flex min-[1200px]:hidden items-center justify-between w-full" style={{ height: 85, paddingLeft: 30, paddingRight: 30 }}>
          <Link href={minimal ? "/" : "/home"}>
            <Image src="/images/logo-hotel-termas.svg" alt="Hotel Termas de Chillán" width={160} height={40} className="h-12 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-3">
            <LangSelector />
            <button onClick={() => setMenuOpen(o => !o)} className={`text-white p-1 ${minimal ? "hidden" : ""}`} aria-label="Abrir menú">
              {/* Pictograma entregado: menu-hamburguesa.svg (tres líneas finas) */}
              <svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M0,11.5H24v1H0v-1ZM0,4v1H24v-1H0ZM0,20H24v-1H0v1Z" /></svg>
            </button>
          </div>
        </div>

        {/* ── Desktop header (Figma "Header" 1920×85: logo x151 134×50, nav centrado
             Poltawski Bold 16 con 50 px entre ítems, idioma en pastilla #215732 88×45 r12) ── */}
        <div className="hidden min-[1200px]:flex items-center justify-between relative w-full" style={{ height: 85, paddingLeft: "clamp(24px, 7.86vw, 151px)", paddingRight: "clamp(24px, 7.81vw, 150px)" }}>
          <Link href={minimal ? "/" : "/home"} className="shrink-0">
            <Image src="/images/logo-hotel-termas.svg" alt="Hotel Termas de Chillán" width={134} height={50} className="object-contain" style={{ width: 134, height: 50 }} />
          </Link>
          <nav className={`absolute left-1/2 -translate-x-1/2 items-center w-max ${minimal ? "hidden" : "flex"}`} style={{ gap: "clamp(16px, calc(4.3vw - 33px), 50px)" }}>
            {NAV_ITEMS.map(item => {
              const label = names[item.href] ?? t(item.labelKey);
              // Figma: los nombres largos van en dos líneas (Comer y / Beber, Experiencias y / Actividades, Información / General)
              const maxWidth = label.length >= 20 ? 111 : label.length >= 16 ? 95 : label.length >= 13 ? 64 : undefined;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-white text-center hover:opacity-80 transition-opacity shrink-0"
                  style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 16, lineHeight: "21px", maxWidth, whiteSpace: maxWidth ? "normal" : "nowrap" }}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="shrink-0 flex items-center justify-center rounded-[12px] hover:bg-[#215732] transition-colors" style={{ width: 88, height: 45 }}>
            <LangSelector />
          </div>
        </div>
      </header>

      {/* ── Menú móvil: se despliega del header hacia abajo (Figma).
           Sin overlay ni bloqueo de scroll: la página sigue desplazándose detrás. ── */}
      {menuOpen && mounted && createPortal(
        <div className="fixed inset-x-0 z-40 min-[1200px]:hidden pointer-events-none" style={{ top: 85 }}>
          <div className="pointer-events-auto w-full md:max-w-[480px] mx-auto bg-[#215732] flex flex-col rounded-b-3xl overflow-hidden shadow-2xl">
            <nav>
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="relative flex items-center gap-5 px-6 py-[18px] active:bg-white/10"
                >
                  <i className={`${item.iconClass} text-white shrink-0`} style={{ fontSize: 22 }} />
                  <span className="text-white font-playfair text-[20px]">{names[item.href] ?? t(item.labelKey)}</span>
                  <span className="absolute bottom-0 left-6 right-6 h-px bg-white/20" />
                </Link>
              ))}
            </nav>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}



