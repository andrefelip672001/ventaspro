"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Box, DollarSign, Package, PlusCircle, ShoppingCart, Trash2, Wallet } from "lucide-react";
import { PanelLayout } from "@/components/PanelLayout";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import type { Producto } from "@/lib/tipos";

function Contenido() {
  const { user } = useAuth();
  const [items, setItems] = useState<Producto[] | null>(null);
  const [error, setError] = useState("");
  const [nPedidos, setNPedidos] = useState(0);

  const cargar = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("productos")
      .select("*")
      .eq("vendedor_id", user.id)
      .order("created_at", { ascending: false });
    if (error) setError("No se pudieron cargar tus productos.");
    else setItems((data ?? []) as unknown as Producto[]);
  }, [user]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("pedidos")
      .select("id", { count: "exact", head: true })
      .eq("vendedor_id", user.id)
      .then(({ count }) => setNPedidos(count ?? 0));
  }, [user]);

  async function alternar(p: Producto) {
    const { error } = await supabase.from("productos").update({ activo: !p.activo }).eq("id", p.id);
    if (error) setError("No se pudo cambiar el estado.");
    else cargar();
  }

  async function borrar(p: Producto) {
    if (!confirm(`¿Eliminar "${p.titulo}"? Esta acción no se puede deshacer.`)) return;
    const { error } = await supabase.from("productos").delete().eq("id", p.id);
    if (error) setError("No se pudo eliminar.");
    else cargar();
  }

  const activos = items?.filter((p) => p.activo).length ?? 0;
  const metricas = [
    { id: "pub", etiqueta: "Publicaciones activas", valor: String(activos), Icono: Box },
    { id: "ped", etiqueta: "Pedidos recibidos", valor: String(nPedidos), Icono: ShoppingCart },
    { id: "ven", etiqueta: "Ventas totales", valor: "$ 0.00", Icono: DollarSign },
    { id: "sal", etiqueta: "Saldo disponible", valor: "$ 0.00", Icono: Wallet },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Panel de Vendedor</h1>
          <p className="text-sm text-ink-muted">Gestiona tu tienda y sigue tus ventas</p>
        </div>
        <Link href="/vendedor/nuevo/" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> Publicar producto
        </Link>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricas.map(({ id, etiqueta, valor, Icono }) => (
          <li key={id} className="rounded-xl border border-line bg-white p-4 shadow-card">
            <Icono className="h-6 w-6 text-brand" aria-hidden="true" />
            <p className="mt-3 text-xs text-ink-muted">{etiqueta}</p>
            <p className="text-2xl font-extrabold">{valor}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-muted">Ventas y saldo se activan con el pago en línea (siguiente etapa).</p>

      <section className="mt-6 rounded-xl border border-line bg-white p-4 shadow-card">
        <h2 className="mb-3 text-sm font-bold">Tus productos</h2>
        {error && <p role="alert" className="mb-3 rounded-lg bg-brand-soft p-3 text-sm text-brand-dark">{error}</p>}
        {!items ? (
          <p className="py-6 text-center text-sm text-ink-muted">Cargando…</p>
        ) : items.length === 0 ? (
          <div className="py-8 text-center">
            <p className="font-semibold">Aún no has publicado nada.</p>
            <Link href="/vendedor/nuevo/" className="btn-primary mt-3">Publicar mi primer producto</Link>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface text-ink-muted">
                  {p.fotos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.fotos[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-5 w-5" />
                  )}
                </span>
                <Link href={`/producto/?id=${p.id}`} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{p.titulo}</span>
                  <span className="text-xs text-ink-muted">$ {Number(p.precio).toFixed(2)} · Stock: {p.stock}</span>
                </Link>
                <button
                  role="switch"
                  aria-checked={p.activo}
                  aria-label={p.activo ? `Pausar ${p.titulo}` : `Activar ${p.titulo}`}
                  onClick={() => alternar(p)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${p.activo ? "bg-green-500" : "bg-gray-300"}`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${p.activo ? "right-0.5" : "left-0.5"}`} />
                </button>
                <button onClick={() => borrar(p)} aria-label={`Eliminar ${p.titulo}`} className="rounded-lg p-2 text-ink-muted hover:bg-brand-soft hover:text-brand">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function PanelVendedor() {
  return (
    <PanelLayout activo="panel">
      <Contenido />
    </PanelLayout>
  );
}
