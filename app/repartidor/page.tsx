"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, MapPin, Navigation, Phone, QrCode } from "lucide-react";
import { Header } from "@/components/Header";
import { EscanerQR } from "@/components/EscanerQR";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { dinero, errorEntrega, mensajeError, type Pedido } from "@/lib/pedidos";

type Entrega = { pedido_id: string; direccion: string; referencia: string | null; telefono: string };
type Resultado = { ok: boolean; numero?: number; error?: string };

const SELECT = "id,numero,total,estado,created_at,updated_at,pedido_items(id,titulo,cantidad),vendedor:profiles!vendedor_id(nombre,nombre_tienda,ciudad),comprador:profiles!comprador_id(nombre)";

export default function Repartidor() {
  const { user, cargando } = useAuth();
  const router = useRouter();
  const [permiso, setPermiso] = useState<"revisando" | "si" | "no">("revisando");
  const [lista, setLista] = useState<Pedido[] | null>(null);
  const [entregas, setEntregas] = useState<Record<string, Entrega>>({});
  const [hechas, setHechas] = useState<Pedido[]>([]);
  const [escaneando, setEscaneando] = useState(false);
  const [codigos, setCodigos] = useState<Record<string, string>>({});
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    if (!cargando && !user) router.replace("/ingresar/");
  }, [cargando, user, router]);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("es_repartidor").then(({ data }) => setPermiso(data === true ? "si" : "no"));
  }, [user]);

  const cargar = useCallback(async () => {
    const { data } = await supabase.from("pedidos").select(SELECT).eq("estado", "en_camino").order("updated_at", { ascending: true });
    const pedidos = (data ?? []) as unknown as Pedido[];
    setLista(pedidos);
    if (pedidos.length) {
      const { data: e } = await supabase.from("pedido_entrega").select("pedido_id,direccion,referencia,telefono").in("pedido_id", pedidos.map((p) => p.id));
      setEntregas(Object.fromEntries(((e ?? []) as Entrega[]).map((x) => [x.pedido_id, x])));
    }
    const { data: h } = await supabase.from("pedidos").select(SELECT).in("estado", ["entregado", "completado"]).order("updated_at", { ascending: false }).limit(5);
    setHechas((h ?? []) as unknown as Pedido[]);
  }, []);

  useEffect(() => {
    if (permiso === "si") cargar();
  }, [permiso, cargar]);

  async function confirmar(args: { p_token?: string; p_pedido?: string; p_codigo?: string }) {
    setError("");
    setOk("");
    setTrabajando(true);
    const { data, error: err } = await supabase.rpc("confirmar_entrega", { p_token: args.p_token ?? null, p_pedido: args.p_pedido ?? null, p_codigo: args.p_codigo ?? null });
    setTrabajando(false);
    if (err) return setError(mensajeError(err));
    const r = data as Resultado;
    if (!r.ok) return setError(errorEntrega(r.error ?? ""));
    setOk(`Pedido #${r.numero} entregado. ¡Buen trabajo!`);
    setCodigos({});
    cargar();
  }

  function alLeer(texto: string) {
    setEscaneando(false);
    if (!texto.startsWith("AKOMO:")) return setError("Ese QR no es de AKOMO. Pídele al cliente el QR de su pedido.");
    confirmar({ p_token: texto.slice(6) });
  }

  if (permiso !== "si")
    return (
      <>
        <Header />
        <main className="container-page max-w-xl py-10 text-center text-sm text-ink-muted">
          {permiso === "revisando" ? "Cargando…" : "Esta sección es solo para repartidores de AKOMO. Si deberías tener acceso, pide al administrador que active tu cuenta."}
        </main>
      </>
    );

  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-5">
        <h1 className="text-xl font-black">Mis entregas</h1>
        <p className="text-sm text-ink-muted">Al llegar, escanea el QR que te muestra el cliente en su pedido.</p>

        <button onClick={() => { setError(""); setOk(""); setEscaneando(true); }} className="btn-comprar mt-4 w-full">
          <QrCode className="h-5 w-5" aria-hidden="true" /> Escanear QR del cliente
        </button>

        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {ok && <p role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-800"><CheckCircle2 className="h-5 w-5" aria-hidden="true" /> {ok}</p>}

        <h2 className="mb-2 mt-6 text-sm font-bold">Por entregar</h2>
        {!lista ? (
          <p className="py-6 text-center text-sm text-ink-muted">Cargando…</p>
        ) : lista.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">No tienes entregas pendientes.</p>
        ) : (
          <ul className="space-y-3">
            {lista.map((p) => {
              const e = entregas[p.id];
              const mapa = e ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.direccion}, Santo Domingo, Ecuador`)}` : "";
              return (
                <li key={p.id} className="rounded-2xl bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-bold">Pedido #{p.numero}</p>
                    <span className="font-extrabold text-price">{dinero(p.total)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    De {p.vendedor?.nombre_tienda || p.vendedor?.nombre || "vendedor"} · Para {p.comprador?.nombre || "cliente"}
                  </p>
                  <ul className="mt-2 text-sm">
                    {p.pedido_items?.map((i) => <li key={i.id} className="truncate">{i.cantidad} × {i.titulo}</li>)}
                  </ul>
                  {e && (
                    <div className="mt-3 space-y-1 rounded-xl bg-surface p-3 text-sm">
                      <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" /> <span>{e.direccion}{e.referencia ? ` · ${e.referencia}` : ""}</span></p>
                      <p className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" /> {e.telefono}</p>
                      <div className="flex gap-2 pt-1">
                        <a href={mapa} target="_blank" rel="noreferrer" className="btn-suave flex-1 !py-2 text-sm"><Navigation className="h-4 w-4" aria-hidden="true" /> Cómo llegar</a>
                        <a href={`tel:${e.telefono}`} className="btn-suave flex-1 !py-2 text-sm"><Phone className="h-4 w-4" aria-hidden="true" /> Llamar</a>
                      </div>
                    </div>
                  )}
                  <form
                    onSubmit={(ev) => { ev.preventDefault(); confirmar({ p_pedido: p.id, p_codigo: codigos[p.id] ?? "" }); }}
                    className="mt-3 flex gap-2"
                  >
                    <label className="sr-only" htmlFor={`cod-${p.id}`}>Código de 6 dígitos</label>
                    <input
                      id={`cod-${p.id}`}
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={codigos[p.id] ?? ""}
                      onChange={(ev) => setCodigos((c) => ({ ...c, [p.id]: ev.target.value.replace(/\D/g, "") }))}
                      placeholder="Código de 6 dígitos"
                      className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand"
                    />
                    <button type="submit" disabled={trabajando || (codigos[p.id] ?? "").length !== 6} className="btn-primary disabled:opacity-50">Confirmar</button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}

        {hechas.length > 0 && (
          <>
            <h2 className="mb-2 mt-6 text-sm font-bold">Entregadas recientemente</h2>
            <ul className="space-y-2">
              {hechas.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-xl bg-white p-3 text-sm shadow-card">
                  <span>Pedido #{p.numero}</span>
                  <span className="flex items-center gap-1 text-xs font-semibold text-green-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Entregado</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
      {escaneando && <EscanerQR onLeido={alLeer} onCerrar={() => setEscaneando(false)} />}
    </>
  );
}
