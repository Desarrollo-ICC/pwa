// Shared config for the restaurant routes (slug ↔ DB key ↔ display).
// logo: SVG del restaurante que reemplaza al título en el hero (entrega nov. 2026).
// food: accesos fijos de la sección "Comida" (Arboleda: Buffet y Carta, siempre visibles;
//       si no hay contenido activo muestran "No Disponible").
export const RESTAURANTS: Record<string, { apiKey: string; label: string; image: string; menuHeading: string; logo: string; logoWidth: number; logoWidthDesktop: number; food?: string[] }> = {
  "arboleda":  { apiKey: "arboleda", label: "Arboleda",    image: "/images/fig-hero-arboleda.jpg", menuHeading: "Bebidas", logo: "/images/logos/arboleda.svg",  logoWidth: 318, logoWidthDesktop: 526, food: ["Buffet", "Carta"] },
  "la-grieta": { apiKey: "lagrieta", label: "La Grieta",   image: "/images/lagrieta.jpg",          menuHeading: "Menús",   logo: "/images/logos/la-grieta.svg", logoWidth: 300, logoWidthDesktop: 525 },
  "muffin":    { apiKey: "muffin",   label: "Muffin Café", image: "/images/muffin.jpg",            menuHeading: "Menús",   logo: "/images/logos/muffin.svg",    logoWidth: 246, logoWidthDesktop: 330 },
};

export function slugifyCat(cat: string) {
  return cat
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
