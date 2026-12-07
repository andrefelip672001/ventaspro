"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ListaPedidos } from "@/components/ListaPedidos";
import { useAuth } from "@/components/AuthProvider";

export default function MisCompras() {
  const { user, cargando } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!cargando && !user) router.replace("/ingresar/");
  }, [cargando, user, router]);

  return (
    <>
      <Header />
      <main className="container-page py-5">
        <h1 className="mb-4 text-xl font-extrabold">Mis compras</h1>
        {user ? <ListaPedidos rol="comprador" /> : <p className="py-8 text-center text-sm text-ink-muted">Cargando…</p>}
      </main>
      <Footer />
    </>
  );
}
