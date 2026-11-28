"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { Logo } from "./Logo";
import { useAuth } from "./AuthProvider";

const enlaces = [
  { href: "/", texto: "Inicio" },
  { href: "/buscar/", texto: "Categorías", menu: true },
  { href: "/vendedor/", texto: "Vendedores" },
  { href: "/#ayuda", texto: "Ayuda", menu: true },
];

export function Header({ activo = "Inicio" }: { activo?: string }) {
  const [abierto, setAbierto] = useState(false);
  const { user, salir } = useAuth();
  const router = useRouter();

  const cerrarSesion = async () => {
    await salir();
    setAbierto(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="container-page flex items-center justify-between py-3">
        <Logo />

        <nav className="hidden items-center gap-7 md:flex" aria-label="Principal">
          {enlaces.map((e) => (
            <Link
              key={e.texto}
              href={e.href}
              className={`inline-flex items-center gap-1 border-b-2 pb-1 text-sm font-medium ${
                e.texto === activo ? "border-brand text-ink" : "border-transparent text-ink-soft hover:text-brand"
              }`}
            >
              {e.texto}
              {e.menu && <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/buscar/" className="rounded-lg p-2 hover:bg-surface" aria-label="Buscar">
            <Search className="h-5 w-5" />
          </Link>
          {user ? (
            <>
              <Link href="/vendedor/" className="btn-primary hidden sm:inline-flex">
                Mi panel
              </Link>
              <button onClick={cerrarSesion} className="btn-outline hidden sm:inline-flex">
                Salir
              </button>
            </>
          ) : (
            <Link href="/ingresar/" className="btn-primary hidden sm:inline-flex">
              Ingresar
            </Link>
          )}
          <button
            className="rounded-lg p-2 hover:bg-surface md:hidden"
            onClick={() => setAbierto((v) => !v)}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={abierto}
          >
            {abierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {abierto && (
        <nav className="border-t border-line bg-white md:hidden" aria-label="Menú móvil">
          <div className="container-page flex flex-col py-2">
            {enlaces.map((e) => (
              <Link
                key={e.texto}
                href={e.href}
                onClick={() => setAbierto(false)}
                className="border-b border-line py-3 text-sm font-medium last:border-0"
              >
                {e.texto}
              </Link>
            ))}
            {user ? (
              <>
                <Link href="/vendedor/" className="btn-primary mt-3" onClick={() => setAbierto(false)}>
                  Mi panel
                </Link>
                <button onClick={cerrarSesion} className="btn-outline mb-3 mt-2">
                  Salir
                </button>
              </>
            ) : (
              <Link href="/ingresar/" className="btn-primary my-3" onClick={() => setAbierto(false)}>
                Ingresar
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
