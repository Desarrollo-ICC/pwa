"use client";
import { useEffect, useRef, useState } from "react";
import { BellIcon, BellRingIcon } from "@/components/FigmaIcons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";


interface Alert { id: number; title: string; message: string; type: string; }
interface Activity { id: number; season: string; category: string; name: string; description: string | null; price: string | null; image: string | null; }
interface Weather { temp: number; feelsLike: number; humidity: number; windSpeed: number; code: number; }
interface Event { id: number; day: string; month: string; time: string; title: string; description: string | null; location: string | null; }

// Accesos rápidos — orden y etiquetas del Figma (PWA- Home)
const DEFAULT_QUICK_LINKS = [
  { href: "/info/mi-estadia",          label: "Mi Estadía",                 iconClass: "fi-ts-bed-alt" },
  { href: "/restaurantes",             label: "Comer y Beber",              iconClass: "fi-ts-utensils" },
  { href: "/wellness",                 label: "Bienestar",                  iconClass: "fi-ts-hot-tub" },
  { href: "/actividades",              label: "Experiencias y Actividades", iconClass: "fi-ts-mountain" },
  { href: "/info/ski",                 label: "Ski",                        iconClass: "fi-ts-skiing" },
  { href: "/info/informacion-general", label: "Información General",        iconClass: "fi-ts-info" },
];

function weatherIcon(code: number): string {
  if (code === 0) return "fi-ts-sun";
  if (code <= 3) return "fi-ts-cloud-sun";
  if (code <= 48) return "fi-ts-clouds";
  if (code <= 67) return "fi-ts-cloud-drizzle";
  if (code <= 77) return "fi-ts-cloud-snow";
  if (code <= 86) return "fi-ts-cloud-drizzle";
  return "fi-ts-clouds";
}

function getCurrentSeason(): "verano" | "invierno" {
  const m = new Date().getMonth() + 1;
  return m >= 6 && m <= 10 ? "invierno" : "verano";
}

function extractField(desc: string | null, key: string): string | null {
  if (!desc) return null;
  const match = desc.match(new RegExp(key + ":\\s*([^\\n]+)"));
  return match ? match[1].trim() : null;
}

function shortDesc(desc: string | null): string {
  if (!desc) return "";
  return desc.split("\n")[0];
}

