"use client";
import { useEffect } from "react";

// Traductor de la capa de presentación.
// El contenido vive en español en la base de datos; el diccionario (tabla i18n_strings) mapea cada
// texto en español a inglés / portugués. Este componente reemplaza el texto en pantalla por su
// traducción y vigila los cambios del DOM, así cubre todas las pantallas sin tocar su lógica
// (que usa los textos en español como claves). Lo que no esté en el diccionario queda en español
// y se pide al servidor, que lo traduce con DeepL si hay una clave configurada.

type Lang = "en" | "pt";
const VERSION = 1;
const cacheKey = (l: Lang) => `htch_i18n_${l}_v${VERSION}`;
const ATTRS = ["placeholder", "aria-label", "alt", "title"] as const;
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE"]);
const hasWords = (s: string) => /\p{L}{2}/u.test(s);

export default function DomTranslator({ locale }: { locale: string }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    if (locale !== "en" && locale !== "pt") return;
    const lang: Lang = locale;

    let dict: Record<string, string> = {};
    try { dict = JSON.parse(localStorage.getItem(cacheKey(lang)) ?? "{}"); } catch { /* caché corrupta */ }

    // nodo → texto original en español y el traducido que se escribió
    const texts = new Map<Text, { orig: string; shown: string }>();
    const attrs = new Map<Element, Record<string, { orig: string; shown: string }>>();
    const asked = new Set<string>();
    let pending: string[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    const lookup = (raw: string): string | null => {
      const key = raw.trim();
      if (!key || !hasWords(key)) return null;
      const tr = dict[key];
      if (tr !== undefined) return tr === key ? null : raw.replace(key, tr);
      if (!asked.has(key)) { asked.add(key); pending.push(key); schedule(); }
      return null;
    };

    const doText = (n: Text) => {
      const parent = n.parentElement;
      if (!parent || SKIP.has(parent.tagName) || parent.closest("[data-no-i18n]")) return;
      const rec = texts.get(n);
      const now = n.nodeValue ?? "";
      if (rec && now === rec.shown) return;          // sigue mostrando nuestra traducción
      const orig = now;                               // React escribió un texto nuevo (o es la primera vez)
      const tr = lookup(orig);
      if (tr !== null) { texts.set(n, { orig, shown: tr }); n.nodeValue = tr; }
      else texts.delete(n);
    };

    const doAttrs = (el: Element) => {
      for (const a of ATTRS) {
        const now = el.getAttribute(a);
        if (!now) continue;
        const rec = attrs.get(el)?.[a];
        if (rec && now === rec.shown) continue;
        const tr = lookup(now);
        if (tr !== null) {
          attrs.set(el, { ...(attrs.get(el) ?? {}), [a]: { orig: now, shown: tr } });
          el.setAttribute(a, tr);
        }
      }
    };

    const walk = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) { doText(root as Text); return; }
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      const el = root as Element;
      if (SKIP.has(el.tagName) || el.closest("[data-no-i18n]")) return;
      doAttrs(el);
      el.querySelectorAll("[placeholder],[aria-label],[alt],[title]").forEach(doAttrs);
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) doText(n as Text);
    };

    // Vuelve a pasar por los textos que quedaron en español (llegó diccionario nuevo)
    const retranslate = () => { asked.clear(); pending = []; walk(document.body); };

    function schedule() {
      if (timer) return;
      timer = setTimeout(async () => {
        timer = null;
        const batch = pending.splice(0, 40);
        if (!batch.length || stopped) return;
        try {
          const r = await fetch("/api/i18n", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, texts: batch }) });
          const d = (await r.json()) as { dict?: Record<string, string> };
          const got = Object.keys(d.dict ?? {});
          if (got.length && !stopped) {
            Object.assign(dict, d.dict);
            try { localStorage.setItem(cacheKey(lang), JSON.stringify(dict)); } catch { /* sin espacio */ }
            const again = pending; pending = [];
            walk(document.body);
            pending = [...new Set([...again, ...pending])];
          }
        } catch { /* sin red: queda en español */ }
        if (pending.length) schedule();
      }, 800);
    }

    const obs = new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === "characterData") doText(m.target as Text);
        else if (m.type === "attributes") doAttrs(m.target as Element);
        else m.addedNodes.forEach(walk);
      }
    });
    const start = () => obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });

    // 1) con lo que haya en caché, de inmediato; 2) con el diccionario fresco del servidor
    const hadCache = Object.keys(dict).length > 0;
    if (hadCache) { walk(document.body); start(); }
    fetch(`/api/i18n?lang=${lang}`)
      .then(r => r.json())
      .then((d: { dict?: Record<string, string> }) => {
        if (stopped) return;
        dict = { ...(d.dict ?? {}) };
        try { localStorage.setItem(cacheKey(lang), JSON.stringify(dict)); } catch { /* sin espacio */ }
        if (hadCache) retranslate(); else { walk(document.body); start(); }
      })
      .catch(() => { if (!hadCache && !stopped) start(); });

    return () => {
      // al cambiar de idioma: se restituye el español y el efecto siguiente traduce de nuevo
      stopped = true;
      obs.disconnect();
      if (timer) clearTimeout(timer);
      for (const [n, rec] of texts) if (n.nodeValue === rec.shown) n.nodeValue = rec.orig;
      for (const [el, map] of attrs) for (const [a, rec] of Object.entries(map)) if (el.getAttribute(a) === rec.shown) el.setAttribute(a, rec.orig);
    };
  }, [locale]);

  return null;
}
