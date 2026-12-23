import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  i18nStrings, infoPages, restaurantItems, restaurantSchedules, activities, spaServices, spaSchedules,
  gymClasses, familyPrograms, roomInfo, roomProducts, events, alerts,
} from "@/lib/db/schema";
import { translateList } from "@/lib/deepl";

export const dynamic = "force-dynamic";

const LANGS = ["en", "pt"] as const;
type Lang = (typeof LANGS)[number];
const isLang = (l: unknown): l is Lang => LANGS.includes(l as Lang);
const md5 = (s: string) => createHash("md5").update(s).digest("hex");

// GET /api/i18n?lang=en → { dict: { "texto en español": "translation", … } }
export async function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get("lang");
  if (!isLang(lang)) return NextResponse.json({ dict: {} });
  const rows = await db.select({ source: i18nStrings.source, text: i18nStrings.text }).from(i18nStrings).where(eq(i18nStrings.lang, lang));
  const dict: Record<string, string> = {};
  for (const r of rows) dict[r.source] = r.text;
  return NextResponse.json({ dict });
}

// Todo el texto editable del sitio, para aceptar solo traducciones de contenido real
// (el endpoint es público: así nadie puede usarlo para traducir texto arbitrario con la cuenta de DeepL).
let corpus: { at: number; text: string } | null = null;
async function getCorpus(): Promise<string> {
  if (corpus && Date.now() - corpus.at < 60_000) return corpus.text;
  const parts: (string | null)[] = [];
  const push = (rows: Record<string, unknown>[], keys: string[]) => { for (const r of rows) for (const k of keys) parts.push(r[k] as string | null); };
  push(await db.select().from(infoPages), ["pageTitle", "title", "content"]);
  push(await db.select().from(restaurantItems), ["category", "subcategory", "name", "description", "price"]);
  push(await db.select().from(restaurantSchedules), ["info"]);
  push(await db.select().from(activities), ["category", "name", "description", "price"]);
  push(await db.select().from(spaServices), ["category", "name", "description", "duration", "price"]);
  push(await db.select().from(spaSchedules), ["hours"]);
  push(await db.select().from(gymClasses), ["name", "description", "price", "schedule"]);
  push(await db.select().from(familyPrograms), ["name", "description", "schedule"]);
  push(await db.select().from(roomInfo), ["title", "content"]);
  push(await db.select().from(roomProducts), ["category", "name"]);
  push(await db.select().from(events), ["title", "description", "location", "month"]);
  push(await db.select().from(alerts), ["title", "message"]);
  corpus = { at: Date.now(), text: parts.filter(Boolean).join("\n") };
  return corpus.text;
}

// POST /api/i18n { lang, texts: string[] } → { dict } con las traducciones nuevas.
// Se llama cuando la pantalla muestra un texto que aún no está en el diccionario (p. ej. algo recién
// editado en el admin). Solo traduce si hay clave de DeepL configurada; si no, responde vacío.
export async function POST(req: Request) {
  let body: { lang?: unknown; texts?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ dict: {} }); }
  if (!isLang(body.lang) || !Array.isArray(body.texts)) return NextResponse.json({ dict: {} });
  const lang = body.lang;

  const text = await getCorpus();
  const wanted = [...new Set(body.texts.filter((t): t is string => typeof t === "string"))]
    .filter(t => t.length >= 2 && t.length <= 4000 && /\p{L}{2}/u.test(t) && text.includes(t))
    .slice(0, 40);
  if (wanted.length === 0) return NextResponse.json({ dict: {} });

  // puede que otro visitante ya las haya pedido
  const dict: Record<string, string> = {};
  const hashes = wanted.map(md5);
  const known = await db.select().from(i18nStrings).where(sql`${i18nStrings.lang} = ${lang} and ${i18nStrings.hash} in ${hashes}`);
  for (const k of known) dict[k.source] = k.text;
  const todo = wanted.filter(t => !(t in dict));
  if (todo.length === 0) return NextResponse.json({ dict });

  const out = await translateList(todo, lang);
  if (!out) return NextResponse.json({ dict });
  for (let i = 0; i < todo.length; i++) {
    const tr = out[i];
    if (!tr) continue;
    dict[todo[i]] = tr;
    await db.execute(sql`insert into i18n_strings (lang, hash, source, text, auto) values (${lang}, ${md5(todo[i])}, ${todo[i]}, ${tr}, true)
      on conflict (lang, hash) do nothing`);
  }
  return NextResponse.json({ dict });
}
