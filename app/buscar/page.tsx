"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductGrid } from "@/components/ProductGrid";
import { HeroSearch } from "@/components/HeroSearch";
import { categorias } from "@/lib/data";

function Resultados() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const cat = params.get("cat") ?? "";
  const nombreCat = categorias.find((c) => c.id === cat)?.nombre;

  return (
    <>
      <h1 className="text-2xl font-extrabold">
        {q ? `Resultados para “${q}”` : nombreCat ? nombreCat : "Todos los productos"}
      </h1>
      <div className="mt-4">
        <ProductGrid q={q} cat={cat} limite={48} />
      </div>
    </>
  );
}

export default function Buscar() {
  return (
    <>
      <Header activo="Categorías" />
      <main className="container-page py-6">
        <HeroSearch />
        <div className="mt-6">
          <Suspense fallback={<p className="text-sm text-ink-muted">Cargando…</p>}>
            <Resultados />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
