"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, PlusCircle } from "lucide-react";
import { Logo } from "./Logo";
import { HeroSearch } from "./HeroSearch";
import { useAuth } from "./AuthProvider";
import { CIUDAD } from "@/lib/data";

export function Header(_props: { activo?: string } = {}) {
  const { user, salir } = useAuth();
  const router = useRouter();

  const cerrarSesion = async () => {
    await salir();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 bg-brand text-white shadow-sm">
      <div className="container-page flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <Logo light size="sm" />

        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-black/15 px-3 py-1 text-xs font-medium md:order-3 md:ml-0">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {CIUDAD}
        </span>

        <HeroSearch className="order-last w-full md:order-2 md:w-auto md:flex-1" />

        <nav className="hidden items-center gap-2 md:order-4 md:flex" aria-label="Principal">
          <Link href="/vendedor/nuevo/" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold hover:bg-white/10">
            <PlusCircle className="h-4 w-4" aria-hidden="true" /> Vender
          </Link>
          {user ? (
            <>
              <Link href="/vendedor/" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft">Mi panel</Link>
              <button onClick={cerrarSesion} className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-white/10">Salir</button>
            </>
          ) : (
            <Link href="/ingresar/" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft">Ingresar</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
