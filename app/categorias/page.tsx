import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { categorias } from "@/lib/data";
import { ISLAS } from "@/lib/marcos";

export default function Categorias() {
  return (
    <>
      <Header />
      <main className="bg-negro text-white">
        <div className="container-page py-5">
          <h1 className="text-xl font-black">Categorías</h1>
          <ul className="mt-4 grid grid-cols-2 items-start gap-3 md:grid-cols-4">
            {categorias.map((c, i) => (
              <li key={c.id} className={`rounded-3xl bg-gradient-to-br p-3 shadow-lg shadow-black/40 ring-1 ring-white/20 ${ISLAS[i % ISLAS.length]}`}>
                <Link href={`/buscar/?cat=${c.id}`} className="flex flex-col items-center gap-2 py-3 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/40">
                    <Icon name={c.icono} className="h-9 w-9 drop-shadow" strokeWidth={1.6} />
                  </span>
                  <span className="text-sm font-black drop-shadow">{c.nombre}</span>
                </Link>
                {c.hijas && (
                  <ul className="mt-1 flex flex-wrap justify-center gap-1.5">
                    {c.hijas.map((h) => (
                      <li key={h.id}>
                        <Link href={`/buscar/?cat=${h.id}`} className="inline-block rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-white">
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
