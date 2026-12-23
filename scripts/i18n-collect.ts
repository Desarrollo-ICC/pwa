// Junta los textos a traducir: el rastreo de pantallas (textos tal como aparecen en el DOM) más los
// textos de la base (por si alguna pantalla o estado no se rastreó). Escribe los que aún no están
// en scripts/i18n/dict-*.json a un archivo de pendientes.
// Uso: npx tsx scripts/i18n-collect.ts <rastreo.json> <salida.json>
import './_env';
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { db } from '../lib/db/index';
import * as S from '../lib/db/schema';

const hasWords = (s: string) => /\p{L}{2}/u.test(s);
(async () => {
  const out = new Set<string>();
  const add = (s: unknown) => { if (typeof s === 'string') { const t = s.trim(); if (t && hasWords(t) && !/^(https?:\/\/|\/)\S*$/.test(t)) out.add(t); } };
  // líneas de un contenido tal como las pinta RichText (sin marcadores de viñeta, numeral o negrita)
  const addContent = (s: unknown) => {
    if (typeof s !== 'string') return;
    add(s);
    for (const l of s.split('\n')) {
      const line = l.replace(/^\s*-\s+/, '').replace(/^#{1,3}\S+\s+/, '').replace(/^\s*\d+\.\s+/, '').replace(/^[A-Z]\.\s+/, '').replace(/^@/, '');
      for (const part of line.split(/\*\*|__/)) add(part);
      const m = line.split(/\s+—\s+/); if (m.length > 1) m.forEach(add);
      const st = line.match(/^(.+?·.+?)\s+—\s+(.+)$/); if (st) { add(st[1].replace(' · ', ' | ')); add(st[2]); }
    }
  };
  if (process.argv[2]) {
    const crawl = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Record<string, string[]>;
    for (const list of Object.values(crawl)) list.forEach(add);
  }
  const nCrawl = out.size;
  const each = async (t: Parameters<typeof db.select>[0] extends never ? never : any, plain: string[], rich: string[]) => {
    for (const r of await db.select().from(t) as Record<string, unknown>[]) { plain.forEach(k => add(r[k])); rich.forEach(k => addContent(r[k])); }
  };
  for (const r of await db.select().from(S.infoPages)) {
    add(r.pageTitle);
    if (!r.page.startsWith('ui-')) add(r.title);       // en las páginas ui-* el título es la clave, no se muestra
    if (!['link', 'button', 'hero'].includes(r.block)) addContent(r.content);
  }
  await each(S.restaurantItems, ['category', 'subcategory', 'name'], ['description']);
  await each(S.restaurantSchedules, [], ['info']);
  await each(S.activities, ['category', 'name', 'price'], ['description']);
  await each(S.spaServices, ['category', 'name', 'duration'], ['description']);
  await each(S.spaSchedules, ['hours'], []);
  await each(S.gymClasses, ['name', 'schedule', 'price'], ['description']);
  await each(S.familyPrograms, ['name', 'schedule'], ['description']);
  await each(S.roomInfo, ['title'], ['content']);
  await each(S.roomProducts, ['category', 'name'], []);
  await each(S.events, ['title', 'location', 'month'], ['description']);
  await each(S.alerts, ['title'], ['message']);

  const done = new Set<string>();
  const dir = resolve(__dirname, 'i18n');
  for (const f of readdirSync(dir).filter(f => /^dict-.*\.json$/.test(f))) for (const r of JSON.parse(readFileSync(resolve(dir, f), 'utf8'))) done.add(r.es);
  const todo = [...out].filter(s => !done.has(s));
  writeFileSync(process.argv[3] ?? '/dev/stdout', JSON.stringify(todo, null, 1));
  console.error(`rastreo ${nCrawl} · total ${out.size} · ya traducidos ${out.size - todo.length} · pendientes ${todo.length} · ${todo.join('').length} caracteres`);
  process.exit(0);
})();
