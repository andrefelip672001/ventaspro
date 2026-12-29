"use client";

import Link from "next/link";
import { MapPin, Package, ShoppingCart, Store } from "lucide-react";
import { useCarrito } from "@/lib/carrito";
import { marcoProducto } from "@/lib/marcos";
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
    <article className="flex min-w-0 flex-col text-white">
      {/* Marco de color con el nombre de la tienda arriba */}
      <div className={`relative rounded-3xl bg-gradient-to-br p-1.5 shadow-lg shadow-black/30 ${marcoProducto(p.id)}`}>
        <p className="truncate px-2 pb-1.5 pt-1 text-[13px] font-black uppercase tracking-wide drop-shadow">{nombreTienda(p)}</p>
        <Link href={href} className="relative block aspect-square overflow-hidden rounded-2xl bg-white text-ink-muted" aria-label={`Ver ${p.titulo}`}>
          {p.fotos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.fotos[0]} alt={p.titulo} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <Package className="h-12 w-12" strokeWidth={1.25} aria-hidden="true" />
            </span>
          )}
          <span className="absolute right-2 top-2 rounded-lg bg-black/55 px-2 py-0.5 text-[10px] font-bold capitalize text-white backdrop-blur-sm">{p.estado}</span>
        </Link>

        {/* Etiquetas que cruzan el borde, como en las tiendas grandes */}
        <span className="absolute bottom-3.5 left-0 flex max-w-[75%] flex-col items-start gap-1">
          {masBarato && <span className="rounded-r-full bg-sol px-2.5 py-0.5 text-[10px] font-black uppercase text-ink">Más barato</span>}
          {pocas && <span className="rounded-r-full bg-white px-2.5 py-0.5 text-[10px] font-black uppercase text-price">¡Últimas {p.stock}!</span>}
          {dto > 0 && (
            <span className="rounded-r-full bg-gradient-to-r from-price to-naranja px-2.5 py-1 text-[11px] font-black uppercase text-white shadow">Oferta -{dto}%</span>
          )}
        </span>

        {!agotado && (
          <button
            type="button"
            onClick={comprar}
            aria-label={`Agregar ${p.titulo} al carrito`}
            className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-neon text-white shadow-lg ring-2 ring-negro transition active:scale-90"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {enCarrito > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-sol px-1 text-[11px] font-black text-ink">{enCarrito}</span>
            )}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pt-2">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-xl font-black leading-none text-[#FF4D8D]">$ {Number(p.precio).toFixed(2)}</span>
          {dto > 0 && <span className="text-xs text-white/45 line-through">$ {Number(p.precio_anterior).toFixed(2)}</span>}
        </p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm leading-snug text-white/90">
          <Link href={href}>{p.titulo}</Link>
        </h3>
        <p className="mt-1 flex items-center gap-1 truncate text-xs font-semibold text-white/80">
          <Store className="h-3 w-3 shrink-0 text-neon" aria-hidden="true" /> <span className="truncate">{nombreTienda(p)}</span>
        </p>
        {p.profiles?.ciudad && (
          <p className="flex items-center gap-1 truncate text-xs text-white/50">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" /> <span className="truncate">{p.profiles.ciudad}</span>
          </p>
        )}
        {vendedores > 1 && (
          <Link href={href} className="mt-2 rounded-xl bg-white/10 px-2 py-1.5 text-center text-xs font-bold text-white ring-1 ring-white/20">
            Comparar {vendedores} vendedores
          </Link>
        )}
        {agotado && <p className="mt-2 rounded-xl bg-white/10 px-2 py-1.5 text-center text-xs font-semibold text-white/60">Agotado</p>}
      </div>
    </article>
  );
}
