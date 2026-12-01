"use client";
import { useState } from "react";

export interface LegendItem { label: string; color: string; definition: string }

/** A legend whose entries open a short definition when clicked. */
export function ChartLegend({ items }: { items: LegendItem[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const cur = items.find((i) => i.label === open);
  return (
    <div style={{ margin: "6px 0 14px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 10px", fontSize: 13 }}>
        {items.map((i) => (
          <button
            key={i.label}
            type="button"
            onClick={() => setOpen(open === i.label ? null : i.label)}
            aria-expanded={open === i.label}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 9px", borderRadius: 14, border: `1px solid ${open === i.label ? "#1a73e8" : "#dadce0"}`, background: open === i.label ? "#e8f0fe" : "#fff", cursor: "pointer", font: "inherit", color: "#202124" }}
          >
            <svg width={12} height={12} aria-hidden="true"><rect width={12} height={12} rx={2} fill={i.color} /></svg>
            {i.label}
          </button>
        ))}
      </div>
      <div className="sm" style={{ marginTop: 8, minHeight: 20, color: cur ? "#202124" : "#5f6368" }} aria-live="polite">
        {cur ? (
          <>
            <b>{cur.label}.</b> {cur.definition}
          </>
        ) : (
          "Click a label to see what it means."
        )}
      </div>
    </div>
  );
}
