// Ajustes de la primera revisión de diseño (dic. 2026). Idempotente; solo toca los bloques indicados.
// Uso: npx tsx scripts/review-dec.ts   |   bash scripts/prod.sh scripts/review-dec.ts
import './_env';
import { and, eq } from 'drizzle-orm';
import { db } from '../lib/db/index';
import { infoPages as T } from '../lib/db/schema';

(async () => {
  // Emergencia: frase en Semibold como en el Figma (marcador __texto__)
  const phrase = 'atención médica inicial, básica y de urgencia de baja complejidad';
  for (const r of await db.select().from(T).where(and(eq(T.page, 'emergencias'), eq(T.block, 'intro')))) {
    const c = r.content ?? '';
    if (c.includes(phrase) && !c.includes(`__${phrase}__`)) {
      await db.update(T).set({ content: c.replace(phrase, `__${phrase}__`) }).where(eq(T.id, r.id));
      console.log('emergencias · intro → frase en semibold');
    } else console.log(`emergencias · intro → ${c.includes(`__${phrase}__`) ? 'ya estaba' : 'NO se encontró la frase'}`);
  }

  // Guardería · Horarios: días en Bold, horas en Book (Figma)
  for (const r of await db.select().from(T).where(and(eq(T.page, 'guarderia'), eq(T.title, 'Horarios:')))) {
    const c = (r.content ?? '').split('\n').map(l => {
      const m = l.match(/^([^*:]+:)(\s.*)$/);
      return m ? `**${m[1]}**${m[2]}` : l;
    }).join('\n');
    if (c !== r.content) { await db.update(T).set({ content: c }).where(eq(T.id, r.id)); console.log('guarderia · Horarios → días en negrita'); }
    else console.log('guarderia · Horarios → ya estaba');
  }

  // Avisos "sin actividades" (Figma: Gimnasio y todas las categorías de Actividades muestran solo el mensaje)
  for (const [page, title] of [['ui-gimnasio', 'Aviso sin actividades'], ['ui-actividades', 'Aviso actividades no disponibles']] as const) {
    const rows = await db.update(T).set({ active: true }).where(and(eq(T.page, page), eq(T.block, 'switch'), eq(T.title, title))).returning();
    console.log(`${page} · ${title} → ${rows.length ? 'activo' : 'NO existe'}`);
  }
  // Guardería: título de cabecera como en el Figma
  const g = await db.update(T).set({ pageTitle: 'Guardería de Niños' }).where(eq(T.page, 'guarderia')).returning();
  console.log(`guarderia · título → Guardería de Niños (${g.length} bloques)`);
  process.exit(0);
})();
