"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, PlusCircle, User } from "lucide-react";
import { useAuth } from "./AuthProvider";

export function TabBar() {
  const ruta = usePathname() ?? "/";
  const { user } = useAuth();
  if (ruta.startsWith("/ingresar")) return null;

  const tabs = [
    { id: "inicio", texto: "Inicio", Icono: Home, href: "/", activa: ruta === "/" },
    { id: "cat", texto: "Categorías", Icono: LayoutGrid, href: "/categorias/", activa: ruta.startsWith("/categorias") },
    { id: "vender", texto: "Vender", Icono: PlusCircle, href: "/vendedor/nuevo/", activa: ruta.startsWith("/vendedor/nuevo") },
    {
      id: "cuenta",
      texto: user ? "Mi cuenta" : "Ingresar",
      Icono: User,
      href: user ? "/vendedor/" : "/ingresar/",
      activa: ruta === "/vendedor/" || ruta === "/vendedor",
    },
  ];

  return (
    <nav aria-label="Navegación" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white md:hidden">
      <ul className="grid grid-cols-4">
        {tabs.map(({ id, texto, Icono, href, activa }) => (
          <li key={id}>
            <Link
              href={href}
              aria-current={activa ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${activa ? "text-brand" : "text-ink-muted"}`}
            >
              <Icono className="h-6 w-6" strokeWidth={activa ? 2.25 : 1.75} aria-hidden="true" />
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
