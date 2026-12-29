"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ChevronLeft, MapPin, Package, Phone, ShieldCheck } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Chat } from "@/components/Chat";
import { QrEntrega } from "@/components/QrEntrega";
import { EstadoBadge } from "@/components/EstadoBadge";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { PASOS, ESTADOS, SELECT_PEDIDO, dinero, fecha, mensajeError, type EstadoPedido, type Pedido } from "@/lib/pedidos";

type Entrega = { direccion: string; referencia: string | null; telefono: string };

function Detalle() {
  const params = useSearchParams();
  const id = params.get("id");
  const nuevo = params.get("nuevo") === "1";
  const volviendoDePago = params.get("pago") === "ok";
  const { user, cargando } = useAuth();
  const router = useRouter();
  const [p, setP] = useState<Pedido | null>(null);
  const [entrega, setEntrega] = useState<Entrega | null>(null);
  const [estado, setEstado] = useState<"cargando" | "ok" | "nada">("cargando");
  const [error, setError] = useState("");
  const [trabajando, setTrabajando] = useState(false);
  const [modoPago, setModoPago] = useState<"simulado" | "deuna" | null>(null);

  useEffect(() => {
    if (!cargando && !user) router.replace("/ingresar/");
  }, [cargando, user, router]);

  const cargar = useCallback(async () => {
    if (!id || !user) return;
    const { data } = await supabase.from("pedidos").select(SELECT_PEDIDO).eq("id", id).maybeSingle();
    if (!data) return setEstado("nada");
    setP(data as unknown as Pedido);
    setEstado("ok");
    // Solo el comprador puede leer la entrega: para el vendedor esta consulta vuelve vacía.
    const { data: e } = await supabase.from("pedido_entrega").select("direccion,referencia,telefono").eq("pedido_id", id).maybeSingle();
    setEntrega((e as Entrega) ?? null);
  }, [id, user]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    supabase.from("configuracion").select("modo_pago").eq("id", 1).maybeSingle().then(({ data }) => setModoPago((data?.modo_pago as "simulado" | "deuna") ?? "deuna"));
  }, []);

  // Al volver del pago, el aviso de DeUna puede tardar unos segundos: se revisa varias veces.
  useEffect(() => {
    if (!volviendoDePago || p?.estado !== "pendiente") return;
    const t = setInterval(cargar, 3000);
    const fin = setTimeout(() => clearInterval(t), 60000);
    return () => {
      clearInterval(t);
      clearTimeout(fin);
    };
  }, [volviendoDePago, p?.estado, cargar]);

  async function pagar() {
    if (!p) return;
    setError("");
    setTrabajando(true);
    if (modoPago === "simulado") {
      const { error: err } = await supabase.rpc("simular_pago", { p_pedido: p.id });
      setTrabajando(false);
      if (err) setError(mensajeError(err));
      else cargar();
      return;
    }
    const { data, error: err } = await supabase.functions.invoke("crear-pago", { body: { pedido_id: p.id } });
    if (err || !data?.url) {
      setTrabajando(false);
      setError("No pudimos iniciar el pago. Intenta de nuevo en un momento.");
      return;
    }
    window.location.href = data.url as string;
  }

  async function cambiar(nuevoEstado: EstadoPedido) {
    if (!p) return;
    setError("");
    setTrabajando(true);
    const { error: err } = await supabase.rpc("cambiar_estado_pedido", { p_id: p.id, p_estado: nuevoEstado });
    setTrabajando(false);
    if (err) setError(mensajeError(err));
    else cargar();
  }

  if (!user || estado === "cargando") return <p className="py-10 text-center text-sm text-ink-muted">Cargando…</p>;
  if (estado === "nada" || !p)
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">No encontramos este pedido.</p>
        <Link href="/pedidos/" className="btn-primary mt-4">Mis compras</Link>
      </div>
    );

  const soyComprador = user.id === p.comprador_id;
  const otro = soyComprador ? p.vendedor?.nombre_tienda || p.vendedor?.nombre || "el vendedor" : p.comprador?.nombre || "el cliente";
  const cancelado = p.estado === "cancelado";
  const pasoActual = PASOS.indexOf(p.estado);

  // Acciones permitidas (deben coincidir con la función cambiar_estado_pedido de la base de datos).
  const accion =
    !soyComprador && p.estado === "pagado" ? { a: "preparando" as const, texto: "Empezar a preparar" }
    : !soyComprador && p.estado === "preparando" ? { a: "listo" as const, texto: "Listo para que AKOMO lo recoja" }
    : soyComprador && p.estado === "entregado" ? { a: "completado" as const, texto: "Confirmar que lo recibí" }
    : null;
  const puedeCancelar = soyComprador && p.estado === "pendiente";

  return (
    <>
      <Link href={soyComprador ? "/pedidos/" : "/vendedor/pedidos/"} className="mb-3 inline-flex items-center gap-1 text-sm text-ink-muted">
        <ChevronLeft className="h-4 w-4" /> {soyComprador ? "Mis compras" : "Pedidos recibidos"}
      </Link>

      {nuevo && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> ¡Pedido creado! Cuando el pago en línea esté activo podrás pagarlo aquí mismo. Mientras tanto puedes escribirle al vendedor.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-4">
          <section className="rounded-xl bg-white p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-lg font-extrabold">Pedido #{p.numero}</h1>
                <p className="text-xs text-ink-muted">{fecha(p.created_at)} · {soyComprador ? `Tienda: ${otro}` : `Cliente: ${otro}`}</p>
              </div>
              <EstadoBadge estado={p.estado} />
            </div>

            {!cancelado && (
              <ol className="mt-4 grid grid-cols-7 gap-1" aria-label="Progreso del pedido">
                {PASOS.map((s, i) => (
                  <li key={s} className="text-center">
                    <span className={`block h-1.5 rounded-full ${i <= pasoActual ? "bg-brand" : "bg-line"}`} />
                    <span className={`mt-1 hidden text-[10px] leading-tight sm:block ${i === pasoActual ? "font-bold text-ink" : "text-ink-muted"}`}>{ESTADOS[s].texto}</span>
                  </li>
                ))}
              </ol>
            )}
            {!cancelado && pasoActual >= 0 && (
              <p className="mt-2 text-xs font-semibold sm:hidden">Paso {pasoActual + 1} de {PASOS.length}: {ESTADOS[p.estado].texto}</p>
            )}

            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              {accion && (
                <button onClick={() => cambiar(accion.a)} disabled={trabajando} className="btn-primary disabled:opacity-60">{accion.texto}</button>
              )}
              {puedeCancelar && (
                <button onClick={() => confirm("¿Cancelar este pedido?") && cambiar("cancelado")} disabled={trabajando} className="btn-outline disabled:opacity-60">Cancelar pedido</button>
              )}
              {soyComprador && p.estado === "pendiente" && modoPago && (
                <button onClick={pagar} disabled={trabajando} className="btn-primary disabled:opacity-60">
                  {modoPago === "simulado" ? `Pagar ${dinero(p.total)} (prueba)` : `Pagar ${dinero(p.total)} con DeUna`}
                </button>
              )}
            </div>
            {soyComprador && p.estado === "pendiente" && (
              <p className="mt-3 flex items-start gap-2 text-xs text-ink-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                {volviendoDePago ? "Estamos confirmando tu pago, esto toma unos segundos…" : "Tu pedido queda reservado 30 minutos. Pagas a AKOMO y retenemos tu dinero hasta que confirmes que lo recibiste."}
              </p>
            )}
            {soyComprador && p.estado === "en_camino" && (
              <>
                <p className="mt-3 text-xs text-ink-muted">Tu pedido va en camino{p.repartidor ? ` con ${p.repartidor}` : ""}.</p>
                <QrEntrega pedidoId={p.id} repartidor={p.repartidor} />
              </>
            )}
            {soyComprador && p.estado === "entregado" && (
              <p className="mt-3 text-xs text-ink-muted">Si todo llegó bien, confirma la recepción. Si no lo haces, se confirmará solo a los 3 días.</p>
            )}
            {soyComprador && p.estado === "pagado" && (
              <p className="mt-3 flex items-start gap-2 text-xs text-green-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> Pago recibido. El vendedor ya puede preparar tu pedido.
              </p>
            )}
            {!soyComprador && p.neto_vendedor != null && (
              <p className="mt-3 rounded-lg bg-surface p-3 text-xs text-ink-muted">
                Comisión AKOMO: {dinero(p.comision ?? 0)} · <span className="font-semibold text-ink">Recibirás {dinero(p.neto_vendedor)}</span> cuando el cliente confirme la entrega.
              </p>
            )}
            {!soyComprador && p.estado === "pendiente" && (
              <p className="mt-3 text-xs text-ink-muted">Esperando el pago del cliente. Cuando pague, podrás preparar el pedido.</p>
            )}
          </section>

          <section className="rounded-xl bg-white p-4 shadow-card">
            <h2 className="mb-2 text-sm font-bold">Productos</h2>
            <ul className="divide-y divide-line">
              {p.pedido_items?.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface text-ink-muted">
                    {i.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.foto} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-5 w-5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="line-clamp-2">{i.titulo}</span>
                    <span className="text-xs text-ink-muted">{i.cantidad} × {dinero(i.precio)}</span>
                  </span>
                  <span className="text-sm font-semibold">{dinero(i.cantidad * i.precio)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex justify-between border-t border-line pt-3 text-sm">
              <span>Total</span><span className="text-lg font-extrabold">{dinero(p.total)}</span>
            </p>
          </section>

          {soyComprador && entrega && (
            <section className="rounded-xl bg-white p-4 text-sm shadow-card">
              <h2 className="mb-2 text-sm font-bold">Entrega</h2>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> <span>{entrega.direccion}{entrega.referencia ? ` · ${entrega.referencia}` : ""}</span></p>
              <p className="mt-1 flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-brand" /> {entrega.telefono}</p>
              <p className="mt-2 text-xs text-ink-muted">Solo tú, AKOMO y el repartidor de tu pedido ven estos datos.</p>
            </section>
          )}
          {!soyComprador && (
            <p className="rounded-xl bg-surface p-3 text-xs text-ink-muted">AKOMO recoge el pedido contigo y lo entrega al cliente. Por seguridad no compartimos los datos del cliente con el vendedor.</p>
          )}
        </div>

        <Chat pedidoId={p.id} yo={user.id} otro={otro} cerrado={cancelado} />
      </div>
    </>
  );
}

export default function PaginaPedido() {
  return (
    <>
      <Header />
      <main className="container-page py-5">
        <Suspense fallback={<p className="py-10 text-center text-sm text-ink-muted">Cargando…</p>}>
          <Detalle />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
