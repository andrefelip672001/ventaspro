"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { EstadoBadge } from "@/components/EstadoBadge";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { SELECT_PEDIDO, dinero, fecha, mensajeError, type EstadoPedido, type Pedido } from "@/lib/pedidos";

type Resumen = {
  por_preparar: number; por_recoger: number; en_camino: number; por_confirmar: number;
  ventas_total: number; comisiones_ganadas: number; comisiones_pendientes: number; retenido_vendedores: number;
  retiros_pendientes_n: number; retiros_pendientes_monto: number; reembolsos_pendientes: number;
  comision_pct: number; modo_pago: string;
};
type Entrega = { direccion: string; referencia: string | null; telefono: string };
type PedidoAdmin = Pedido & {
  repartidor_id?: string | null;
  pedido_entrega?: Entrega | Entrega[] | null;
  vendedor?: { nombre: string | null; nombre_tienda: string | null; ciudad: string | null; perfiles_privados?: { telefono: string | null } | { telefono: string | null }[] | null } | null;
};
type Rep = { id: string; nombre: string; correo: string | null; activo: boolean; en_camino: number };
type RetiroAdmin = { id: string; monto: number; cuenta: string; estado: string; created_at: string; profiles?: { nombre: string | null; nombre_tienda: string | null } | null };
type PagoAdmin = { id: number; monto: number; proveedor: string; referencia: string; estado: string; pedidos?: { numero: number } | { numero: number }[] | null };

const uno = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? x[0] ?? null : x ?? null);

const PESTAÑAS = [
  { id: "resumen", texto: "Resumen" },
  { id: "pedidos", texto: "Pedidos" },
  { id: "retiros", texto: "Retiros" },
  { id: "reembolsos", texto: "Reembolsos" },
  { id: "repartidores", texto: "Repartidores" },
  { id: "ajustes", texto: "Ajustes" },
] as const;
type Pestaña = (typeof PESTAÑAS)[number]["id"];

const FILTROS: { id: string; texto: string; estados: EstadoPedido[] | null }[] = [
  { id: "recoger", texto: "Por recoger", estados: ["listo"] },
  { id: "camino", texto: "En camino", estados: ["en_camino"] },
  { id: "confirmar", texto: "Entregados", estados: ["entregado"] },
  { id: "preparar", texto: "Pagados", estados: ["pagado", "preparando"] },
  { id: "todos", texto: "Todos", estados: null },
];

