"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronRight, Home, MessageCircle, Package, Store } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { supabase } from "@/lib/supabase";
import { SELECT_PRODUCTO, enlaceWhatsApp, textoCompatibilidad, type Producto } from "@/lib/tipos";

function Detalle() {
  const id = useSearchParams().get("id");
  const [p, setP] = useState<Producto | null>(null);
  const [estado, setEstado] = useState<"cargando" | "ok" | "nada">("cargando");
  const [foto, setFoto] = useState(0);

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

  if (estado === "cargando") return <p className="py-10 text-sm text-ink-muted">Cargando…</p>;
  if (estado === "nada" || !p)
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">No encontramos este producto.</p>
        <Link href="/buscar/" className="btn-primary mt-4">Ver todos los productos</Link>
      </div>
    );

  const tienda = p.profiles?.nombre_tienda || p.profiles?.nombre || "Vendedor";
  const compat = textoCompatibilidad(p);
  const wa = p.profiles?.whatsapp
    ? enlaceWhatsApp(p.profiles.whatsapp, `Hola, me interesa: ${p.titulo} ($${Number(p.precio).toFixed(2)}) que vi en VentasPro`)
    : null;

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
          <div className="flex aspect-[4/3] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-xl bg-surface text-ink-muted">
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
          <p className="mt-3 text-4xl font-extrabold text-brand">$ {Number(p.precio).toFixed(2)}</p>
          <p className="mt-2 text-sm text-ink-muted">
            <span className={`font-semibold ${p.stock > 0 ? "text-green-600" : "text-brand"}`}>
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

          <div className="mt-4">
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-base font-semibold text-white hover:bg-green-700"
              >
                <MessageCircle className="h-5 w-5" /> Comprar por WhatsApp
              </a>
            ) : (
              <p className="rounded-lg bg-surface p-3 text-sm text-ink-muted">
                Este vendedor aún no agregó su WhatsApp.
              </p>
            )}
            <p className="mt-2 text-xs text-ink-muted">El pago en línea se activará pronto.</p>
          </div>

          {p.descripcion && (
            <section className="mt-6">
              <h2 className="border-b border-line pb-2 text-sm font-bold text-brand">Descripción</h2>
              <p className="whitespace-pre-line py-3 text-sm leading-relaxed text-ink-soft">{p.descripcion}</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

export default function Producto() {
  return (
    <>
      <Header activo="" />
      <main className="container-page py-6">
        <Suspense fallback={<p className="py-10 text-sm text-ink-muted">Cargando…</p>}>
          <Detalle />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
