"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Home, LayoutGrid, ShoppingCart, User } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useCarrito } from "@/lib/carrito";

export function TabBar() {
  const ruta = usePathname() ?? "/";
  const { user } = useAuth();
  const { cantidadTotal } = useCarrito();
  if (ruta.startsWith("/ingresar") || ruta.startsWith("/bienvenida")) return null;

  const tabs = [
    { id: "inicio", texto: "Inicio", Icono: Home, href: "/", activa: ruta === "/" },
    { id: "cat", texto: "Categorías", Icono: LayoutGrid, href: "/categorias/", activa: ruta.startsWith("/categorias") },
    { id: "carrito", texto: "Carrito", Icono: ShoppingCart, href: "/carrito/", activa: ruta.startsWith("/carrito"), n: cantidadTotal },
    { id: "pedidos", texto: "Pedidos", Icono: ClipboardList, href: "/pedidos/", activa: ruta.startsWith("/pedido") },
    {
      id: "cuenta",
      texto: user ? "Cuenta" : "Ingresar",
      Icono: User,
      href: user ? "/cuenta/" : "/ingresar/",
      activa: ruta.startsWith("/cuenta") || ruta.startsWith("/vendedor") || ruta.startsWith("/admin"),
    },
  ];

  return (
    <nav aria-label="Navegación" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white shadow-[0_-4px_16px_rgba(46,10,92,.08)] md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ id, texto, Icono, href, activa, n }) => (
          <li key={id}>
            <Link
              href={href}
              aria-current={activa ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${activa ? "font-bold text-brand" : "font-medium text-ink-muted"}`}
            >
              <span className="relative">
                <Icono className="h-6 w-6" strokeWidth={activa ? 2.25 : 1.75} aria-hidden="true" />
                {!!n && <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-price px-1 text-[10px] font-bold text-white">{n}</span>}
              </span>
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
