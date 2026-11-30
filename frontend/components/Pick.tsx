"use client";
import { useEffect, useRef, useState } from "react";

type Opt = { value: string; label: string };

// In-app dropdown in the Medi-Flaw style. multi = tick boxes with "Select all" / "Clear".
export default function Pick({ options, value, onChange, multi = false, allLabel = "All", className = "" }: {
  options: Opt[]; value: string[]; onChange: (v: string[]) => void;
  multi?: boolean; allLabel?: string; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  const label = multi
    ? (value.length === 0 ? allLabel : value.length === 1 ? options.find((o) => o.value === value[0])?.label || value[0] : `${value.length} selected`)
    : options.find((o) => o.value === value[0])?.label || allLabel;

  function pick(v: string) {
    if (!multi) { onChange([v]); setOpen(false); return; }
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  }

  return (
    <div ref={box} className={`relative ${className}`}>
      <button type="button" onClick={() => setOpen(!open)}
        className={`input flex w-full items-center justify-between gap-3 text-left ${open ? "border-[#d9b8a6] ring-4 ring-[#f6dccf]/70" : ""}`}>
        <span className="truncate">{label}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
          className={`shrink-0 text-muted transition ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="absolute left-0 z-40 mt-2 w-full min-w-[220px] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_40px_-12px_rgba(60,30,15,0.25)]">
          {multi && (
            <div className="flex items-center justify-between border-b border-line px-3 py-2 text-sm">
              <button type="button" className="font-medium text-brand hover:underline" onClick={() => onChange(options.map((o) => o.value))}>Select all</button>
              <button type="button" className="text-muted hover:text-ink" onClick={() => onChange([])}>Clear</button>
            </div>
          )}
          <div className="max-h-72 overflow-y-auto py-1">
            {options.map((o) => {
              const on = value.includes(o.value);
              return (
                <button type="button" key={o.value} onClick={() => pick(o.value)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[15px] transition hover:bg-sand ${on && !multi ? "font-medium text-brand" : "text-ink"}`}>
                  {multi ? (
                    <span className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] border transition ${on ? "border-brand bg-brand" : "border-[#d9c7ba] bg-white"}`}>
                      {on && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5"><path d="M5 12.5 10 17 19 7" /></svg>}
                    </span>
                  ) : (
                    <span className="w-[18px] shrink-0 text-brand">{on && "✓"}</span>
                  )}
                  <span className="truncate">{o.label}</span>
                </button>
              );
            })}
          </div>
          {multi && (
            <div className="border-t border-line px-3 py-2 text-right">
              <button type="button" className="btn px-4 py-1.5" onClick={() => setOpen(false)}>Done</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
