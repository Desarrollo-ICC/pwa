// Crea la tabla del diccionario de traducciones (idempotente).
// Uso: npx tsx scripts/i18n-setup.ts   |   bash scripts/prod.sh scripts/i18n-setup.ts
import './_env';
import { sql } from 'drizzle-orm';
import { db } from '../lib/db/index';

(async () => {
  await db.execute(sql`create table if not exists i18n_strings (
    id serial primary key,
    lang varchar(5) not null,
    hash varchar(32) not null,
    source text not null,
    text text not null,
    auto boolean not null default false,
    updated_at timestamp default now()
  )`);
  await db.execute(sql`create unique index if not exists i18n_strings_lang_hash on i18n_strings (lang, hash)`);
  console.log('i18n_strings → lista');
  process.exit(0);
})();