function ActivityCard({ a }: { a: Activity }) {
  const location = extractField(a.description, "Lugar");
  const schedule = extractField(a.description, "Horario") ?? extractField(a.description, "Duración");

  return (
    <div className="shrink-0 w-[335px] h-[470px] bg-[#F3ECE4] rounded-3xl overflow-hidden shadow-sm snap-center flex flex-col border border-[#E0D8CC]">
      <div className="w-full h-[252px] relative overflow-hidden bg-[#1B4332] shrink-0">
        {a.image ? (
          <Image src={a.image} alt={a.name} fill className="object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1B4332] to-[#47835A]" />
        )}
        {a.price && (
          <div className="absolute top-3 right-3 bg-white/90 rounded-full px-3 py-1 text-[12px] font-semibold text-[#1B4332]">
            {a.price}
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-playfair font-bold text-[#54432B] text-[24px] leading-none mb-2">{a.name}</h3>
        <p style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 400, fontSize: 16, lineHeight: 1.4, color: "#3F2012" }} className="line-clamp-3 mb-3">{shortDesc(a.description)}</p>
        <div className="flex flex-col gap-1.5 mt-auto">
          {location && (
            <div className="flex items-center gap-1.5 text-[#7B6354]">
              <i className="fi-rs-marker shrink-0" style={{ fontSize: 12 }} />
              <span className="text-[12px]">{location}</span>
            </div>
          )}
          {schedule && (
            <div className="flex items-center gap-1.5 text-[#7B6354]">
              <i className="fi-rs-clock-three shrink-0" style={{ fontSize: 12 }} />
              <span className="text-[12px]">{schedule}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[#9B9280]">
            <i className="fi-ts-info shrink-0" style={{ fontSize: 12 }} />
            <span className="text-[12px]">Para más información, acércate al mesón</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderWithArrows({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: "left" | "right") => {
    if (!ref.current) return;
    ref.current.scrollBy({ left: dir === "right" ? 360 : -360, behavior: "smooth" });
  };
  return (
    /* outer: centers content and gives horizontal room for arrows on desktop */
    <div className="md:max-w-5xl md:mx-auto md:px-14 relative">
      {/* Left arrow — desktop only, inside the padded area */}
      <button
        onClick={() => scroll("left")}
        className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 items-center justify-center rounded-full bg-white shadow-md text-[#1B4332] hover:bg-[#f0ebe3] transition"
        aria-label="Anterior"
      >
        <i className="fi-rs-angle-left" style={{ fontSize: 16 }} />
      </button>
      {/* Slider track */}
      <div
        ref={ref}
        className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory px-4 md:px-0"
      >
        {children}
      </div>
      {/* Right arrow — desktop only */}
      <button
        onClick={() => scroll("right")}
        className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 items-center justify-center rounded-full bg-white shadow-md text-[#1B4332] hover:bg-[#f0ebe3] transition"
        aria-label="Siguiente"
      >
        <i className="fi-rs-angle-right" style={{ fontSize: 16 }} />
      </button>
    </div>
  );
}

function getWelcome(name: string): string {
  const first = name.trim().split(/\s+/)[0].toLowerCase();
  const femaleEndings = ["a", "ia", "ina", "ela", "ela", "ila", "ara", "era", "ira", "ora", "ura"];
  const femaleNames = ["luz", "paz", "sol", "mar", "flor", "pilar", "inés", "ines", "belen", "belen", "ruth", "edith", "judith", "naomi", "noemi", "leah", "lea"];
  const maleNames = ["jose", "jorge", "jorge", "alex", "alexis", "elvis", "boris", "lucas", "matias", "nicolas", "andres", "carlos", "pablo", "daniel", "miguel", "angel", "samuel", "david", "juan", "pedro", "luis", "manuel", "roberto", "sergio", "oscar", "diego", "ivan", "ruben", "cesar", "hector", "victor"];
  if (maleNames.includes(first)) return "Bienvenido";
  if (femaleNames.includes(first)) return "Bienvenida";
  if (femaleEndings.some(e => first.endsWith(e))) return "Bienvenida";
  return "Bienvenido";
}

export default function HomePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [guestName, setGuestName] = useState("Bienvenido/a");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [weather, setWeather] = useState<Weather | null>(null);
  // Accesos rápidos y textos de emergencia editables desde el admin (ui-home)
  const [quickLinks, setQuickLinks] = useState(DEFAULT_QUICK_LINKS);
  const [ui, setUi] = useState<Record<string, string>>({});

  useEffect(() => {
    const stored = localStorage.getItem("htch_guest");
    if (!stored) { router.replace("/"); return; }
    const { name } = JSON.parse(stored);
    setGuestName(name.split(" ")[0]);
    setReady(true);

    fetch("/api/info-pages?page=ui-home")
      .then((r) => r.json())
      .then((d) => {
        const rows = d.blocks ?? [];
        const ls = rows.filter((b: { block: string }) => b.block === "link");
        if (ls.length) setQuickLinks(ls.map((b: { title: string; content: string }) => ({
          href: b.content, label: b.title,
          iconClass: DEFAULT_QUICK_LINKS.find(q => q.href === b.content)?.iconClass ?? "fi-ts-info",
        })));
        const m: Record<string, string> = {};
        for (const b of rows) if (b.title) m[b.title] = b.content ?? "";
        setUi(m);
      })
      .catch(() => {});

    fetch("/api/alerts")
      .then((r) => r.json())
      .then((data) => setAlerts(data.alerts ?? []))
      .catch(() => {});

    fetch("/api/actividades")
      .then((r) => r.json())
      .then((data) => setActivities(data.activities ?? []))
      .catch(() => {});

    fetch("/api/eventos")
      .then((r) => r.json())
      .then((data) => setUpcomingEvents(data.events ?? []))
      .catch(() => {});

    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=-36.6067&longitude=-72.1034&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&wind_speed_unit=kmh&timezone=America/Santiago"
    )
      .then((r) => r.json())
      .then((data) => {
        const c = data.current;
        setWeather({
          temp: Math.round(c.temperature_2m),
          feelsLike: Math.round(c.apparent_temperature),
          humidity: Math.round(c.relative_humidity_2m),
          windSpeed: Math.round(c.wind_speed_10m),
          code: c.weather_code,
        });
      })
      .catch(() => {});
  }, [router]);

  const season = getCurrentSeason();
  const seasonActivities = activities.filter((a) => a.season === season).slice(0, 8);

  if (!ready) return null;

  return (
    <div className="min-h-svh bg-[#FFFBF3]">

      {/* Hero */}
      <div className="hero-h relative overflow-hidden rounded-b-[40px]">
        <img src="/images/fig-home-hero.jpg" alt="Hotel Termas" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/40 md:hidden" />
        <div className="absolute inset-0 hidden md:block" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.8) 100%)" }} />
        <div className="absolute inset-x-0 top-0 h-[210px] md:h-[201px] flex items-center justify-center">
          <h1 className="font-playfair text-white text-[40px] font-bold drop-shadow-lg text-center" style={{ lineHeight: "44px" }}>
            {getWelcome(guestName)},<br className="md:hidden" /> {guestName}
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="mt-[45px] md:mt-[72px] pb-24 md:pb-12">
        <div className="px-[30px] md:px-0 md:max-w-[800px] md:mx-auto">
          <p className="font-playfair text-[#54432B] text-[min(32px,calc((100vw-60px)*0.0838))] leading-[min(42px,calc((100vw-60px)*0.11))] md:text-[44px] md:leading-[57px] font-bold text-center mb-10 md:mb-[49px] -mx-[2px] md:mx-0">
            {(ui["Título bienvenida"] ?? "Encuentra toda la información\nque necesites aquí").split("\n").map((l, i, arr) => (<span key={i}>{l}{i < arr.length - 1 && <br />}</span>))}
          </p>

          {/* Quick links grid — 5 items, 3+2 on mobile, all in one row on desktop */}
          {/* Grilla 3×2 alineada al ancho del contenedor (Figma: mismo ancho que la card de alertas, gap 20) */}
          <div className="grid grid-cols-3 md:flex md:flex-wrap md:justify-center md:max-w-[660px] md:mx-auto gap-x-[min(20px,4.52vw)] gap-y-[min(15px,3.4vw)] md:gap-5 mb-5 md:mb-0">
            {quickLinks.map((link) => (
              <Link key={link.href} href={link.href} className="block md:w-[145px]">
                <div className="rounded-2xl md:rounded-[12px] flex flex-col items-center gap-[min(10px,2.26vw)] pt-[min(9px,2.04vw)] md:gap-[13px] md:pt-[10px] active:scale-95 transition-transform justify-center w-full aspect-square overflow-hidden" style={{ background: "linear-gradient(180deg, #215732 0%, #47835A 50%, #215732 100%)", boxShadow: "2px 3px 5px rgba(0,0,0,0.10)" }}>
                  <i className={`${link.iconClass} text-white text-[min(38px,8.6vw)] h-[min(38px,8.6vw)] leading-[min(38px,8.6vw)] md:text-[48px] md:h-[48px] md:leading-[48px]`} />
                  <span className="text-white text-center px-[min(4px,0.9vw)] text-[min(14px,3.17vw)] leading-[min(18px,4.07vw)] md:text-[20px] md:leading-[23px] md:px-0 md:max-w-[120px]" style={{ fontFamily: "'Cooper Hewitt', system-ui, sans-serif", fontWeight: 500, color: "#FFFBF3" }}>{link.label}</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Filete bajo los accesos (Figma: Vector 10) */}
          <div className="md:hidden" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46, marginBottom: 44 }} />
          <div className="hidden md:block" style={{ borderTop: "1px solid #D9D9D9", marginTop: 73, marginBottom: 72 }} />

          {/* Alertas — mobile: below quick links, desktop: moved to clima row */}
          <div className="md:hidden">
            <AlertsCard alerts={alerts} ui={ui} />
          </div>
        </div>

        {/* Clima + Alertas side by side on desktop */}
        <div className="px-[30px] md:px-0 md:max-w-[800px] md:mx-auto md:flex md:gap-5 md:items-stretch mt-[45px] md:mt-0">
          {/* Alertas desktop — izquierda */}
          <div className="hidden md:block md:flex-1">
            <AlertsCard alerts={alerts} ui={ui} />
          </div>

          {/* Clima — derecha */}
          {weather && (
            /* Figma mobile "Clima": 381×124 r24, etiqueta 14 #86BA86, temperatura Poltawski 48, ícono en caja 59 r12 */
            <div className="md:hidden relative rounded-[24px]" style={{ height: 124, background: "linear-gradient(119deg, #215732 0%, #47835A 50%, #215732 100%)", boxShadow: "2px 3px 5px rgba(0,0,0,0.10)", fontFamily: "'Cooper Hewitt', sans-serif" }}>
              <p className="absolute" style={{ left: 18, top: 15, fontSize: 14, lineHeight: "15px", color: "#86BA86" }}>{ui["Título clima"] ?? "Clima en Chillán"}</p>
              <p className="absolute text-[#FFFBF3]" style={{ left: 19, top: 28, fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 48, lineHeight: "60px" }}>
                {weather.temp}<span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 400, fontSize: 24 }}>°c</span>
              </p>
              <span className="absolute flex items-center justify-center rounded-[12px]" style={{ right: 16, top: 15, width: 59, height: 59, background: "linear-gradient(180deg, rgba(255,251,243,0.10) 0%, rgba(255,251,243,0.40) 100%)", border: "1px solid #FFFBF3" }}>
                <i className={`${weatherIcon(weather.code)} text-[#FFFBF3]`} style={{ fontSize: 40, lineHeight: 1 }} />
              </span>
              <div className="absolute flex justify-between" style={{ left: 16, right: 13, top: 94, fontSize: 14, lineHeight: "15px", color: "#86BA86" }}>
                <span>Sensación: {weather.feelsLike}°C</span>
                <span>Humedad: {weather.humidity}%</span>
                <span>Viento: {weather.windSpeed} km/h</span>
              </div>
            </div>
          )}
          {weather && (
            <div className="hidden md:block relative rounded-[12px] md:flex-1" style={{ height: 112, background: "linear-gradient(119deg, #215732 0%, #47835A 50%, #215732 100%)", boxShadow: "2px 3px 5px rgba(0,0,0,0.10)", fontFamily: "'Cooper Hewitt', sans-serif" }}>
              <p className="absolute" style={{ left: 17, top: 11, fontWeight: 500, fontSize: 16, lineHeight: "16px", color: "#86BA86" }}>{ui["Título clima"] ?? "Clima en Chillán"}</p>
              <p className="absolute text-[#FFFBF3]" style={{ left: 17, top: 24, fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 44, lineHeight: "52px" }}>
                {weather.temp}<span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 500, fontSize: 20 }}>°c</span>
              </p>
              <span className="absolute flex items-center justify-center rounded-[12px]" style={{ right: 13, top: 18, width: 46, height: 46, background: "linear-gradient(180deg, rgba(255,251,243,0.10) 0%, rgba(255,251,243,0.40) 100%)", border: "1px solid #FFFBF3" }}>
                <i className={`${weatherIcon(weather.code)} text-[#FFFBF3]`} style={{ fontSize: 30, lineHeight: 1 }} />
              </span>
              <span className="absolute" style={{ left: 17, right: 13, top: 75, height: 1, background: "#86BA86" }} />
              <div className="absolute flex justify-between" style={{ left: 17, right: 13, top: 83, fontSize: 15, lineHeight: "16px", color: "#86BA86" }}>
                <span>Sensación: {weather.feelsLike}°C</span>
                <span>Humedad: {weather.humidity}%</span>
                <span>Viento: {weather.windSpeed} km/h</span>
              </div>
            </div>
          )}
        </div>

        <div className="mx-[30px] md:hidden" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46, marginBottom: 44 }} />
        <div className="hidden md:block md:max-w-[796px] md:mx-auto" style={{ borderTop: "1px solid #D9D9D9", marginTop: 72, marginBottom: 71 }} />
        {/* Próximos eventos + Emergencia */}
        <div className="md:max-w-[800px] md:mx-auto px-[30px] md:px-0">
          {/* Próximos eventos */}
          <div>
            <p className="text-[#54432B] text-center mb-[21px] md:mb-[45px] text-[32px] md:text-[44px] leading-[41px] md:leading-[57px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700 }}>
              {ui["Título eventos"] ?? "Próximos Eventos"}
            </p>
            <div className="flex flex-col gap-[45px] md:grid md:grid-cols-2 md:gap-5">
              {upcomingEvents.length === 0 && (
                <p className="text-[#9B9280] text-[13px] text-center py-4 md:col-span-2">No hay eventos próximos.</p>
              )}
              {upcomingEvents.slice(0, 4).map((ev) => (
                <div key={ev.id} className="bg-[#F3ECE4] rounded-2xl md:rounded-[24px] overflow-hidden flex" style={{ height: 164, boxShadow: "2px 3px 5px rgba(0,0,0,0.10)" }}>
                  <div className="w-[80px] shrink-0 flex flex-col items-center pt-[25px]" style={{ background: "linear-gradient(180deg, #215732 0%, #47835A 100%)", color: "#FFFBF3" }}>
                    <span style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 40, lineHeight: "52px" }}>{ev.day}</span>
                    <span className="-mt-3" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 24, lineHeight: "31px" }}>{ev.month}</span>
                    <span className="mt-[3px] shrink-0" style={{ width: 53, height: 1, backgroundColor: "#86BA86" }} />
                    <span className="mt-[2px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontWeight: 500, fontSize: 16, lineHeight: "21px" }}>{ev.time}</span>
                  </div>
                  <div className="flex-1 pl-[22px] pr-[18px] pt-4 pb-[21px] flex flex-col overflow-hidden">
                    <h3 className="mb-[6px] truncate" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 20, lineHeight: "26px", color: "#54432B" }}>{ev.title}</h3>
                    <p className="overflow-hidden" style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 16, lineHeight: "21px", color: "#54432B", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>{ev.description}</p>
                    <div className="flex items-center gap-[5px] mt-auto h-[13px]">
                      <i className="fi-rs-marker shrink-0" style={{ fontSize: 12, lineHeight: "13px", color: "#DBA33B" }} />
                      <span style={{ fontFamily: "'Cooper Hewitt', sans-serif", fontSize: 15, lineHeight: "13px", color: "#54432B" }}>{ev.location}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Filete entre eventos y emergencia (Figma) */}
          <div className="md:hidden" style={{ borderTop: "2px solid #D7D2CB", marginTop: 46, marginBottom: 44 }} />
          <div className="hidden md:block" style={{ borderTop: "1px solid #D9D9D9", marginTop: 73, marginBottom: 72 }} />

          {/* Emergencia */}
          <div>
            {/* Figma mobile "Emergencia": 382×307 r24, título 24, texto 16 (ancho 290), botones rojos 32 Medium 20 */}
            <div className="md:hidden flex flex-col items-center bg-[#F3ECE4] rounded-[24px] text-center" style={{ minHeight: 307, paddingTop: 27, paddingBottom: 30, fontFamily: "'Cooper Hewitt', sans-serif", color: "#54432B" }}>
              <h2 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 24, lineHeight: "41px" }}>{ui["Título emergencia"] ?? "Emergencia"}</h2>
              <span style={{ width: 207, height: 1, background: "#DB7C59" }} />
              <p style={{ fontSize: 16, lineHeight: "21px", width: 290, maxWidth: "calc(100% - 40px)", marginTop: 10 }}>{ui["Emergencia — intro"] ?? "Si necesitas atención médica inmediata, comunícate con la recepción llamando desde tu habitación al:"}</p>
              <a href="tel:3500" className="flex items-center justify-center rounded-[24px] bg-[#DB7C59] active:bg-[#AF4E2B]" style={{ minWidth: 117, height: 32, padding: "0 16px", marginTop: 11, fontWeight: 500, fontSize: 20, color: "#F3ECE4" }}>{ui["Emergencia — teléfono interno"] ?? "3500"}</a>
              <p style={{ fontSize: 16, lineHeight: "21px", width: 290, maxWidth: "calc(100% - 40px)", marginTop: 35 }}>{ui["Emergencia — intro externa"] ?? "Si te encuentras fuera del Hotel, llama al:"}</p>
              <a href="tel:+56223223500" className="flex items-center justify-center rounded-[24px] bg-[#DB7C59] active:bg-[#AF4E2B]" style={{ minWidth: 185, height: 32, padding: "0 16px", marginTop: 4, fontWeight: 500, fontSize: 20, color: "#F3ECE4" }}>{ui["Emergencia — teléfono externo"] ?? "+562 2322 3500"}</a>
            </div>
            <div className="hidden md:flex flex-col items-center bg-[#F3ECE4] rounded-[24px] text-center" style={{ height: 340, paddingTop: 17, fontFamily: "'Cooper Hewitt', sans-serif", color: "#54432B" }}>
              <h2 style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, fontSize: 28, lineHeight: "41px" }}>{ui["Título emergencia"] ?? "Emergencia"}</h2>
              <span style={{ width: 433, height: 1, background: "#DB7C59" }} />
              <p style={{ fontSize: 18, lineHeight: "23px", width: 520, marginTop: 21 }}>{ui["Emergencia — intro"] ?? "Si necesitas atención médica inmediata, comunícate con la recepción llamando desde tu habitación al:"}</p>
              <a href="tel:3500" className="flex items-center justify-center rounded-[24px] bg-[#DB7C59] hover:bg-[#C96A4B]" style={{ minWidth: 179, height: 37, padding: "0 24px", marginTop: 8, fontWeight: 500, fontSize: 20, color: "#F3ECE4" }}>{ui["Emergencia — teléfono interno"] ?? "3500"}</a>
              <p style={{ fontSize: 18, lineHeight: "23px", marginTop: 61 }}>{ui["Emergencia — intro externa"] ?? "Si te encuentras fuera del Hotel, llama al:"}</p>
              <a href="tel:+56223223500" className="flex items-center justify-center rounded-[24px] bg-[#DB7C59] hover:bg-[#C96A4B]" style={{ minWidth: 182, height: 37, padding: "0 20px", marginTop: 8, fontWeight: 500, fontSize: 20, color: "#F3ECE4" }}>{ui["Emergencia — teléfono externo"] ?? "+562 2322 3500"}</a>
            </div>
          </div>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}


