"use client";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Save, Check } from "lucide-react";

// Panel "Nombres y textos" de una sección del admin.
// Edita en línea los textos de interfaz guardados en Páginas de Información (páginas ui-* y menús),
// para que títulos y subtítulos se cambien desde la misma sección a la que pertenecen.

interface Block {
  id: number; page: string; pageTitle: string; block: string;
  title: string | null; content: string | null; image: string | null;
  active: boolean; order: number;
}

export interface TextGroup {
  /** Página de info_pages (p. ej. "ui-restaurantes") */
  page: string;
  /** Título del grupo en el panel */
  label: string;
  /** Filtra por título del bloque */
  only?: (title: string) => boolean;
  /** Permite además renombrar el título de la página (páginas /info/…) */
  pageTitle?: boolean;
}

export interface EnsuredText {
  page: string;
  pageTitle: string;
  /** Clave del bloque (título interno) */
  title: string;
  /** Etiqueta visible en el panel */
  label: string;
  /** Valor que se usa mientras no se edite */
  fallback: string;
}

const EDITABLE = new Set(["text", "note", "list", "intro", "link"]);

export default function SectionTexts({ groups, ensure = [], defaultOpen = false, title = "Nombres y textos de esta sección" }: {
  groups: TextGroup[]; ensure?: EnsuredText[]; defaultOpen?: boolean; title?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (!open || blocks) return;
    fetch("/api/admin/info-pages").then(r => r.json()).then(d => setBlocks(d.blocks ?? [])).catch(() => setBlocks([]));
  }, [open, blocks]);

  const flash = (k: string) => { setDone(k); setTimeout(() => setDone(d => (d === k ? null : d)), 2000); };

  const rows = useMemo(() => {
    if (!blocks) return [];
    return groups.map(g => {
      const items = blocks
        .filter(b => b.page === g.page && EDITABLE.has(b.block) && b.title && (!g.only || g.only(b.title)))
        .sort((a, b) => a.order - b.order);
      const extra = ensure.filter(e => e.page === g.page && !blocks.some(b => b.page === e.page && b.title === e.title));
      const pageTitle = g.pageTitle ? blocks.find(b => b.page === g.page)?.pageTitle ?? "" : null;
      return { g, items, extra, pageTitle };
    });
  }, [blocks, groups, ensure]);

  async function saveBlock(b: Block, value: string) {
    const key = `b${b.id}`;
    setBusy(key);
    // En los accesos (link) el nombre visible es el título; en el resto, el contenido
    const body = b.block === "link" ? { ...b, title: value } : { ...b, content: value };
    const res = await fetch("/api/admin/info-pages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(null);
    if (!res.ok) { alert("Error al guardar"); return; }
    const { block } = await res.json();
    setBlocks(prev => (prev ?? []).map(x => (x.id === block.id ? block : x)));
    setDraft(d => { const n = { ...d }; delete n[key]; return n; });
    flash(key);
  }

  async function createBlock(e: EnsuredText, value: string) {
    const key = `e${e.page}|${e.title}`;
    setBusy(key);
    const res = await fetch("/api/admin/info-pages", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: e.page, pageTitle: blocks?.find(b => b.page === e.page)?.pageTitle ?? e.pageTitle, block: "text", title: e.title, content: value, active: true, order: 90 }),
    });
    setBusy(null);
    if (!res.ok) { alert("Error al guardar"); return; }
    const { block } = await res.json();
    setBlocks(prev => [...(prev ?? []), block]);
    setDraft(d => { const n = { ...d }; delete n[key]; return n; });
    flash(`b${block.id}`);
  }

  async function savePageTitle(page: string, value: string) {
    const key = `p${page}`;
    setBusy(key);
    const res = await fetch("/api/admin/info-pages", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page, pageTitle: value }) });
    setBusy(null);
    if (!res.ok) { alert("Error al guardar"); return; }
    setBlocks(prev => (prev ?? []).map(x => (x.page === page ? { ...x, pageTitle: value } : x)));
    setDraft(d => { const n = { ...d }; delete n[key]; return n; });
    flash(key);
  }

  const field = (key: string, label: string, current: string, onSave: (v: string) => void, placeholder?: string) => {
    const value = draft[key] ?? current;
    const dirty = draft[key] !== undefined && draft[key] !== current;
    const long = value.includes("\n") || value.length > 70;
    return (
      <div key={key} className="flex flex-col gap-1">
        <label className="text-[11px] font-semibold text-gray-500">{label}</label>
        <div className="flex items-start gap-2">
          {long ? (
            <textarea rows={Math.min(6, Math.max(2, Math.ceil(value.length / 70)))} value={value} placeholder={placeholder} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))} className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#1B4332] bg-white" />
          ) : (
            <input value={value} placeholder={placeholder} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))} className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#1B4332] bg-white" />
          )}
          <button
            type="button"
            disabled={!dirty || busy === key}
            onClick={() => onSave(value)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium ${dirty ? "bg-[#1B4332] text-white" : done === key ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-400"}`}
          >
            {busy === key ? <Loader2 size={13} className="animate-spin" /> : done === key ? <Check size={13} /> : <Save size={13} />}
            {done === key && !dirty ? "Guardado" : "Guardar"}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-6 overflow-hidden">
      <button type="button" onClick={() => setOpen(o => !o)} className="w-full flex justify-between items-center px-4 py-3.5 text-left">
        <div>
          <p className="font-semibold text-gray-900 text-[14px]">{title}</p>
          <p className="text-gray-400 text-[12px]">Títulos, subtítulos y textos que ve el huésped en esta sección</p>
        </div>
        {open ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>
      {open && (
        <div className="border-t border-gray-100 px-4 py-4 flex flex-col gap-5">
          {!blocks && <p className="text-gray-400 text-[13px] flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Cargando…</p>}
          {blocks && rows.map(({ g, items, extra, pageTitle }) => (
            (items.length > 0 || extra.length > 0 || pageTitle !== null) && (
              <div key={g.page + g.label} className="flex flex-col gap-3">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-[#1B4332]">{g.label}</p>
                {pageTitle !== null && field(`p${g.page}`, "Título de la página", pageTitle, v => savePageTitle(g.page, v.trim()))}
                {extra.map(e => field(`e${e.page}|${e.title}`, e.label, e.fallback, v => createBlock(e, v)))}
                {items.map(b => {
                  const named = ensure.find(e => e.page === b.page && e.title === b.title);
                  return b.block === "link"
                    ? field(`b${b.id}`, `Nombre del acceso → ${b.content ?? ""}`, b.title ?? "", v => saveBlock(b, v.trim()))
                    : field(`b${b.id}`, named?.label ?? b.title ?? "", b.content ?? "", v => saveBlock(b, v), named?.fallback ?? "(usa el texto por defecto)");
                })}
              </div>
            )
          ))}
        </div>
      )}
    </div>
  );
}
