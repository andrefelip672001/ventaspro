import Link from "next/link";
import { LEMA } from "@/lib/data";

export function Logo({ light = false, size = "md", lema = false }: { light?: boolean; size?: "sm" | "md"; lema?: boolean }) {
  const big = size === "md";
  const fondo = light ? "#FFFFFF" : "#6A1FBF";
  const trazo = light ? "#6A1FBF" : "#FFFFFF";
  return (
    <Link href="/" className="inline-flex flex-col leading-none" aria-label="AKOMO, inicio">
      <span className="flex items-center gap-2">
        <svg viewBox="0 0 32 32" className={big ? "h-8 w-8" : "h-7 w-7"} aria-hidden="true">
          <rect width="32" height="32" rx="9" fill={fondo} />
          <path d="M8 24 16 8l8 16" fill="none" stroke={trazo} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11.8 19h8.4" stroke="#FF8A00" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span className={`font-black tracking-[0.12em] ${big ? "text-2xl" : "text-xl"} ${light ? "text-white" : "text-ink"}`}>AKOMO</span>
      </span>
      {lema && <span className={`mt-2 text-[11px] font-medium ${light ? "text-white/80" : "text-ink-muted"}`}>{LEMA}</span>}
    </Link>
  );
}
