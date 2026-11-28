"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase, supabaseListo } from "@/lib/supabase";
import { SELECT_PRODUCTO, type Producto } from "@/lib/tipos";
import { ProductCard } from "./ProductCard";

export function ProductGrid({ q = "", cat = "", limite = 24 }: { q?: string; cat?: string; limite?: number }) {
  const [items, setItems] = useState<Producto[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vivo = true;
    (async () => {
      setItems(null);
      setError("");
      if (!supabaseListo) {
        setError("Falta la conexión con Supabase (archivo .env).");
        return;
      }
      let consulta = supabase
        .from("productos")
        .select(SELECT_PRODUCTO)
        .eq("activo", true)
        .order("created_at", { ascending: false })
        .limit(limite);

      if (cat) {
        const { data: c } = await supabase.from("categorias").select("id").eq("slug", cat).maybeSingle();
        if (!c) {
          if (vivo) setItems([]);
          return;
        }
        consulta = consulta.eq("categoria_id", c.id);
      }
      const t = q.replace(/[,()%*]/g, " ").trim();
      if (t) {
        consulta = consulta.or(
          `titulo.ilike.%${t}%,marca.ilike.%${t}%,modelo.ilike.%${t}%,numero_parte.ilike.%${t}%`,
        );
      }
      const { data, error } = await consulta;
      if (!vivo) return;
      if (error) setError("No se pudieron cargar los productos. Intenta de nuevo.");
      else setItems((data ?? []) as unknown as Producto[]);
    })();
    return () => {
      vivo = false;
    };
  }, [q, cat, limite]);

  if (error) return <p className="rounded-lg bg-brand-soft p-4 text-sm text-brand-dark">{error}</p>;

  if (!items)
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    );

  if (items.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-line p-8 text-center">
        <p className="font-semibold">Todavía no hay productos aquí.</p>
        <p className="mt-1 text-sm text-ink-muted">¡Sé el primero en publicar!</p>
        <Link href="/vendedor/nuevo/" className="btn-primary mt-4">
          Publicar un producto
        </Link>
      </div>
    );

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}
