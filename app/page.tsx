"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductGrid, type Orden } from "@/components/ProductGrid";
import { nombreCategoria } from "@/lib/data";
import { FILTROS_TIENDA, esFiltro } from "@/lib/filtros";

function Resultados() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const cat = params.get("cat") ?? "";
  const [orden, setOrden] = useState<Orden>(q ? "precio_asc" : "recientes");
  const f = params.get("filtro");
  const filtro = esFiltro(f) ? f : undefined;
  const nombreCat = nombreCategoria(cat);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">
            {q ? `Resultados para “${q}”` : filtro ? FILTROS_TIENDA[filtro] : nombreCat ?? "Todos los productos"}
          </h1>
          {q && <p className="text-xs text-white/60">Todos los vendedores que ofrecen lo que buscas.</p>}
        </div>
        <label className="inline-flex items-center gap-2 rounded-full bg-negro-soft px-3 py-1.5 text-sm text-white ring-1 ring-white/15">
          <ArrowUpDown className="h-4 w-4 text-white/60" aria-hidden="true" />
          <span className="sr-only">Ordenar por</span>
          <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} className="bg-negro-soft text-sm font-medium outline-none">
            <option value="precio_asc">Menor precio</option>
            <option value="precio_desc">Mayor precio</option>
            <option value="recientes">Más recientes</option>
          </select>
        </label>
      </div>
      <div className="mt-4">
        <ProductGrid q={q} cat={cat} limite={48} orden={orden} filtro={filtro} />
      </div>
    </>
  );
}

export default function Buscar() {
  return (
    <>
      <Header />
      <main className="min-h-[70vh] bg-negro text-white">
        <div className="container-page py-5">
          <Suspense fallback={<p className="text-sm text-white/60">Cargando…</p>}>
            <Resultados />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
