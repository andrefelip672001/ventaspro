import Link from "next/link";
import { Package } from "lucide-react";
import type { Producto } from "@/lib/tipos";

export function ProductCard({ p }: { p: Producto }) {
  const href = `/producto/?id=${p.id}`;
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card">
      <Link href={href} className="flex h-36 items-center justify-center overflow-hidden bg-surface text-ink-muted" aria-label={`Ver ${p.titulo}`}>
        {p.fotos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.fotos[0]} alt={p.titulo} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <Package className="h-12 w-12" strokeWidth={1.25} aria-hidden="true" />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="min-h-[2.5rem] text-sm font-semibold leading-snug">{p.titulo}</h3>
        <p className="mt-1 text-xs text-ink-muted">
          {p.categorias?.nombre ?? "Producto"} · {p.estado}
        </p>
        <p className="mt-2 text-base font-extrabold text-brand">$ {Number(p.precio).toFixed(2)}</p>
        <Link href={href} className="btn-primary mt-3 w-full">
          Ver producto
        </Link>
      </div>
    </article>
  );
}
