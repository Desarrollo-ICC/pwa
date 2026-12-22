"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import { LanguageProvider } from "@/components/LanguageProvider";

export default function LoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Ingresa tu nombre y apellido.");
    if (!email.trim() || !email.includes("@")) return setError("Ingresa un correo válido.");
    if (!accepted) return setError("Debes aceptar los términos y condiciones.");
    const guestData = { name: name.trim(), email: email.trim() };
    localStorage.setItem("htch_guest", JSON.stringify(guestData));
    // Log guest login (best-effort, do not block navigation)
    fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", module: null, actorName: guestData.name, actorEmail: guestData.email, details: "Guest inició sesión en la PWA" }),
    }).catch(() => {});
    router.push("/home");
  };

  // Figma "PWA- Inicio de Sesión": móvil 442 (bloque 333 en y270) y escritorio 1920 (bloque 529 en y259)
  const field = "w-full h-[32px] rounded-[12px] bg-[#F3ECE4] px-[10px] md:px-4 text-[16px] leading-[21px] text-[#54432B] placeholder-[#54432B] md:font-medium md:placeholder:font-medium outline-none";
  return (
    <LanguageProvider>
      <div className="relative min-h-svh w-full flex flex-col" style={{ backgroundImage: "url('/images/login-bg.jpg')", backgroundSize: "cover", backgroundPosition: "center" }}>
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.7) 100%)" }} />
        <div className="relative z-10"><Header minimal /></div>

        <div className="relative z-10 flex-1 flex flex-col items-center px-[30px]">
          {/* Aire sobre y bajo el bloque en la proporción del Figma (185/271 móvil, 174/355 escritorio): en 960/1080 de alto
              calza exacto y en pantallas más bajas se comprime para que todo quepa sin scroll */}
          <div className="basis-0 grow-[185] md:grow-[174] min-h-[20px]" />
          <div className="w-full max-w-[333px] md:max-w-[529px]" style={{ filter: "drop-shadow(2px 3px 5px rgba(0,0,0,0.10))" }}>
            <h1 className="text-center text-[#FFFBF3] text-[min(32px,calc((100vw-60px)*0.0961))] leading-[min(42px,calc((100vw-60px)*0.1262))] md:text-[48px] md:leading-[62px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700 }}>
              <span className="md:hidden">Para iniciar tu viaje, ingresa los siguientes datos:</span>
              <span className="hidden md:inline">Para iniciar tu viaje, por favor ingresa los siguientes datos:</span>
            </h1>

            <form onSubmit={handleSubmit} className="flex flex-col mt-[59px] md:mt-[46px] md:px-[3px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>
              <input type="text" placeholder="Nombre y Apellido" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} className={field} />
              <input type="email" placeholder="Correo Electrónico" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} className={`${field} mt-[18px]`} />
              <label className="flex items-start gap-[9px] md:gap-[10px] cursor-pointer mt-[46px] md:-mx-[3px]">
                <input type="checkbox" checked={accepted} onChange={(e) => { setAccepted(e.target.checked); setError(""); }} className="sr-only" />
                <span className="w-5 h-5 rounded-[6px] bg-[#FFFBF3] shrink-0 flex items-center justify-center">
                  {accepted && <svg width="12" height="9" viewBox="0 0 9 7" fill="none"><path d="M1 3.5L3.5 6L8 1" stroke="#215732" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </span>
                <span className="text-[#FFFBF3] text-[16px] leading-[21px] md:text-[18px] md:leading-[23px]">Leí y Acepto los Términos y Condiciones</span>
              </label>
              {error && <p className="text-red-300 text-[14px] text-center mt-3 -mb-[33px]" style={{ lineHeight: "21px" }}>{error}</p>}
              <button
                type="submit"
                className="mx-auto mt-[53px] md:mt-[51px] h-[32px] w-[117px] md:w-[104px] rounded-[24px] text-[#FFFBF3] text-[16px] leading-[21px] font-medium active:scale-[0.98] transition-transform"
                style={{ background: "linear-gradient(180deg, #215732 0%, #47835A 50%, #215732 100%)" }}
              >
                Continuar
              </button>
            </form>
          </div>
          <div className="basis-0 grow-[271] md:grow-[355] min-h-[44px]" />
        </div>

        <div className="absolute z-10 inset-x-0 bottom-3 text-center">
          <a href="/admin/login" className="text-white/40 text-[11px] underline underline-offset-2">
            Acceso administradores
          </a>
        </div>
      </div>
    </LanguageProvider>
  );
}
