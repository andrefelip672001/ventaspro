"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bike, ChevronRight, LogOut, PlusCircle, Receipt, ShieldCheck, Store, User } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";

const enlaces = [
  { href: "/pedidos/", texto: "Mis compras", detalle: "Sigue tus pedidos y chatea con el vendedor", Icono: Receipt },
  { href: "/vendedor/", texto: "Mi tienda", detalle: "Tus productos y ventas", Icono: Store },
  { href: "/vendedor/nuevo/", texto: "Publicar un producto", detalle: "Vende en AKOMO", Icono: PlusCircle },
];

export default function Cuenta() {
  const { user, cargando, salir } = useAuth();
  const router = useRouter();
  const [admin, setAdmin] = useState(false);
  const [repartidor, setRepartidor] = useState(false);

  useEffect(() => {
    if (!cargando && !user) router.replace("/ingresar/");
  }, [cargando, user, router]);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("es_admin").then(({ data }) => setAdmin(data === true));
    supabase.rpc("es_repartidor").then(({ data }) => setRepartidor(data === true));
  }, [user]);

  if (!user) return (<><Header /><p className="py-10 text-center text-sm text-ink-muted">Cargando…</p></>);

  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-5">
        <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-card">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand"><User className="h-6 w-6" /></span>
          <div className="min-w-0">
            <p className="text-xs text-ink-muted">Sesión iniciada como</p>
            <p className="truncate font-semibold">{user.email}</p>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {[...(admin ? [{ href: "/admin/", texto: "Panel AKOMO", detalle: "Entregas, retiros y comisión", Icono: ShieldCheck }] : []), ...(repartidor ? [{ href: "/repartidor/", texto: "Mis entregas", detalle: "Pedidos por entregar y escáner QR", Icono: Bike }] : []), ...enlaces].map(({ href, texto, detalle, Icono }) => (
            <li key={href}>
              <Link href={href} className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-card">
                <Icono className="h-5 w-5 text-brand" aria-hidden="true" />
                <span className="flex-1 text-sm"><span className="block font-semibold">{texto}</span><span className="text-xs text-ink-muted">{detalle}</span></span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>

        <button
          onClick={async () => { await salir(); router.push("/"); }}
          className="btn-outline mt-5 w-full"
        >
          <LogOut className="h-4 w-4" /> Cerrar sesión
        </button>
      </main>
      <Footer />
    </>
  );
}
