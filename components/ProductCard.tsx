import Link from "next/link";
import { MapPin, Package, Store } from "lucide-react";
import { nombreTienda, type Producto } from "@/lib/tipos";

export function ProductCard({ p, masBarato = false, vendedores = 1 }: { p: Producto; masBarato?: boolean; vendedores?: number }) {
  const href = `/producto/?id=${p.id}`;
  return (
    <article className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-card">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-surface text-ink-muted" aria-label={`Ver ${p.titulo}`}>
        {p.fotos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.fotos[0]} alt={p.titulo} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center">
            <Package className="h-12 w-12" strokeWidth={1.25} aria-hidden="true" />
          </span>
        )}
        {masBarato && (
          <span className="absolute left-2 top-2 rounded-full bg-green-600 px-2 py-0.5 text-[11px] font-bold text-white">Más barato</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-2.5">
        <p className="text-lg font-extrabold leading-none text-brand">$ {Number(p.precio).toFixed(2)}</p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm leading-snug">
          <Link href={href}>{p.titulo}</Link>
        </h3>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-ink-muted">
          <Store className="h-3 w-3 shrink-0" aria-hidden="true" /> <span className="truncate">{nombreTienda(p)}</span>
        </p>
        {p.profiles?.ciudad && (
          <p className="flex items-center gap-1 truncate text-xs text-ink-muted">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" /> <span className="truncate">{p.profiles.ciudad}</span>
          </p>
        )}
        {vendedores > 1 && (
          <Link href={href} className="mt-2 rounded-lg bg-brand-soft px-2 py-1.5 text-center text-xs font-semibold text-brand">
            Comparar {vendedores} vendedores
          </Link>
        )}
      </div>
    </article>
  );
}
