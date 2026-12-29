"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Flame, Recycle, Sparkles, Store, User, Zap, type LucideIcon } from "lucide-react";
import { supabase, supabaseListo } from "@/lib/supabase";
import { hace7dias, type Filtro } from "@/lib/filtros";

type Isla = { id: string; texto: string; Icono: LucideIcon; grad: string; href: string; filtro?: Filtro };

const ISLAS_TIENDA: Isla[] = [
  { id: "ofertas", texto: "Ofertas", Icono: Zap, grad: "from-fuchsia-500 via-pink-500 to-orange-400", href: "/buscar/?filtro=ofertas", filtro: "ofertas" },
  { id: "nuevos", texto: "Recién llegados", Icono: Sparkles, grad: "from-sky-400 to-blue-600", href: "/buscar/?filtro=nuevos", filtro: "nuevos" },
  { id: "ultimas", texto: "Últimas unidades", Icono: Flame, grad: "from-amber-400 to-red-500", href: "/buscar/?filtro=ultimas", filtro: "ultimas" },
  { id: "usados", texto: "Segunda mano", Icono: Recycle, grad: "from-emerald-400 to-teal-600", href: "/buscar/?filtro=usados", filtro: "usados" },
];

const ISLAS_FIJAS: Isla[] = [
  { id: "vender", texto: "Vende en AKOMO", Icono: Store, grad: "from-violet-500 to-purple-700", href: "/vendedor/nuevo/" },
  { id: "mi", texto: "Mi AKOMO", Icono: User, grad: "from-indigo-400 to-violet-600", href: "/cuenta/" },
];

function contar(f: Filtro) {
  let q = supabase.from("productos").select("id", { count: "exact", head: true }).eq("activo", true);
  if (f === "ofertas") q = q.not("precio_anterior", "is", null);
  if (f === "nuevos") q = q.gte("created_at", hace7dias());
  if (f === "ultimas") q = q.gt("stock", 0).lte("stock", 3);
  if (f === "usados") q = q.in("estado", ["usado", "reconstruido"]);
  return q;
}

// Fila de "islas": atajos que se arman con lo que hay en la tienda en este momento (solo aparecen si tienen productos).
export function IslasDinamicas() {
  const [cuentas, setCuentas] = useState<Partial<Record<Filtro, number>> | null>(null);

  useEffect(() => {
    if (!supabaseListo) return setCuentas({});
    let vivo = true;
    (async () => {
      const filtros = ISLAS_TIENDA.map((i) => i.filtro as Filtro);
      const res = await Promise.all(filtros.map((f) => contar(f)));
      if (!vivo) return;
      const c: Partial<Record<Filtro, number>> = {};
      res.forEach((r, i) => {
        if (!r.error && (r.count ?? 0) > 0) c[filtros[i]] = r.count ?? 0;
      });
      setCuentas(c);
    })();
    return () => { vivo = false; };
  }, []);

  const lista = [...ISLAS_TIENDA.filter((i) => i.filtro && cuentas?.[i.filtro]), ...ISLAS_FIJAS];

  return (
    <section aria-label="Atajos" className="pt-2">
      <ul className="container-page flex gap-3 overflow-x-auto pb-1 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {lista.map(({ id, texto, Icono, grad, href, filtro }) => {
          const n = filtro ? cuentas?.[filtro] : undefined;
          return (
            <li key={id} className="w-[4.9rem] shrink-0">
              <Link href={href} className="flex flex-col items-center gap-1.5 text-center text-[11px] font-semibold leading-tight text-white">
                <span className={`relative flex h-[4.9rem] w-[4.9rem] items-center justify-center rounded-[1.6rem] bg-gradient-to-br shadow-lg shadow-black/40 ring-1 ring-white/25 ${grad}`}>
                  <Icono className="h-9 w-9 drop-shadow" strokeWidth={1.8} aria-hidden="true" />
                  {!!n && (
                    <span className="absolute -right-1 -top-1 z-10 flex h-6 min-w-6 items-center justify-center rounded-full bg-sol px-1.5 text-[11px] font-black text-ink ring-2 ring-negro">
                      {n > 99 ? "99+" : n}
                    </span>
                  )}
                  {id === "ofertas" && !!n && <span aria-hidden="true" className="absolute inset-0 animate-pulse rounded-[1.6rem] ring-2 ring-white/60" />}
                </span>
                {texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
