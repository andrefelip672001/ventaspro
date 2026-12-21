"use client";

import { PanelLayout } from "@/components/PanelLayout";
import { ListaPedidos } from "@/components/ListaPedidos";

export default function VentasPedidos() {
  return (
    <PanelLayout activo="pedidos">
      <h1 className="text-2xl font-extrabold">Pedidos recibidos</h1>
      <p className="mb-4 text-sm text-ink-muted">Cuando un pedido está pagado, prepáralo. AKOMO pasa a recogerlo y lo entrega al cliente.</p>
      <ListaPedidos rol="vendedor" />
    </PanelLayout>
  );
}
