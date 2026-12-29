"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase, supabaseListo } from "@/lib/supabase";
import { SELECT_PRODUCTO, claveProducto, type Producto } from "@/lib/tipos";
import { ProductCard } from "./ProductCard";

export type Orden = "recientes" | "precio_asc" | "precio_desc";

export function ProductGrid({
  q = "",
  cat = "",
  limite = 24,
  orden = "recientes",
  soloOfertas = false,
  vacio,
}: {
  q?: string;
  cat?: string;
  limite?: number;
  orden?: Orden;
  soloOfertas?: boolean;
  vacio?: ReactNode;
}) {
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
        .limit(limite);
      if (soloOfertas) consulta = consulta.not("precio_anterior", "is", null);

      consulta =
        orden === "precio_asc"
          ? consulta.order("precio", { ascending: true })
          : orden === "precio_desc"
            ? consulta.order("precio", { ascending: false })
            : consulta.order("created_at", { ascending: false });

      if (cat) {
        // Una categoría principal incluye a sus subcategorías (ej. Vehículos y repuestos → Frenos, Motor…).
        const { data: c } = await supabase.from("categorias").select("id").eq("slug", cat).maybeSingle();
        if (!c) {
          if (vivo) setItems([]);
          return;
        }
        const { data: hijas } = await supabase.from("categorias").select("id").eq("padre_id", c.id);
        const ids = [c.id, ...((hijas ?? []) as { id: number }[]).map((h) => h.id)];
        consulta = consulta.in("categoria_id", ids);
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
  }, [q, cat, limite, orden, soloOfertas]);

  // Detecta el mismo producto ofrecido por varios vendedores: cuántos son y cuál es el más barato.
  const grupos = useMemo(() => {
    const m = new Map<string, { n: number; min: number }>();
    for (const p of items ?? []) {
      const k = claveProducto(p);
      const g = m.get(k) ?? { n: 0, min: Infinity };
      g.n += 1;
      g.min = Math.min(g.min, Number(p.precio));
      m.set(k, g);
    }
    return m;
  }, [items]);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>;

  if (!items)
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-60 animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    );

  if (items.length === 0 && vacio) return <>{vacio}</>;

  if (items.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-line p-8 text-center">
        <p className="font-semibold">Todavía no hay productos aquí.</p>
        <p className="mt-1 text-sm text-ink-muted">¡Sé el primero en publicar!</p>
        <Link href="/vendedor/nuevo/" className="btn-primary mt-4">
          Vender en AKOMO
        </Link>
      </div>
    );

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((p) => {
        const g = grupos.get(claveProducto(p));
        const varios = (g?.n ?? 1) > 1;
        return (
          <ProductCard key={p.id} p={p} vendedores={g?.n ?? 1} masBarato={varios && Number(p.precio) === g?.min} />
        );
      })}
    </div>
  );
}
