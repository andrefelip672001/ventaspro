"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Banknote, Clock, Wallet } from "lucide-react";
import { PanelLayout } from "@/components/PanelLayout";
import { EstadoBadge } from "@/components/EstadoBadge";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { dinero, fecha, mensajeError, type EstadoPedido } from "@/lib/pedidos";

type Saldo = { retenido: number; disponible: number; solicitado: number; retirado: number };
type Retiro = { id: string; monto: number; estado: "solicitado" | "pagado" | "rechazado"; created_at: string };
type Venta = { id: string; numero: number; estado: EstadoPedido; total: number; comision: number | null; neto_vendedor: number | null; created_at: string };
type Cobro = { cobro_banco: string; cobro_tipo: string; cobro_cuenta: string; cobro_titular: string; cobro_documento: string };

const campo = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand";

function Contenido() {
  const { user } = useAuth();
  const [saldo, setSaldo] = useState<Saldo>({ retenido: 0, disponible: 0, solicitado: 0, retirado: 0 });
  const [retiros, setRetiros] = useState<Retiro[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [cobro, setCobro] = useState<Cobro>({ cobro_banco: "", cobro_tipo: "Ahorros", cobro_cuenta: "", cobro_titular: "", cobro_documento: "" });
  const [monto, setMonto] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [trabajando, setTrabajando] = useState(false);

  const cargar = useCallback(async () => {
    if (!user) return;
    const [s, r, v, c] = await Promise.all([
      supabase.rpc("mi_saldo"),
      supabase.from("retiros").select("id,monto,estado,created_at").order("created_at", { ascending: false }).limit(20),
      supabase
        .from("pedidos")
        .select("id,numero,estado,total,comision,neto_vendedor,created_at")
        .eq("vendedor_id", user.id)
        .neq("estado", "pendiente")
        .neq("estado", "cancelado")
        .order("created_at", { ascending: false })
        .limit(30),
      supabase.from("perfiles_privados").select("cobro_banco,cobro_tipo,cobro_cuenta,cobro_titular,cobro_documento").eq("id", user.id).maybeSingle(),
    ]);
    if (s.data) setSaldo(s.data as Saldo);
    setRetiros((r.data ?? []) as Retiro[]);
    setVentas((v.data ?? []) as unknown as Venta[]);
    const datos = c.data as Partial<Record<keyof Cobro, string | null>> | null;
    if (datos) {
      setCobro((x) => ({
        cobro_banco: datos.cobro_banco ?? x.cobro_banco,
        cobro_tipo: datos.cobro_tipo ?? x.cobro_tipo,
        cobro_cuenta: datos.cobro_cuenta ?? x.cobro_cuenta,
        cobro_titular: datos.cobro_titular ?? x.cobro_titular,
        cobro_documento: datos.cobro_documento ?? x.cobro_documento,
      }));
    }
  }, [user]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function guardarCobro(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError("");
    setAviso("");
    const { error: err } = await supabase.from("perfiles_privados").upsert({ id: user.id, ...cobro, updated_at: new Date().toISOString() });
    if (err) setError(mensajeError(err));
    else setAviso("Datos de cobro guardados.");
  }

  async function retirar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setAviso("");
    setTrabajando(true);
    const { error: err } = await supabase.rpc("solicitar_retiro", { p_monto: Number(monto) });
    setTrabajando(false);
    if (err) return setError(mensajeError(err));
    setMonto("");
    setAviso("Retiro solicitado. AKOMO te transferirá a la cuenta registrada.");
    cargar();
  }

  const tarjetas = [
    { id: "disp", etiqueta: "Disponible para retirar", valor: saldo.disponible, Icono: Wallet, destacado: true },
    { id: "ret", etiqueta: "Retenido (en proceso de entrega)", valor: saldo.retenido, Icono: Clock },
    { id: "cob", etiqueta: "Ya cobrado", valor: saldo.retirado, Icono: Banknote },
  ];

  return (
    <>
      <h1 className="text-2xl font-extrabold">Mi saldo</h1>
      <p className="text-sm text-ink-muted">AKOMO retiene el pago y te lo libera cuando el cliente confirma que recibió su pedido.</p>

      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {tarjetas.map(({ id, etiqueta, valor, Icono, destacado }) => (
          <li key={id} className={`rounded-xl p-4 shadow-card ${destacado ? "bg-brand text-white" : "bg-white"}`}>
            <Icono className={`h-6 w-6 ${destacado ? "text-white" : "text-brand"}`} aria-hidden="true" />
            <p className={`mt-3 text-xs ${destacado ? "text-white/85" : "text-ink-muted"}`}>{etiqueta}</p>
            <p className="text-2xl font-extrabold">{dinero(valor)}</p>
          </li>
        ))}
      </ul>
      {saldo.solicitado > 0 && <p className="mt-2 text-xs text-ink-muted">Tienes {dinero(saldo.solicitado)} en retiros por transferir.</p>}

      {error && <p role="alert" className="mt-4 rounded-lg bg-brand-soft p-3 text-sm text-brand-dark">{error}</p>}
      {aviso && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{aviso}</p>}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <form onSubmit={retirar} className="h-fit space-y-3 rounded-xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-bold">Retirar dinero</h2>
          <label className="block text-sm font-medium">Monto (USD, mínimo $ 5.00)
            <input className={campo} type="number" min="5" step="0.01" max={saldo.disponible} value={monto} onChange={(e) => setMonto(e.target.value)} required />
          </label>
          <button type="submit" disabled={trabajando || saldo.disponible < 5} className="btn-primary w-full disabled:opacity-60">Solicitar retiro</button>
          {saldo.disponible < 5 && <p className="text-xs text-ink-muted">Necesitas al menos $ 5.00 disponibles.</p>}
        </form>

        <form onSubmit={guardarCobro} className="space-y-3 rounded-xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-bold">Datos de cobro</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">Banco o cooperativa
              <input className={campo} value={cobro.cobro_banco} onChange={(e) => setCobro((c) => ({ ...c, cobro_banco: e.target.value }))} required />
            </label>
            <label className="block text-sm font-medium">Tipo de cuenta
              <select className={campo} value={cobro.cobro_tipo} onChange={(e) => setCobro((c) => ({ ...c, cobro_tipo: e.target.value }))}>
                <option>Ahorros</option>
                <option>Corriente</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium">Número de cuenta
            <input className={campo} inputMode="numeric" value={cobro.cobro_cuenta} onChange={(e) => setCobro((c) => ({ ...c, cobro_cuenta: e.target.value }))} required />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">Titular
              <input className={campo} value={cobro.cobro_titular} onChange={(e) => setCobro((c) => ({ ...c, cobro_titular: e.target.value }))} required />
            </label>
            <label className="block text-sm font-medium">Cédula o RUC
              <input className={campo} inputMode="numeric" value={cobro.cobro_documento} onChange={(e) => setCobro((c) => ({ ...c, cobro_documento: e.target.value }))} required />
            </label>
          </div>
          <p className="text-xs text-ink-muted">Son privados: solo tú y AKOMO los ven. La cuenta debe estar a nombre del titular de la tienda.</p>
          <button type="submit" className="btn-outline w-full">Guardar datos</button>
        </form>
      </div>

      <section className="mt-5 rounded-xl border border-line bg-white p-4 shadow-card">
        <h2 className="mb-3 text-sm font-bold">Ventas</h2>
        {ventas.length === 0 ? (
          <p className="py-4 text-center text-sm text-ink-muted">Aún no tienes ventas pagadas.</p>
        ) : (
          <ul className="divide-y divide-line">
            {ventas.map((v) => (
              <li key={v.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Pedido #{v.numero}</span>
                  <span className="text-xs text-ink-muted">{fecha(v.created_at)} · Venta {dinero(v.total)} · Comisión {dinero(v.comision ?? 0)}</span>
                </span>
                <span className="text-right">
                  <span className="block font-extrabold">{dinero(v.neto_vendedor ?? 0)}</span>
                  <EstadoBadge estado={v.estado} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {retiros.length > 0 && (
        <section className="mt-5 rounded-xl border border-line bg-white p-4 shadow-card">
          <h2 className="mb-3 text-sm font-bold">Retiros</h2>
          <ul className="divide-y divide-line">
            {retiros.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                <span>{fecha(r.created_at)}</span>
                <span className="font-semibold">{dinero(r.monto)}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.estado === "pagado" ? "bg-green-100 text-green-800" : r.estado === "rechazado" ? "bg-gray-200 text-gray-700" : "bg-amber-100 text-amber-800"}`}>
                  {r.estado === "pagado" ? "Transferido" : r.estado === "rechazado" ? "Rechazado" : "Por transferir"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Saldo() {
  return (
    <PanelLayout activo="saldo">
      <Contenido />
    </PanelLayout>
  );
}
