"use client";

import Link from "next/link";
import { MapPin, Package, ShoppingCart, Store } from "lucide-react";
import { useCarrito } from "@/lib/carrito";
import { descuento, nombreTienda, type Producto } from "@/lib/tipos";

export function ProductCard({ p, masBarato = false, vendedores = 1 }: { p: Producto; masBarato?: boolean; vendedores?: number }) {
  const { agregar, items } = useCarrito();
  const href = `/producto/?id=${p.id}`;
  const dto = descuento(p);
  const enCarrito = items.find((x) => x.id === p.id)?.cantidad ?? 0;
  const agotado = p.stock <= 0;
  const pocas = p.stock > 0 && p.stock <= 3;

  const comprar = () =>
    agregar({ id: p.id, titulo: p.titulo, precio: Number(p.precio), foto: p.fotos[0] ?? null, vendedor_id: p.vendedor_id, tienda: nombreTienda(p), stock: p.stock });

  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-black/5">
      <div className="relative">
        <Link href={href} className="relative block aspect-square overflow-hidden bg-surface text-ink-muted" aria-label={`Ver ${p.titulo}`}>
          {p.fotos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.fotos[0]} alt={p.titulo} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <Package className="h-12 w-12" strokeWidth={1.25} aria-hidden="true" />
            </span>
          )}
          {dto > 0 && (
            <span className="absolute left-0 top-3 rounded-r-full bg-naranja px-2.5 py-1 text-xs font-black text-white shadow">-{dto}%</span>
          )}
          <span className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1 bg-gradient-to-t from-black/45 to-transparent p-2 pr-14">
            {masBarato && <span className="rounded-full bg-sol px-2 py-0.5 text-[10px] font-black uppercase text-ink">Más barato</span>}
            {pocas && <span className="rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase text-price">¡Últimas {p.stock}!</span>}
            {!masBarato && !pocas && dto > 0 && <span className="rounded-full bg-sol px-2 py-0.5 text-[10px] font-black uppercase text-ink">Oferta</span>}
          </span>
        </Link>

        {!agotado && (
          <button
            type="button"
            onClick={comprar}
            aria-label={`Agregar ${p.titulo} al carrito`}
            className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white shadow-lg ring-2 ring-white transition active:scale-90"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {enCarrito > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-sol px-1 text-[11px] font-black text-ink">{enCarrito}</span>
            )}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-2.5">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-xl font-black leading-none text-price">$ {Number(p.precio).toFixed(2)}</span>
          {dto > 0 && <span className="text-xs text-ink-muted line-through">$ {Number(p.precio_anterior).toFixed(2)}</span>}
        </p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm leading-snug">
          <Link href={href}>{p.titulo}</Link>
        </h3>
        <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium text-ink">
          <Store className="h-3 w-3 shrink-0 text-brand" aria-hidden="true" /> <span className="truncate">{nombreTienda(p)}</span>
        </p>
        {p.profiles?.ciudad && (
          <p className="flex items-center gap-1 truncate text-xs text-ink-muted">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" /> <span className="truncate">{p.profiles.ciudad}</span>
          </p>
        )}
        {vendedores > 1 && (
          <Link href={href} className="mt-2 rounded-lg bg-brand-soft px-2 py-1.5 text-center text-xs font-bold text-brand">
            Comparar {vendedores} vendedores
          </Link>
        )}
        {agotado && <p className="mt-2 rounded-lg bg-surface px-2 py-1.5 text-center text-xs font-semibold text-ink-muted">Agotado</p>}
      </div>
    </article>
  );
}
