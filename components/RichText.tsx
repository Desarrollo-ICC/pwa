"use client";
import React from "react";

// Renderizado de texto de contenido (feedback DSÑ 06-08):
// - **texto** → negrita
// - líneas que empiezan con "- " → viñetas
// - líneas que empiezan con "1. " → lista numerada
// - resto → párrafos (respeta líneas en blanco)

function inline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**")
      ? <strong key={i} className="font-bold text-[#3D2B1F]">{p.slice(2, -2)}</strong>
      : <React.Fragment key={i}>{p}</React.Fragment>
  );
}

// `loose`: interlineado 24px (Figma: bloques con line-height 150%)
export default function RichText({ text, className, loose }: { text: string; className?: string; loose?: boolean }) {
  const lines = (text ?? "").split("\n");
  const out: React.ReactNode[] = [];
  let i = 0, key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*-\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*-\s+/, ""));
      out.push(
        <ul key={key++} className="flex flex-col md:gap-1.5 md:my-1.5">
          {items.map((it, j) => (
            <li key={j} className="flex items-start gap-2.5">
              <span className={`w-1 h-1 bg-[#54432B] shrink-0 ${loose ? "mt-[10px]" : "mt-[8px]"} md:mt-[10px] ml-[10px]`} />
              <span>{inline(it)}</span>
            </li>
          ))}
        </ul>
      );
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
