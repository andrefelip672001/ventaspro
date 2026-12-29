import Link from "next/link";
import { ChevronRight } from "lucide-react";

// Franja bajo el encabezado, con círculos decorativos, para que la portada llame a comprar.
export function FranjaPromo() {
  return (
    <div className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-r from-brand-dark via-brand to-[#7B28CC] px-4 pb-4 pt-3.5 text-white">
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,.13) 0 13px, transparent 14px)", backgroundSize: "58px 58px", backgroundPosition: "8px 4px" }}
      />
      <div className="container-page relative flex items-center gap-3 !px-0">
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-black leading-none tracking-tight sm:text-3xl">SÚPER OFERTAS</p>
          <span className="mt-1.5 inline-block -rotate-1 rounded-lg bg-sol px-2.5 py-0.5 text-xs font-black text-ink">Compara y ahorra</span>
        </div>
        <Link href="/buscar/" className="inline-flex shrink-0 items-center gap-0.5 rounded-xl bg-brand-deep px-4 py-2.5 text-sm font-bold text-white shadow-lg ring-1 ring-white/20">
          Ir <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
