"use client";

import { usePathname, useRouter } from "next/navigation";
import { TOWNS } from "@/lib/towns";

export default function TownSelect() {
  const path = usePathname();
  const router = useRouter();
  const current = path.match(/^\/town\/([^/]+)/)?.[1] ?? "shelton";
  return (
    <select
      className="sel"
      aria-label="Town"
      value={current}
      onChange={(e) => {
        const rest = path.match(/^\/town\/[^/]+(\/.*)?$/)?.[1] ?? "";
        router.push(`/town/${e.target.value}${rest}`);
      }}
    >
      {TOWNS.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ))}
    </select>
  );
}
