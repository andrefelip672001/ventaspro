"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, PlusCircle, ShoppingCart, User } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useCarrito } from "@/lib/carrito";

export function TabBar() {
  const ruta = usePathname() ?? "/";
  const { user } = useAuth();
  const { cantidadTotal } = useCarrito();
  if (ruta.startsWith("/ingresar")) return null;

  const tabs = [
    { id: "inicio", texto: "Inicio", Icono: Home, href: "/", activa: ruta === "/" },
    { id: "cat", texto: "Categorías", Icono: LayoutGrid, href: "/categorias/", activa: ruta.startsWith("/categorias") },
    { id: "vender", texto: "Vender", Icono: PlusCircle, href: "/vendedor/nuevo/", activa: ruta.startsWith("/vendedor/nuevo") },
    { id: "carrito", texto: "Carrito", Icono: ShoppingCart, href: "/carrito/", activa: ruta.startsWith("/carrito"), n: cantidadTotal },
    {
      id: "cuenta",
      texto: user ? "Mi cuenta" : "Ingresar",
      Icono: User,
      href: user ? "/cuenta/" : "/ingresar/",
      activa: ruta.startsWith("/cuenta") || ruta.startsWith("/pedido"),
    },
  ];

  return (
    <nav aria-label="Navegación" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ id, texto, Icono, href, activa, n }) => (
          <li key={id}>
            <Link
              href={href}
              aria-current={activa ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${activa ? "text-brand" : "text-ink-muted"}`}
            >
              <span className="relative">
                <Icono className="h-6 w-6" strokeWidth={activa ? 2.25 : 1.75} aria-hidden="true" />
                {!!n && <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{n}</span>}
              </span>
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
