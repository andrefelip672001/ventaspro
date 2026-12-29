"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, ChevronRight, Home, MapPin, MessageCircle, Package, ShieldCheck, ShoppingCart, Store, Truck } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useCarrito } from "@/lib/carrito";
import { SELECT_PRODUCTO, claveProducto, descuento, nombreTienda, textoCompatibilidad, type Producto } from "@/lib/tipos";

function Detalle() {
  const id = useSearchParams().get("id");
  const [p, setP] = useState<Producto | null>(null);
  const [estado, setEstado] = useState<"cargando" | "ok" | "nada">("cargando");
  const [foto, setFoto] = useState(0);
  const [ofertas, setOfertas] = useState<Producto[]>([]);
  const { user } = useAuth();
  const { agregar, items } = useCarrito();
  const [agregado, setAgregado] = useState(false);

  useEffect(() => {
    if (!id) {
      setEstado("nada");
      return;
    }
    supabase
      .from("productos")
      .select(SELECT_PRODUCTO)
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setP(data as unknown as Producto);
          setEstado("ok");
        } else setEstado("nada");
      });
  }, [id]);

  // Otros vendedores que ofrecen el mismo producto.
  useEffect(() => {
    if (!p) return;
    const patron = p.titulo.replace(/[\\%_]/g, (c) => `\\${c}`);
    supabase
      .from("productos")
      .select(SELECT_PRODUCTO)
      .eq("activo", true)
      .ilike("titulo", `%${patron}%`)
      .order("precio", { ascending: true })
      .limit(30)
      .then(({ data }) => {
        const clave = claveProducto(p);
        const lista = ((data ?? []) as unknown as Producto[]).filter((x) => claveProducto(x) === clave);
        setOfertas(lista.some((x) => x.id === p.id) ? lista : [...lista, p].sort((a, b) => Number(a.precio) - Number(b.precio)));
      });
  }, [p]);

  if (estado === "cargando") return <p className="py-10 text-sm text-ink-muted">Cargando…</p>;
  if (estado === "nada" || !p)
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">No encontramos este producto.</p>
        <Link href="/buscar/" className="btn-primary mt-4">Ver todos los productos</Link>
      </div>
    );

  const tienda = nombreTienda(p);
  const compat = textoCompatibilidad(p);
  const minimo = ofertas.length ? Math.min(...ofertas.map((o) => Number(o.precio))) : Number(p.precio);

  return (
    <>
      <nav aria-label="Ruta" className="mb-5 flex items-center gap-2 text-xs text-ink-muted">
        <Link href="/" aria-label="Inicio"><Home className="h-3.5 w-3.5" /></Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={p.categorias ? `/buscar/?cat=${p.categorias.slug}` : "/buscar/"}>{p.categorias?.nombre ?? "Productos"}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-ink">{p.titulo}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col-reverse gap-3 sm:flex-row sm:items-start">
          {p.fotos.length > 1 && (
            <ul className="flex gap-2 sm:flex-col">
              {p.fotos.map((f, i) => (
                <li key={f}>
                  <button
                    onClick={() => setFoto(i)}
                    aria-label={`Foto ${i + 1}`}
                    className={`block h-16 w-16 overflow-hidden rounded-lg border ${i === foto ? "border-brand" : "border-line"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f} alt="" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="relative flex aspect-[4/3] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-surface text-ink-muted">
            {descuento(p) > 0 && <span className="absolute left-0 top-4 z-10 rounded-r-full bg-naranja px-3 py-1 text-sm font-black text-white shadow">-{descuento(p)}%</span>}
            {p.fotos[foto] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.fotos[foto]} alt={p.titulo} className="h-full w-full object-contain" />
            ) : (
              <Package className="h-24 w-24" strokeWidth={0.9} aria-hidden="true" />
            )}
          </div>
        </div>

        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-snug">{p.titulo}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-4xl font-black text-price">$ {Number(p.precio).toFixed(2)}</span>
            {descuento(p) > 0 && (
              <>
                <span className="text-lg text-ink-muted line-through">$ {Number(p.precio_anterior).toFixed(2)}</span>
                <span className="rounded-full bg-naranja px-2.5 py-1 text-sm font-black text-white">-{descuento(p)}%</span>
              </>
            )}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            <span className={`font-semibold ${p.stock > 0 ? "text-green-600" : "text-red-600"}`}>
              {p.stock > 0 ? `✓ En stock (${p.stock})` : "Agotado"}
            </span>{" "}
            · <span className="capitalize">{p.estado}</span>
            {p.profiles?.ciudad ? ` · ${p.profiles.ciudad}` : ""}
          </p>

          {(compat || p.numero_parte) && (
            <div className="mt-4 rounded-lg bg-surface p-3 text-sm">
              <p className="font-semibold">Compatibilidad</p>
              {compat && <p className="text-ink-muted">{compat}</p>}
              {p.numero_parte && <p className="text-ink-muted">N.º de parte: {p.numero_parte}</p>}
            </div>
          )}

          <div className="mt-3 flex items-center gap-3 rounded-lg border border-line p-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface">
              <Store className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="text-sm">
              <p className="font-semibold">{tienda}</p>
              {p.profiles?.ciudad && <p className="text-xs text-ink-muted">{p.profiles.ciudad}</p>}
            </div>
          </div>

          <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
            {[
              { t: "Entrega AKOMO", Ic: Truck },
              { t: "Pago seguro", Ic: ShieldCheck },
              { t: "Chat con el vendedor", Ic: MessageCircle },
            ].map(({ t, Ic }) => (
              <li key={t} className="flex flex-col items-center gap-1 rounded-xl bg-brand-soft px-1 py-2.5 text-brand">
                <Ic className="h-5 w-5" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-4">
            {p.vendedor_id === user?.id ? (
              <p className="rounded-lg bg-surface p-3 text-sm text-ink-muted">Esta es tu publicación.</p>
            ) : p.stock <= 0 ? (
              <p className="rounded-lg bg-surface p-3 text-sm font-semibold text-red-600">Agotado</p>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/carrito/"
                  onClick={() => {
                    if (!items.some((x) => x.id === p.id))
                      agregar({ id: p.id, titulo: p.titulo, precio: Number(p.precio), foto: p.fotos[0] ?? null, vendedor_id: p.vendedor_id, tienda, stock: p.stock });
                  }}
                  className="btn-comprar w-full"
                >
                  Comprar ahora
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    agregar({ id: p.id, titulo: p.titulo, precio: Number(p.precio), foto: p.fotos[0] ?? null, vendedor_id: p.vendedor_id, tienda, stock: p.stock });
                    setAgregado(true);
                    setTimeout(() => setAgregado(false), 2000);
                  }}
                  className="btn-suave w-full"
                >
                  {agregado ? <><Check className="h-5 w-5 text-green-600" /> Agregado</> : <><ShoppingCart className="h-5 w-5" /> Añadir al carrito</>}
                </button>
              </div>
            )}
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-surface p-3 text-xs text-ink-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              Pago protegido: AKOMO retiene tu dinero y solo lo entrega al vendedor cuando confirmas que recibiste tu pedido.
            </p>
          </div>

          {p.descripcion && (
            <section className="mt-6">
              <h2 className="border-b border-line pb-2 text-sm font-bold text-brand">Descripción</h2>
              <p className="whitespace-pre-line py-3 text-sm leading-relaxed text-ink-soft">{p.descripcion}</p>
            </section>
          )}
        </div>
      </div>

      {ofertas.length > 1 && (
        <section className="mt-8" aria-label="Otras ofertas">
          <h2 className="text-lg font-extrabold">Compara {ofertas.length} vendedores</h2>
          <p className="text-xs text-ink-muted">Todos ofrecen este producto. Elige el que más te convenga.</p>
          <ul className="mt-3 space-y-2">
            {ofertas.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/producto/?id=${o.id}`}
                  className={`flex items-center gap-3 rounded-xl border p-3 ${o.id === p.id ? "border-brand bg-brand-soft" : "border-line bg-white"}`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface">
                    <Store className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-semibold">{nombreTienda(o)}</span>
                    <span className="flex items-center gap-1 text-xs text-ink-muted">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" /> <span className="truncate">{o.profiles?.ciudad ?? "—"} · <span className="capitalize">{o.estado}</span></span>
                    </span>
                    {o.id === p.id && <span className="block text-[11px] font-semibold text-brand">Estás viendo esta oferta</span>}
                  </span>
                  <span className="text-right">
                    <span className="block text-lg font-extrabold text-price">$ {Number(o.precio).toFixed(2)}</span>
                    {Number(o.precio) === minimo && (
                      <span className="rounded-full bg-green-600 px-2 py-0.5 text-[10px] font-bold text-white">Más barato</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Producto() {
  return (
    <>
      <Header />
      <main className="container-page py-6">
        <Suspense fallback={<p className="py-10 text-sm text-ink-muted">Cargando…</p>}>
          <Detalle />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
