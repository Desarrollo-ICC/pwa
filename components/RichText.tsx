"use client";
import React from "react";

// Renderizado de texto de contenido (feedback DSÑ 06-08):
// - **texto** → negrita
// - líneas que empiezan con "- " → viñetas
// - líneas que empiezan con "1. " → lista numerada
// - resto → párrafos (respeta líneas en blanco)

// **texto** → Bold; __texto__ → Semibold (el Figma usa ambos pesos; mismo color que el párrafo)
export function inline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**")
      ? <strong key={i} className="font-bold">{p.slice(2, -2)}</strong>
      : p.startsWith("__") && p.endsWith("__")
        ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>
        : <React.Fragment key={i}>{p}</React.Fragment>
  );
}

// `loose`: interlineado 24px (Figma: bloques con line-height 150%)
// `tight`: viñetas con el texto a 18px (Figma: listas con interlineado auto, p. ej. Políticas del Hotel)
export default function RichText({ text, className, loose, tight }: { text: string; className?: string; loose?: boolean; tight?: boolean }) {
  const lines = (text ?? "").split("\n");
  const out: React.ReactNode[] = [];
  let i = 0, key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*-\s+/.test(line)) {
      // "- " viñeta; "  - " (con sangría) viñeta anidada
      const items: { text: string; nested: boolean }[] = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
        items.push({ text: lines[i].replace(/^\s*-\s+/, ""), nested: /^\s{2,}-/.test(lines[i]) });
        i++;
      }
      const base = tight ? "max-md:ml-[4px] md:ml-[10px]" : "ml-[10px]";
      out.push(
        <ul key={key++} className="flex flex-col md:gap-1.5 md:my-1.5">
          {items.map((it, j) => (
            <li key={j} className={`flex items-start gap-2.5 ${it.nested ? "pl-[24px]" : ""}`}>
              <span className={`w-1 h-1 bg-[#54432B] shrink-0 ${loose ? "mt-[10px]" : "mt-[8px]"} md:mt-[10px] ${base}`} />
              <span>{inline(it.text)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numeral explícito tal como lo muestra el Figma: "#1. …" (nivel 1), "##a. …" (nivel 2), "###i. …" (nivel 3)
    const marked = line.match(/^(#{1,3})(\S+)\s+(.*)$/);
    if (marked) {
      const level = marked[1].length;
      out.push(
        <p key={key++} className="flex" style={{ paddingLeft: level === 1 ? 0 : level === 2 ? 24 : 36 }}>
          <span className="shrink-0" style={level === 3 ? { width: 24, textAlign: "right", marginRight: 6 } : { width: level === 1 ? 18 : 17 }}>{marked[2]}</span>
          <span>{inline(marked[3])}</span>
        </p>
      );
      i++;
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s+/, ""));
      out.push(
        // sangría francesa: el número cuelga y el texto queda alineado (Figma)
        <ol key={key++} className="flex flex-col md:gap-1 md:my-1.5" style={{ listStyleType: "decimal", paddingLeft: 22 }}>
          {items.map((it, j) => <li key={j}>{inline(it)}</li>)}
        </ol>
      );
      continue;
    }

    if (line.trim() === "") { out.push(<div key={key++} className={`${loose ? "h-[24px]" : "h-[21px]"} md:h-2`} />); i++; continue; }

    // Párrafo enumerado con letra ("A. …"): sangría francesa como el Figma
    const lettered = line.match(/^([A-Z])\.\s+(.*)$/);
    if (lettered) {
      out.push(
        <p key={key++} className="flex gap-2">
          <span className="shrink-0">{lettered[1]}.</span>
          <span>{inline(lettered[2])}</span>
        </p>
      );
      i++;
      continue;
    }

    out.push(<p key={key++}>{inline(line)}</p>);
    i++;
  }

  return (
    <div className={`d-body ${className ?? `text-[#54432B] text-[16px] ${loose ? "leading-[24px]" : "leading-[21px]"}`}`} style={{ fontFamily: "'Cooper Hewitt', sans-serif" }}>
      {out}
    </div>
  );
}
