import { ESTADOS, type EstadoPedido } from "@/lib/pedidos";

export function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  const e = ESTADOS[estado] ?? { texto: estado, color: "bg-gray-200 text-gray-700" };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${e.color}`}>{e.texto}</span>;
}
