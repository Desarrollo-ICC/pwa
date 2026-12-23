"use client";
import { useState } from "react";
import { Pencil, Trash2, Plus, Save, X, Loader2, ExternalLink } from "lucide-react";
import SectionTexts from "@/components/admin/SectionTexts";

interface Item { id: number; season: string; category: string; name: string; description: string | null; price: string | null; active: boolean; image: string | null; }
interface Switch { id: number; page: string; pageTitle: string; block: string; title: string | null; content: string | null; image: string | null; active: boolean; order: number; }

// Grupos de precios de Ski Rental (viven en `activities`, categorías "SKI –")
const GROUPS = [
  { cat: "SKI – Renta por Día", label: "Renta por Día" },
  { cat: "SKI – Renta Semanal", label: "Renta por Semana" },
  { cat: "SKI – Servicios", label: "Servicios" },
];

// Pantallas de la sección Ski que tienen aviso de fuera de temporada
const SCREENS = [
  { page: "ui-ski-rental", label: "Ski Rental", href: "/ski-rental" },
  { page: "guarda-ski", label: "Guarda Ski", href: "/info/guarda-ski" },
  { page: "clases-ski", label: "Clases de Ski y Snowboard", href: "/info/clases-ski" },
  { page: "ui-centro-ski", label: "Centro de Ski", href: "/actividades?cat=Centro%20de%20Ski" },
];
const OFF_DEFAULT = "Servicio disponible sólo en temporada de ski.";

