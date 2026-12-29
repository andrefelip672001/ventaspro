import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { categorias } from "@/lib/data";

const tonos = [
  "bg-sky-50 text-sky-600",
  "bg-orange-50 text-orange-500",
  "bg-purple-50 text-purple-600",
  "bg-pink-50 text-pink-500",
  "bg-amber-50 text-amber-600",
  "bg-indigo-50 text-indigo-500",
  "bg-fuchsia-50 text-fuchsia-600",
  "bg-emerald-50 text-emerald-600",
];

export default function Categorias() {
  return (
    <>
      <Header />
      <main className="bg-surface">
        <div className="container-page py-5">
          <h1 className="text-xl font-black">Categorías</h1>
          <ul className="mt-4 grid grid-cols-2 items-start gap-3 md:grid-cols-4">
            {categorias.map((c, i) => (
              <li key={c.id} className={`rounded-2xl p-3 shadow-card ${tonos[i % tonos.length]}`}>
                <Link href={`/buscar/?cat=${c.id}`} className="flex flex-col items-center gap-2 py-3 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
                    <Icon name={c.icono} className="h-8 w-8" strokeWidth={1.6} />
                  </span>
                  <span className="text-sm font-bold text-ink">{c.nombre}</span>
                </Link>
                {c.hijas && (
                  <ul className="mt-1 flex flex-wrap justify-center gap-1.5">
                    {c.hijas.map((h) => (
                      <li key={h.id}>
                        <Link href={`/buscar/?cat=${h.id}`} className="inline-block rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:text-brand">
                          {h.nombre}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </>
  );
}
