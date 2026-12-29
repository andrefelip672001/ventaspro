"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase, supabaseListo } from "@/lib/supabase";
import { SELECT_PRODUCTO, claveProducto, type Producto } from "@/lib/tipos";
import { ProductCard } from "./ProductCard";
import { hace7dias, type Filtro } from "@/lib/filtros";

export type Orden = "recientes" | "precio_asc" | "precio_desc";

export function ProductGrid({
  q = "",
  cat = "",
  limite = 24,
  orden = "recientes",
  soloOfertas = false,
  filtro,
  vacio,
}: {
  q?: string;
  cat?: string;
  limite?: number;
  orden?: Orden;
  soloOfertas?: boolean;
  filtro?: Filtro;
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
      if (soloOfertas || filtro === "ofertas") consulta = consulta.not("precio_anterior", "is", null);
      if (filtro === "nuevos") consulta = consulta.gte("created_at", hace7dias());
      if (filtro === "ultimas") consulta = consulta.gt("stock", 0).lte("stock", 3);
      if (filtro === "usados") consulta = consulta.in("estado", ["usado", "reconstruido"]);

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
  }, [q, cat, limite, orden, soloOfertas, filtro]);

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

  if (error) return <p className="rounded-lg bg-red-500/15 p-4 text-sm text-red-200">{error}</p>;

  if (!items)
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 lg:grid-cols-5" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-3xl bg-white/10" />
        ))}
      </div>
    );

  if (items.length === 0 && vacio) return <>{vacio}</>;

  if (items.length === 0)
    return (
      <div className="rounded-2xl border border-dashed border-white/25 p-8 text-center text-white">
        <p className="font-semibold">Todavía no hay productos aquí.</p>
        <p className="mt-1 text-sm text-white/60">¡Sé el primero en publicar!</p>
        <Link href="/vendedor/nuevo/" className="btn-primary mt-4">
          Vender en AKOMO
        </Link>
      </div>
    );

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 lg:grid-cols-5">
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