function ActiveToggle({ active, onChange, on = "Habilitado", off = "Deshabilitado" }: { active: boolean; onChange: (v: boolean) => void; on?: string; off?: string }) {
  return (
    <button type="button" role="switch" aria-checked={active} onClick={() => onChange(!active)} className="flex items-center gap-2 shrink-0">
      <span className={`text-[11px] font-medium ${active ? "text-[#1B4332]" : "text-gray-400"}`}>{active ? on : off}</span>
      <span className={`relative inline-block w-9 h-5 rounded-full transition-colors ${active ? "bg-[#1B4332]" : "bg-gray-300"}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${active ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}

function EditModal({ item, onSave, onClose }: { item: Partial<Item>; onSave: (d: Partial<Item>) => Promise<void>; onClose: () => void }) {
  const [form, setForm] = useState({ ...item });
  const [saving, setSaving] = useState(false);
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-900">{item.id ? "Editar ítem" : "Nuevo ítem"}</h3>
          <button onClick={onClose}><X size={18} className="text-gray-400" /></button>
        </div>
        <div className="flex flex-col gap-3">
          <div>
            <label className="text-[12px] font-semibold text-gray-600 mb-1 block">Grupo</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[14px]" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {GROUPS.map(g => <option key={g.cat} value={g.cat}>{g.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[12px] font-semibold text-gray-600 mb-1 block">Nombre</label>
            <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[14px]" value={form.name ?? ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <label className="text-[12px] font-semibold text-gray-600 mb-1 block">Precio</label>
            <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[14px]" value={form.price ?? ""} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-[14px] font-medium text-gray-600">Cancelar</button>
          <button
            disabled={saving || !(form.name ?? "").trim()}
            onClick={async () => { setSaving(true); await onSave(form); setSaving(false); }}
            className="flex-1 bg-[#1B4332] text-white rounded-xl py-2.5 text-[14px] font-medium flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SkiAdminClient({ initialItems, initialSwitches }: { initialItems: Item[]; initialSwitches: Switch[] }) {
  const [items, setItems] = useState(initialItems);
  const [switches, setSwitches] = useState(initialSwitches);
  const [editing, setEditing] = useState<Partial<Item> | null>(null);
  const [msgDraft, setMsgDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const handleSave = async (data: Partial<Item>) => {
    const isNew = !data.id;
    const res = await fetch("/api/admin/actividades", { method: isNew ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, season: "invierno", description: data.description ?? null, image: data.image ?? null }) });
    const json = res.ok ? await res.json() : null;
    if (!json?.activity) { alert("Error al guardar. Intenta de nuevo."); return; }
    setItems(s => (isNew ? [...s, json.activity] : s.map(x => (x.id === json.activity.id ? json.activity : x))));
    setEditing(null);
  };

  const handleToggle = async (ids: number[], active: boolean) => {
    setItems(s => s.map(x => (ids.includes(x.id) ? { ...x, active } : x)));
    await Promise.all(ids.map(id => fetch("/api/admin/actividades", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, active }) })));
  };

  const handleDelete = async (id: number) => {
    if (!confirm("¿Eliminar este ítem?")) return;
    await fetch("/api/admin/actividades", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setItems(s => s.filter(x => x.id !== id));
  };

  // Aviso de fuera de temporada por pantalla (bloque "switch" de la página)
  const saveSwitch = async (screen: typeof SCREENS[number], patch: { active?: boolean; content?: string }) => {
    setBusy(screen.page);
    const sw = switches.find(s => s.page === screen.page);
    const res = sw
      ? await fetch("/api/admin/info-pages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...sw, ...patch }) })
      : await fetch("/api/admin/info-pages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page: screen.page, pageTitle: screen.label, block: "switch", title: "Aviso fuera de temporada", content: patch.content ?? OFF_DEFAULT, active: patch.active ?? false, order: 99 }) });
    setBusy(null);
    if (!res.ok) { alert("Error al guardar"); return; }
    const { block } = await res.json();
    setSwitches(s => (sw ? s.map(x => (x.id === block.id ? block : x)) : [...s, block]));
    setMsgDraft(d => { const n = { ...d }; delete n[screen.page]; return n; });
  };

  const noneActive = items.every(i => !i.active);

  return (
    <div className="p-6">
      <h1 className="text-[22px] font-bold text-gray-900 mb-6">Ski</h1>

      <SectionTexts
        groups={[
          { page: "ski", label: "Menú Ski (accesos)", pageTitle: true },
          { page: "ui-ski-rental", label: "Ski Rental" },
          { page: "ui-centro-ski", label: "Centro de Ski" },
          { page: "guarda-ski", label: "Guarda Ski", pageTitle: true, only: () => false },
          { page: "clases-ski", label: "Clases de Ski y Snowboard", pageTitle: true, only: () => false },
        ]}
        ensure={[{ page: "ui-centro-ski", pageTitle: "Centro de Ski (textos)", title: "Título", label: "Título", fallback: "Centro de Ski" }]}
      />

      {/* ── Fuera de temporada ── */}
      <div className="mb-8">
        <h2 className="font-semibold text-gray-600 text-[13px] uppercase tracking-wide mb-1">Fuera de temporada</h2>
        <p className="text-gray-400 text-[12px] mb-3">Al activar el aviso, la pantalla oculta su contenido y muestra solo el mensaje.</p>
        <div className="flex flex-col gap-2">
          {SCREENS.map(screen => {
            const sw = switches.find(s => s.page === screen.page);
            const msg = msgDraft[screen.page] ?? sw?.content ?? OFF_DEFAULT;
            const dirty = msgDraft[screen.page] !== undefined && msgDraft[screen.page] !== (sw?.content ?? OFF_DEFAULT);
            return (
              <div key={screen.page} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <p className="font-medium text-gray-900 text-[14px] flex items-center gap-2">
                    {screen.label}
                    <a href={screen.href} target="_blank" rel="noreferrer" className="text-gray-400 hover:text-[#1B4332]"><ExternalLink size={13} /></a>
                  </p>
                  {busy === screen.page
                    ? <Loader2 size={15} className="animate-spin text-gray-400" />
                    : <ActiveToggle active={!!sw?.active} on="Aviso activo" off="Aviso apagado" onChange={v => saveSwitch(screen, { active: v })} />}
                </div>
                <div className="flex gap-2">
                  <input value={msg} onChange={e => setMsgDraft(d => ({ ...d, [screen.page]: e.target.value }))} className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#1B4332]" />
                  <button disabled={!dirty} onClick={() => saveSwitch(screen, { content: msg })} className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium ${dirty ? "bg-[#1B4332] text-white" : "bg-gray-100 text-gray-400"}`}>
                    <Save size={13} /> Guardar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-gray-400 text-[12px] mt-2">El contenido de Guarda Ski y Clases de Ski se edita en <a href="/admin/info-pages" className="underline text-[#1B4332]">Páginas de Información</a>.</p>
      </div>

      {/* ── Ski Rental: precios ── */}
      <h2 className="font-semibold text-gray-600 text-[13px] uppercase tracking-wide mb-1">Ski Rental — precios</h2>
      <p className="text-gray-400 text-[12px] mb-4">
        {noneActive
          ? "No hay ítems habilitados: la pantalla Ski Rental muestra el aviso de fuera de temporada."
          : "Si se deshabilitan todos los ítems, la pantalla Ski Rental muestra el aviso de fuera de temporada."}
      </p>
      {GROUPS.map(g => {
        const rows = items.filter(i => i.category === g.cat);
        return (
          <div key={g.cat} className="mb-6">
            <div className="flex items-center justify-between gap-3 mb-2">
              <h3 className="font-semibold text-gray-700 text-[13px] uppercase tracking-wide">{g.label}</h3>
              <div className="flex items-center gap-3">
                {rows.length > 0 && <ActiveToggle active={rows.some(r => r.active)} onChange={v => handleToggle(rows.map(r => r.id), v)} />}
                <button onClick={() => setEditing({ category: g.cat, active: true })} className="flex items-center gap-1 text-[#1B4332] border border-[#1B4332]/30 rounded-lg px-2.5 py-1 text-[12px] font-medium hover:bg-[#1B4332]/5">
                  <Plus size={13} /> Agregar
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {rows.length === 0 && <p className="text-gray-400 text-[12px] bg-white border border-dashed border-gray-200 rounded-xl px-4 py-3">Sin ítems en este grupo.</p>}
              {rows.map(r => (
                <div key={r.id} className={`bg-white rounded-xl px-4 py-3 border border-gray-100 shadow-sm flex justify-between items-center gap-3 ${r.active ? "" : "opacity-60"}`}>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-[14px]">{r.name}</p>
                    {r.price && <p className="text-[#1B4332] font-semibold text-[12px]">{r.price}</p>}
                  </div>
                  <div className="flex gap-2 shrink-0 items-center">
                    <ActiveToggle active={r.active} onChange={v => handleToggle([r.id], v)} />
                    <button onClick={() => setEditing(r)} className="p-1.5 text-gray-400 hover:text-gray-700"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(r.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {editing && <EditModal item={editing} onSave={handleSave} onClose={() => setEditing(null)} />}
    </div>
  );
}
