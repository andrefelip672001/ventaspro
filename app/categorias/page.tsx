import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { categorias } from "@/lib/data";

export default function Categorias() {
  return (
    <>
      <Header />
      <main className="container-page py-5">
        <h1 className="text-xl font-extrabold">Categorías</h1>
        <ul className="mt-4 space-y-3">
          {categorias.map((c) => (
            <li key={c.id} className="rounded-xl bg-white p-3 shadow-card">
              <Link href={`/buscar/?cat=${c.id}`} className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Icon name={c.icono} className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="font-semibold">{c.nombre}</span>
              </Link>
              {c.hijas && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {c.hijas.map((h) => (
                    <li key={h.id}>
                      <Link href={`/buscar/?cat=${h.id}`} className="inline-block rounded-full border border-line px-3 py-1 text-xs font-medium hover:border-brand hover:text-brand">
                        {h.nombre}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