function Aviso({ error, ok }: { error: string; ok: string }) {
  return (
    <>
      {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {ok && <p role="status" className="mb-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{ok}</p>}
    </>
  );
}

function Panel() {
  const [pestaña, setPestaña] = useState<Pestaña>("resumen");
  const [filtro, setFiltro] = useState("recoger");
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [pedidos, setPedidos] = useState<PedidoAdmin[] | null>(null);
  const [retiros, setRetiros] = useState<RetiroAdmin[]>([]);
  const [pagos, setPagos] = useState<PagoAdmin[]>([]);
  const [repartidor, setRepartidor] = useState<Record<string, string>>({});
  const [reps, setReps] = useState<Rep[]>([]);
  const [correoRep, setCorreoRep] = useState("");
  const [pct, setPct] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [trabajando, setTrabajando] = useState(false);

  const cargar = useCallback(async () => {
    const r = await supabase.rpc("admin_resumen");
    if (r.data) {
      setResumen(r.data as Resumen);
      setPct((p) => p || String((r.data as Resumen).comision_pct));
    }
    const estados = FILTROS.find((f) => f.id === filtro)?.estados;
    let q = supabase
      .from("pedidos")
      .select(
        `${SELECT_PEDIDO}, pedido_entrega(direccion,referencia,telefono)`.replace(
          "vendedor:profiles!vendedor_id(nombre,nombre_tienda)",
          "vendedor:profiles!vendedor_id(nombre,nombre_tienda,ciudad,perfiles_privados(telefono))",
        ),
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (estados) q = q.in("estado", estados);
    const [p, re, pa, rp] = await Promise.all([
      q,
      supabase.from("retiros").select("id,monto,cuenta,estado,created_at,profiles(nombre,nombre_tienda)").order("created_at", { ascending: false }).limit(60),
      supabase.from("pagos").select("id,monto,proveedor,referencia,estado,pedidos(numero)").eq("estado", "requiere_reembolso").order("id", { ascending: false }),
      supabase.rpc("admin_listar_repartidores"),
    ]);
    setReps((rp.data ?? []) as Rep[]);
    setPedidos((p.data ?? []) as unknown as PedidoAdmin[]);
    setRetiros((re.data ?? []) as unknown as RetiroAdmin[]);
    setPagos((pa.data ?? []) as unknown as PagoAdmin[]);
  }, [filtro]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function ejecutar(accion: () => PromiseLike<{ error: { message: string } | null }>, mensajeOk: string) {
    setError("");
    setOk("");
    setTrabajando(true);
    const { error: err } = await accion();
    setTrabajando(false);
    if (err) setError(mensajeError(err));
    else {
      setOk(mensajeOk);
      cargar();
    }
  }

  const cambiar = (id: string, estado: EstadoPedido, texto: string) =>
    ejecutar(() => supabase.rpc("admin_cambiar_estado", { p_id: id, p_estado: estado, p_repartidor: repartidor[id] || null }), texto);

  async function agregarRepartidor(e: FormEvent) {
    e.preventDefault();
    await ejecutar(() => supabase.rpc("admin_agregar_repartidor", { p_correo: correoRep }), "Repartidor agregado. Ya puede entrar a “Mis entregas” desde su cuenta.");
    setCorreoRep("");
  }

  async function guardarComision(e: FormEvent) {
    e.preventDefault();
    await ejecutar(() => supabase.rpc("admin_set_comision", { p_pct: Number(pct) }), "Comisión actualizada. Aplica a los pedidos que se paguen desde ahora.");
  }

  const tarjeta = (etiqueta: string, valor: string | number, ir?: { p: Pestaña; f?: string }) => (
    <li key={etiqueta}>
      <button
        onClick={() => { if (ir) { setPestaña(ir.p); if (ir.f) setFiltro(ir.f); } }}
        disabled={!ir}
        className="w-full rounded-xl bg-white p-4 text-left shadow-card disabled:cursor-default"
      >
        <span className="block text-xs text-ink-muted">{etiqueta}</span>
        <span className="text-2xl font-extrabold">{valor}</span>
      </button>
    </li>
  );

  return (
    <>
      <h1 className="text-xl font-extrabold">Panel AKOMO</h1>
      <nav aria-label="Secciones" className="mt-3 flex gap-1 overflow-x-auto border-b border-line">
        {PESTAÑAS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setPestaña(t.id); setError(""); setOk(""); }}
            className={`shrink-0 border-b-2 px-4 py-2 text-sm font-semibold ${pestaña === t.id ? "border-brand text-brand" : "border-transparent text-ink-muted"}`}
          >
            {t.texto}
            {t.id === "retiros" && !!resumen?.retiros_pendientes_n && <span className="ml-1.5 rounded-full bg-brand px-1.5 text-[10px] text-white">{resumen.retiros_pendientes_n}</span>}
            {t.id === "reembolsos" && !!resumen?.reembolsos_pendientes && <span className="ml-1.5 rounded-full bg-brand px-1.5 text-[10px] text-white">{resumen.reembolsos_pendientes}</span>}
          </button>
        ))}
      </nav>

      <div className="mt-4">
        <Aviso error={error} ok={ok} />

        {pestaña === "resumen" && resumen && (
          <>
            <h2 className="mb-2 text-sm font-bold">Hoy hay que atender</h2>
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {tarjeta("Por recoger al vendedor", resumen.por_recoger, { p: "pedidos", f: "recoger" })}
              {tarjeta("En camino", resumen.en_camino, { p: "pedidos", f: "camino" })}
              {tarjeta("Entregados sin confirmar", resumen.por_confirmar, { p: "pedidos", f: "confirmar" })}
              {tarjeta("Pagados, vendedor preparando", resumen.por_preparar, { p: "pedidos", f: "preparar" })}
              {tarjeta("Retiros por transferir", `${resumen.retiros_pendientes_n} · ${dinero(resumen.retiros_pendientes_monto)}`, { p: "retiros" })}
              {tarjeta("Reembolsos pendientes", resumen.reembolsos_pendientes, { p: "reembolsos" })}
            </ul>
            <h2 className="mb-2 mt-6 text-sm font-bold">Dinero</h2>
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {tarjeta("Ventas pagadas (total)", dinero(resumen.ventas_total))}
              {tarjeta("Comisión ganada (confirmada)", dinero(resumen.comisiones_ganadas))}
              {tarjeta("Comisión por confirmar", dinero(resumen.comisiones_pendientes))}
              {tarjeta("Retenido para vendedores", dinero(resumen.retenido_vendedores))}
            </ul>
            <p className="mt-3 text-xs text-ink-muted">Comisión actual: {resumen.comision_pct} % · Modo de pago: {resumen.modo_pago === "simulado" ? "PRUEBA (simulado)" : "DeUna"}</p>
          </>
        )}

        {pestaña === "pedidos" && (
          <>
            <div className="mb-3 flex gap-2 overflow-x-auto">
              {FILTROS.map((f) => (
                <button key={f.id} onClick={() => setFiltro(f.id)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${filtro === f.id ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>
                  {f.texto}
                </button>
              ))}
            </div>
            {!pedidos ? (
              <p className="py-6 text-center text-sm text-ink-muted">Cargando…</p>
            ) : pedidos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">No hay pedidos en esta lista.</p>
            ) : (
              <ul className="space-y-3">
                {pedidos.map((p) => {
                  const ent = uno(p.pedido_entrega);
                  const tel = uno(p.vendedor?.perfiles_privados)?.telefono;
                  return (
                    <li key={p.id}>
                      <details className="rounded-xl bg-white shadow-card">
                        <summary className="flex cursor-pointer items-center gap-3 p-3">
                          <span className="min-w-0 flex-1 text-sm">
                            <span className="block font-semibold">Pedido #{p.numero} · {dinero(p.total)}</span>
                            <span className="block truncate text-xs text-ink-muted">
                              {p.vendedor?.nombre_tienda || p.vendedor?.nombre || "Vendedor"} → {p.comprador?.nombre || "Cliente"} · {fecha(p.created_at)}
                            </span>
                          </span>
                          <EstadoBadge estado={p.estado} />
                        </summary>
                        <div className="space-y-3 border-t border-line p-3 text-sm">
                          <ul className="space-y-1">
                            {p.pedido_items?.map((i) => (
                              <li key={i.id} className="flex justify-between gap-3"><span className="min-w-0 truncate">{i.cantidad} × {i.titulo}</span><span>{dinero(i.cantidad * i.precio)}</span></li>
                            ))}
                          </ul>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div className="rounded-lg bg-surface p-3">
                              <p className="text-xs font-bold">Recoger en</p>
                              <p>{p.vendedor?.nombre_tienda || p.vendedor?.nombre}</p>
                              <p className="text-xs text-ink-muted">{p.vendedor?.ciudad ?? "—"} · Tel. {tel ?? "sin teléfono"}</p>
                            </div>
                            <div className="rounded-lg bg-surface p-3">
                              <p className="text-xs font-bold">Entregar a</p>
                              <p>{ent?.direccion ?? "—"}{ent?.referencia ? ` · ${ent.referencia}` : ""}</p>
                              <p className="text-xs text-ink-muted">Tel. {ent?.telefono ?? "—"}</p>
                            </div>
                          </div>
                          {p.neto_vendedor != null && (
                            <p className="text-xs text-ink-muted">Comisión {dinero(p.comision ?? 0)} · Vendedor recibe {dinero(p.neto_vendedor)}{p.repartidor ? ` · Repartidor: ${p.repartidor}` : ""}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            {p.estado === "listo" && (
                              <>
                                <select
                                  value={repartidor[p.id] ?? ""}
                                  onChange={(e) => setRepartidor((r) => ({ ...r, [p.id]: e.target.value }))}
                                  aria-label="Repartidor"
                                  className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand"
                                >
                                  <option value="">Elige repartidor…</option>
                                  {reps.filter((r) => r.activo).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                                </select>
                                <button disabled={trabajando || !repartidor[p.id]} onClick={() => cambiar(p.id, "en_camino", `Pedido #${p.numero} en camino. El cliente ya puede ver su QR.`)} className="btn-primary disabled:opacity-60">Ya lo recogí · en camino</button>
                              </>
                            )}
                            {p.estado === "en_camino" && (
                              <>
                                <select
                                  value={repartidor[p.id] ?? p.repartidor_id ?? ""}
                                  onChange={(e) => {
                                    const nuevoRep = e.target.value;
                                    setRepartidor((r) => ({ ...r, [p.id]: nuevoRep }));
                                    if (nuevoRep && nuevoRep !== p.repartidor_id) ejecutar(() => supabase.rpc("admin_reasignar_repartidor", { p_id: p.id, p_repartidor: nuevoRep }), `Pedido #${p.numero} reasignado.`);
                                  }}
                                  aria-label="Repartidor asignado"
                                  className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand"
                                >
                                  {reps.filter((r) => r.activo || r.id === p.repartidor_id).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                                </select>
                                <button disabled={trabajando} onClick={() => confirm("La entrega normal la confirma el repartidor escaneando el QR del cliente. ¿Marcarla entregada a mano?") && cambiar(p.id, "entregado", `Pedido #${p.numero} entregado.`)} className="btn-outline disabled:opacity-60">Marcar entregado (a mano)</button>
                              </>
                            )}
                            {p.estado === "entregado" && (
                              <button disabled={trabajando} onClick={() => cambiar(p.id, "completado", `Pedido #${p.numero} completado: pago liberado al vendedor.`)} className="btn-primary disabled:opacity-60">Completar y liberar pago</button>
                            )}
                            {!["entregado", "completado", "cancelado"].includes(p.estado) && (
                              <button
                                disabled={trabajando}
                                onClick={() => confirm(`¿Cancelar el pedido #${p.numero}? Se devuelve el stock${p.estado === "pendiente" ? "" : " y queda pendiente reembolsar al cliente"}.`) &&
                                  ejecutar(() => supabase.rpc("admin_cancelar_pedido", { p_id: p.id }), `Pedido #${p.numero} cancelado.`)}
                                className="btn-outline text-brand disabled:opacity-60"
                              >
                                Cancelar{p.estado === "pendiente" ? "" : " y reembolsar"}
                              </button>
                            )}
                            <Link href={`/pedido/?id=${p.id}`} className="ml-auto text-xs font-semibold text-brand">Ver chat y detalle</Link>
                          </div>
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        {pestaña === "retiros" && (
          <>
            <p className="mb-3 text-xs text-ink-muted">Transfiere a la cuenta indicada y luego pulsa "Ya transferí". Si rechazas, el dinero vuelve al saldo del vendedor.</p>
            {retiros.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">Sin retiros todavía.</p>
            ) : (
              <ul className="space-y-3">
                {retiros.map((r) => (
                  <li key={r.id} className="rounded-xl bg-white p-3 text-sm shadow-card">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold">{r.profiles?.nombre_tienda || r.profiles?.nombre || "Vendedor"}</span>
                      <span className="text-lg font-extrabold">{dinero(r.monto)}</span>
                    </div>
                    <p className="mt-1 break-words text-xs text-ink-muted">{r.cuenta}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-ink-muted">{fecha(r.created_at)}</span>
                      {r.estado === "solicitado" ? (
                        <span className="ml-auto flex gap-2">
                          <button disabled={trabajando} onClick={() => ejecutar(() => supabase.rpc("admin_resolver_retiro", { p_id: r.id, p_estado: "rechazado" }), "Retiro rechazado.")} className="btn-outline px-3 py-1.5 text-xs disabled:opacity-60">Rechazar</button>
                          <button disabled={trabajando} onClick={() => confirm(`¿Ya transferiste ${dinero(r.monto)}?`) && ejecutar(() => supabase.rpc("admin_resolver_retiro", { p_id: r.id, p_estado: "pagado" }), "Retiro marcado como transferido.")} className="btn-primary px-3 py-1.5 text-xs disabled:opacity-60">Ya transferí</button>
                        </span>
                      ) : (
                        <span className="ml-auto text-xs font-semibold">{r.estado === "pagado" ? "Transferido" : "Rechazado"}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {pestaña === "reembolsos" && (
          <>
            <p className="mb-3 text-xs text-ink-muted">Pagos que hay que devolver al cliente (pedido cancelado o pago llegado tarde). Devuélvelo desde DeUna y luego márcalo aquí.</p>
            {pagos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">No hay reembolsos pendientes.</p>
            ) : (
              <ul className="space-y-3">
                {pagos.map((g) => (
                  <li key={g.id} className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm shadow-card">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">Pedido #{uno(g.pedidos)?.numero} · {dinero(g.monto)}</span>
                      <span className="block truncate text-xs text-ink-muted">{g.proveedor} · ref. {g.referencia}</span>
                    </span>
                    <button disabled={trabajando} onClick={() => ejecutar(() => supabase.rpc("admin_marcar_reembolsado", { p_pago: g.id }), "Marcado como reembolsado.")} className="btn-primary px-3 py-1.5 text-xs disabled:opacity-60">Ya reembolsé</button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {pestaña === "repartidores" && (
          <>
            <form onSubmit={agregarRepartidor} className="mb-4 flex max-w-lg gap-2">
              <label className="sr-only" htmlFor="correo-rep">Correo del repartidor</label>
              <input id="correo-rep" type="email" required value={correoRep} onChange={(e) => setCorreoRep(e.target.value)} placeholder="Correo con el que se registró" className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand" />
              <button type="submit" disabled={trabajando} className="btn-primary disabled:opacity-60">Agregar</button>
            </form>
            <p className="mb-3 text-xs text-ink-muted">La persona primero crea su cuenta en AKOMO; luego la agregas aquí con su correo. Verá “Mis entregas” en su cuenta.</p>
            {reps.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">Todavía no hay repartidores.</p>
            ) : (
              <ul className="space-y-2">
                {reps.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm shadow-card">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{r.nombre}</span>
                      <span className="block truncate text-xs text-ink-muted">{r.correo} · {r.en_camino} en camino</span>
                    </span>
                    <button
                      disabled={trabajando}
                      onClick={() => ejecutar(() => supabase.rpc("admin_set_repartidor_activo", { p_id: r.id, p_activo: !r.activo }), r.activo ? "Repartidor desactivado." : "Repartidor activado.")}
                      className={`${r.activo ? "btn-outline" : "btn-primary"} px-3 py-1.5 text-xs disabled:opacity-60`}
                    >
                      {r.activo ? "Desactivar" : "Activar"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {pestaña === "ajustes" && (
          <form onSubmit={guardarComision} className="max-w-sm space-y-3 rounded-xl bg-white p-4 shadow-card">
            <h2 className="text-sm font-bold">Comisión de AKOMO</h2>
            <label className="block text-sm font-medium">Porcentaje que se descuenta al vendedor
              <input type="number" min="0" max="100" step="0.01" value={pct} onChange={(e) => setPct(e.target.value)} required className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand" />
            </label>
            <p className="text-xs text-ink-muted">Solo afecta a los pedidos que se paguen después del cambio. Los ya pagados mantienen su comisión.</p>
            <button type="submit" disabled={trabajando} className="btn-primary w-full disabled:opacity-60">Guardar</button>
          </form>
        )}
      </div>
    </>
  );
}

export default function Admin() {
  const { user, cargando } = useAuth();
  const router = useRouter();
  const [permiso, setPermiso] = useState<"revisando" | "si" | "no">("revisando");

  useEffect(() => {
    if (!cargando && !user) router.replace("/ingresar/");
  }, [cargando, user, router]);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("es_admin").then(({ data }) => setPermiso(data === true ? "si" : "no"));
  }, [user]);

  return (
    <>
      <Header />
      <main className="container-page py-5">
        {permiso === "revisando" && <p className="py-10 text-center text-sm text-ink-muted">Cargando…</p>}
        {permiso === "no" && (
          <div className="py-16 text-center">
            <p className="font-semibold">Esta sección es solo para el equipo de AKOMO.</p>
            <Link href="/" className="btn-primary mt-4">Volver al inicio</Link>
          </div>
        )}
        {permiso === "si" && <Panel />}
      </main>
    </>
  );
}
