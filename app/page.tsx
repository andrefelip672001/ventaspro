"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductGrid, type Orden } from "@/components/ProductGrid";
import { nombreCategoria } from "@/lib/data";

function Resultados() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const cat = params.get("cat") ?? "";
  const [orden, setOrden] = useState<Orden>(q ? "precio_asc" : "recientes");
  const nombreCat = nombreCategoria(cat);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">
            {q ? `Resultados para “${q}”` : nombreCat ?? "Todos los productos"}
          </h1>
          {q && <p className="text-xs text-ink-muted">Todos los vendedores que ofrecen lo que buscas.</p>}
        </div>
        <label className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
          <ArrowUpDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <span className="sr-only">Ordenar por</span>
          <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} className="bg-transparent text-sm font-medium outline-none">
            <option value="precio_asc">Menor precio</option>
            <option value="precio_desc">Mayor precio</option>
            <option value="recientes">Más recientes</option>
          </select>
        </label>
      </div>
      <div className="mt-4">
        <ProductGrid q={q} cat={cat} limite={48} orden={orden} />
      </div>
    </>
  );
}

export default function Buscar() {
  return (
    <>
      <Header />
      <main className="container-page py-5">
        <Suspense fallback={<p className="text-sm text-ink-muted">Cargando…</p>}>
          <Resultados />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
