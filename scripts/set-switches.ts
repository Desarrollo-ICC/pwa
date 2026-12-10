// Activa o desactiva los avisos de temporada (bloques "switch" de info_pages).
// Uso: npx tsx scripts/set-switches.ts off   |   bash scripts/prod.sh scripts/set-switches.ts off
import './_env';
import { eq } from 'drizzle-orm';
import { db } from '../lib/db/index';
import { infoPages as T } from '../lib/db/schema';

(async () => {
  const active = process.argv[2] === 'on';
  if (!['on', 'off'].includes(process.argv[2] ?? '')) { console.error('Uso: set-switches.ts on|off'); process.exit(1); }
  const rows = await db.update(T).set({ active }).where(eq(T.block, 'switch')).returning();
  for (const r of rows) console.log(`${r.page} · ${r.title} → ${r.active ? 'activo' : 'apagado'}`);
  process.exit(0);
})();
