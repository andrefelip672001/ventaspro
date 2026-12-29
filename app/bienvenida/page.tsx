"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Swoosh } from "@/components/Swoosh";
import { LEMA } from "@/lib/data";

function recordar() {
  try {
    localStorage.setItem("akomo_bienvenida", "1");
  } catch {
    /* ignorar */
  }
}

export default function Bienvenida() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-b from-brand-dark via-brand to-brand-deep text-white">
      <Swoosh className="absolute inset-x-0 bottom-0 h-[34%] w-full" />
      <div className="relative flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Logo light size="md" />
        <p className="mt-5 max-w-[16rem] text-lg font-semibold leading-snug">{LEMA}</p>
        <p className="mt-2 text-sm text-white/75">Todos los vendedores de Santo Domingo en un solo lugar.</p>
      </div>
      <div className="relative space-y-3 px-6 pb-10">
        <Link href="/ingresar/?modo=crear" onClick={recordar} className="block rounded-full bg-white py-3.5 text-center text-base font-black text-brand shadow-lg">
          Crear cuenta
        </Link>
        <Link href="/ingresar/" onClick={recordar} className="block rounded-full bg-brand-deep py-3.5 text-center text-base font-bold text-white shadow-lg">
          Iniciar sesión
        </Link>
        <Link href="/" onClick={recordar} className="block pt-1 text-center text-sm font-semibold text-ink underline underline-offset-4">
          Explorar sin cuenta
        </Link>
      </div>
    </main>
  );
}
