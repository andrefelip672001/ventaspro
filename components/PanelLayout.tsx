"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Home, LayoutDashboard, LogOut, PlusCircle, Receipt, Settings, TrendingUp, User, Wallet } from "lucide-react";
import { Logo } from "./Logo";
import { useAuth } from "./AuthProvider";

const menu = [
  { id: "panel", texto: "Panel Principal", Icono: LayoutDashboard, href: "/vendedor/" },
  { id: "nuevo", texto: "Publicar producto", Icono: PlusCircle, href: "/vendedor/nuevo/" },
  { id: "pedidos", texto: "Pedidos", Icono: Receipt, href: "/vendedor/pedidos/" },
  { id: "ventas", texto: "Ventas", Icono: TrendingUp, href: "/vendedor/pedidos/" },
  { id: "saldo", texto: "Mi Saldo", Icono: Wallet, href: "/vendedor/saldo/" },
  { id: "config", texto: "Configuración", Icono: Settings },
];

export function PanelLayout({ activo, children }: { activo: string; children: ReactNode }) {
  const { user, cargando, salir } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!cargando && !user) router.replace("/ingresar/");
  }, [cargando, user, router]);

  if (cargando || !user)
    return <div className="flex min-h-screen items-center justify-center text-sm text-ink-muted">Cargando…</div>;

  const cerrar = async () => {
    await salir();
    router.push("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface md:flex-row">
      <aside className="bg-ink text-white md:w-60 md:shrink-0">
        <div className="flex items-center justify-between px-4 py-4 md:block md:px-5 md:py-6">
          <Logo light size="sm" />
          <Link href="/" className="inline-flex items-center gap-1 text-xs text-white/70 hover:text-white md:hidden">
            <Home className="h-3.5 w-3.5" /> Sitio
          </Link>
        </div>

        <nav aria-label="Panel" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-6">
          {menu.map(({ id, texto, Icono, href }) =>
            href ? (
              <Link
                key={id}
                href={href}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  id === activo ? "bg-brand text-white" : "text-white/80 hover:bg-white/10"
                }`}
              >
                <Icono className="h-4 w-4" aria-hidden="true" /> {texto}
              </Link>
            ) : (
              <span
                key={id}
                aria-disabled="true"
                className="flex shrink-0 cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/40"
              >
                <Icono className="h-4 w-4" aria-hidden="true" /> {texto}
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">Pronto</span>
              </span>
            ),
          )}
          <button
            onClick={cerrar}
            className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-white/80 hover:bg-white/10 md:mt-4"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar Sesión
          </button>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-end gap-2 border-b border-line bg-white px-5 py-3 text-sm font-medium">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface">
            <User className="h-4 w-4" />
          </span>
          <span className="max-w-[14rem] truncate">{user.email}</span>
        </div>
        <main className="p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