// Tarjeta de alertas (Figma: componente "Alertas" mobile 381×70 y "Alertas Desktop" 388×112).
// Sin alertas → "No hay Alertas / Todo está en orden." con la campana simple y recuadro cuadrado; con alertas → "Alertas Activas" que se despliega al presionar.
function AlertsCard({ alerts, ui }: { alerts: Alert[]; ui: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const on = alerts.length > 0;
  const fg = on ? "#FFFBF3" : "#54432B";
  const noTitle = ui["Sin alertas"] && ui["Sin alertas"] !== "No Hay Alertas" ? ui["Sin alertas"] : "No hay Alertas";
  return (
    <button
      type="button"
      onClick={() => on && setOpen(o => !o)}
      className={`w-full text-left rounded-[12px] flex items-start min-h-[70px] md:min-h-[112px] gap-4 md:gap-[11px] pl-[10px] pr-[18px] py-[10px] md:pl-[14px] md:pr-4 md:pt-[27px] md:pb-5 ${on ? "bg-[#DB7C59]" : "bg-[#F3ECE4] cursor-default"}`}
      style={{ boxShadow: "2px 3px 5px rgba(0,0,0,0.10)" }}
    >
      <span className={`flex items-center justify-center shrink-0 w-12 h-12 md:w-[46px] md:h-[46px] rounded-[4px] md:mt-1 ${on ? "bg-[#FFFBF3] md:rounded-[12px]" : ""}`} style={on ? undefined : { border: "1px solid #DB7C59" }}>
        {on ? <BellRingIcon size={26} style={{ color: "#DB7C59" }} /> : <BellIcon size={26} style={{ color: "#DB7C59" }} />}
      </span>
      <span className="flex-1 block">
        <span className="block text-[20px] leading-6 md:text-[24px] md:leading-[30px]" style={{ fontFamily: "'Poltawski Nowy', Georgia, serif", fontWeight: 700, color: on ? "#FFFBF3" : "#DB7C59" }}>
          {on ? (ui["Alertas activas"] ?? "Alertas Activas") : noTitle}
        </span>
        {on && open ? (
          alerts.map((alert, i) => (
            <span key={alert.id} className="block text-[16px] leading-[21px] md:text-[18px] md:leading-[23px]" style={{ fontFamily: "'Cooper Hewitt', sans-serif", color: fg, marginTop: i > 0 ? 21 : 4 }}>
              {alert.title}{alert.message ? ` — ${alert.message}` : ""}
            </span>
          ))
        ) : (
          <span className="block text-[16px] leading-[21px] md:text-[18px] md:leading-[23px] mt-1 md:mt-0" style={{ fontFamily: "'Cooper Hewitt', sans-serif", color: fg }}>
            {on ? (ui["Alertas activas — detalle"] ?? "Presiona aquí para ver las alertas.") : (ui["Sin alertas — detalle"] ?? "Todo está en orden.")}
          </span>
        )}
      </span>
      {on && <i className={`${open ? "fi-rs-angle-up" : "fi-rs-angle-down"} self-center md:self-start md:mt-4`} style={{ fontSize: 20, color: "#FFFBF3" }} />}
    </button>
  );
}
