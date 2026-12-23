// Carga scripts/i18n/dict-*.json ([{ es, en, pt }]) en el diccionario. Idempotente: pisa las entradas
// existentes del mismo texto fuente (las traducciones revisadas reemplazan a las automáticas).
// Uso: npx tsx scripts/i18n-import.ts   |   bash scripts/prod.sh scripts/i18n-import.ts
import './_env';
import { createHash } from 'crypto';
import { readdirSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { sql } from 'drizzle-orm';
import { db } from '../lib/db/index';

(async () => {
  const dir = resolve(__dirname, 'i18n');
  let n = 0;
  for (const f of readdirSync(dir).filter(f => /^dict-.*\.json$/.test(f)).sort()) {
    const rows = JSON.parse(readFileSync(resolve(dir, f), 'utf8')) as { es: string; en?: string; pt?: string }[];
    for (const r of rows) {
      const hash = createHash('md5').update(r.es).digest('hex');
      for (const lang of ['en', 'pt'] as const) {
        const text = r[lang];
        if (!text) continue;
        await db.execute(sql`insert into i18n_strings (lang, hash, source, text, auto) values (${lang}, ${hash}, ${r.es}, ${text}, false)
          on conflict (lang, hash) do update set text = excluded.text, source = excluded.source, auto = false, updated_at = now()`);
        n++;
      }
    }
    console.log(`${f}: ${rows.length} textos`);
  }
  console.log(`total: ${n} traducciones`);
  process.exit(0);
})();
