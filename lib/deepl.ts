import { db } from "@/lib/db";
import { systemSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

type TranslationFields = {
  name?: string;
  description?: string;
  title?: string;
  content?: string;
  message?: string;
};

type TranslationResult = {
  en: TranslationFields;
  pt: TranslationFields;
};

async function translateText(
  text: string,
  targetLang: string,
  apiUrl: string,
  apiKey: string,
): Promise<string> {
  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `DeepL-Auth-Key ${apiKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        text,
        source_lang: "ES",
        target_lang: targetLang,
      }).toString(),
    });
    if (!res.ok) return text;
    const data = await res.json();
    return (data.translations?.[0]?.text as string) ?? text;
  } catch {
    return text;
  }
}

export async function autoTranslate(
  fields: TranslationFields,
): Promise<TranslationResult> {
  // Prefer DB-stored key over env variable
  let apiKey = process.env.DEEPL_API_KEY;
  let plan = process.env.DEEPL_FREE_API !== "false" ? "free" : "pro";

  try {
    const [keyRow] = await db.select().from(systemSettings).where(eq(systemSettings.key, "deepl_api_key")).limit(1);
    const [planRow] = await db.select().from(systemSettings).where(eq(systemSettings.key, "deepl_plan")).limit(1);
    const [enabledRow] = await db.select().from(systemSettings).where(eq(systemSettings.key, "translation_enabled")).limit(1);
    if (keyRow?.value) apiKey = keyRow.value;
    if (planRow?.value) plan = planRow.value;
    if (enabledRow?.value === "false") return { en: {}, pt: {} };
  } catch {
    // fall through to env vars
  }

  if (!apiKey) return { en: {}, pt: {} };

  const apiUrl = plan === "free"
    ? "https://api-free.deepl.com/v2/translate"
    : "https://api.deepl.com/v2/translate";

  const entries = Object.entries(fields).filter(([, v]) => typeof v === "string" && v.trim());

  const results = await Promise.all(
    entries.flatMap(([key, value]) => [
      translateText(value as string, "EN", apiUrl, apiKey).then((t) => ({
        lang: "en" as const,
        key,
        value: t,
      })),
      translateText(value as string, "PT", apiUrl, apiKey).then((t) => ({
        lang: "pt" as const,
        key,
        value: t,
      })),
    ]),
  );

  const en: TranslationFields = {};
  const pt: TranslationFields = {};

  for (const r of results) {
    if (r.lang === "en") (en as Record<string, string>)[r.key] = r.value;
    else (pt as Record<string, string>)[r.key] = r.value;
  }

  return { en, pt };
}

// Traduce una lista de textos a un idioma (para el diccionario de la PWA).
// Devuelve null si no hay clave de DeepL configurada o la traducción está desactivada.
export async function translateList(texts: string[], lang: "en" | "pt"): Promise<(string | null)[] | null> {
  let apiKey = process.env.DEEPL_API_KEY;
  let plan = process.env.DEEPL_FREE_API !== "false" ? "free" : "pro";
  try {
    const rows = await db.select().from(systemSettings);
    const get = (k: string) => rows.find(r => r.key === k)?.value;
    if (get("deepl_api_key")) apiKey = get("deepl_api_key")!;
    if (get("deepl_plan")) plan = get("deepl_plan")!;
    if (get("translation_enabled") === "false") return null;
  } catch {
    // sin tabla de ajustes: se usan las variables de entorno
  }
  if (!apiKey || texts.length === 0) return null;
  const apiUrl = plan === "free" ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";
  try {
    const body = new URLSearchParams({ source_lang: "ES", target_lang: lang === "en" ? "EN-US" : "PT-BR", preserve_formatting: "1" });
    for (const t of texts) body.append("text", t);
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!res.ok) return null;
    const data = await res.json() as { translations?: { text: string }[] };
    return texts.map((_, i) => data.translations?.[i]?.text ?? null);
  } catch {
    return null;
  }
}
