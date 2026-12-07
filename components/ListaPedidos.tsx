"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import { EstadoBadge } from "./EstadoBadge";
import { SELECT_PEDIDO, dinero, fecha, type Pedido } from "@/lib/pedidos";

// rol "comprador": mis compras · rol "vendedor": mis ventas
export function ListaPedidos({ rol }: { rol: "comprador" | "vendedor" }) {
  const { user } = useAuth();
  const [items, setItems] = useState<Pedido[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase
      .from("pedidos")
      .select(SELECT_PEDIDO)
      .eq(rol === "comprador" ? "comprador_id" : "vendedor_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError("No se pudieron cargar los pedidos.");
        else setItems((data ?? []) as unknown as Pedido[]);
      });
  }, [user, rol]);

  if (error) return <p role="alert" className="rounded-lg bg-brand-soft p-3 text-sm text-brand-dark">{error}</p>;
  if (!items) return <p className="py-8 text-center text-sm text-ink-muted">Cargando…</p>;
  if (items.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-line p-8 text-center">
        <p className="font-semibold">{rol === "comprador" ? "Todavía no has hecho pedidos." : "Todavía no tienes pedidos."}</p>
        {rol === "comprador" && <Link href="/buscar/" className="btn-primary mt-4">Buscar productos</Link>}
      </div>
    );

  return (
    <ul className="space-y-3">
      {items.map((p) => {
        const foto = p.pedido_items?.find((i) => i.foto)?.foto;
        const n = p.pedido_items?.reduce((a, i) => a + i.cantidad, 0) ?? 0;
        const con = rol === "comprador" ? p.vendedor?.nombre_tienda || p.vendedor?.nombre || "Vendedor" : p.comprador?.nombre || "Cliente";
        return (
          <li key={p.id}>
            <Link href={`/pedido/?id=${p.id}`} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-card">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface text-ink-muted">
                {foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={foto} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Package className="h-6 w-6" />
                )}
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-semibold">Pedido #{p.numero}</span>
                <span className="block truncate text-xs text-ink-muted">
                  {rol === "comprador" ? "Tienda" : "Cliente"}: {con} · {n} {n === 1 ? "producto" : "productos"} · {fecha(p.created_at)}
                </span>
              </span>
              <span className="text-right">
                <span className="block font-extrabold text-brand">{dinero(p.total)}</span>
                <EstadoBadge estado={p.estado} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
