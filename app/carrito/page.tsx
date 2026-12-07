"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Minus, Package, Plus, ShieldCheck, ShoppingCart, Store, Trash2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/components/AuthProvider";
import { useCarrito } from "@/lib/carrito";
import { supabase } from "@/lib/supabase";
import { dinero, mensajeError } from "@/lib/pedidos";

export default function Carrito() {
  const { items, total, cambiar, quitar, vaciar } = useCarrito();
  const { user, cargando } = useAuth();
  const router = useRouter();
  const [entrega, setEntrega] = useState({ direccion: "", referencia: "", telefono: "" });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  // Recuerda el teléfono privado si la persona ya lo guardó.
  useEffect(() => {
    if (!user) return;
    supabase
      .from("perfiles_privados")
      .select("telefono")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.telefono) setEntrega((e) => ({ ...e, telefono: e.telefono || data.telefono }));
      });
  }, [user]);

  const tiendas = Array.from(new Set(items.map((i) => i.vendedor_id))).map((vid) => ({
    vid,
    nombre: items.find((i) => i.vendedor_id === vid)?.tienda ?? "Vendedor",
    lista: items.filter((i) => i.vendedor_id === vid),
  }));

  function irAIngresar() {
    try {
      localStorage.setItem("akomo_volver", "/carrito/");
    } catch {
      /* ignorar */
    }
    router.push("/ingresar/");
  }

  async function pedir(e: FormEvent) {
    e.preventDefault();
    if (!user) return irAIngresar();
    setError("");
    setEnviando(true);
    const { data, error: err } = await supabase.rpc("crear_pedido", {
      p_items: items.map((i) => ({ producto_id: i.id, cantidad: i.cantidad })),
      p_direccion: entrega.direccion,
      p_referencia: entrega.referencia,
      p_telefono: entrega.telefono,
    });
    if (err) {
      setError(mensajeError(err));
      setEnviando(false);
      return;
    }
    vaciar();
    const ids = (data ?? []) as string[];
    router.push(ids.length === 1 ? `/pedido/?id=${ids[0]}&nuevo=1` : "/pedidos/");
  }

  const campo = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand";

  return (
    <>
      <Header />
      <main className="container-page py-5">
        <h1 className="text-xl font-extrabold">Mi carrito</h1>

        {items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-line p-10 text-center">
            <ShoppingCart className="mx-auto h-10 w-10 text-ink-muted" strokeWidth={1.25} />
            <p className="mt-3 font-semibold">Tu carrito está vacío</p>
            <Link href="/buscar/" className="btn-primary mt-4">Buscar productos</Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_22rem]">
            <div className="space-y-4">
              {tiendas.map((t) => (
                <section key={t.vid} className="rounded-xl bg-white p-3 shadow-card">
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-bold"><Store className="h-4 w-4" aria-hidden="true" /> {t.nombre}</h2>
                  <ul className="divide-y divide-line">
                    {t.lista.map((i) => (
                      <li key={i.id} className="flex gap-3 py-3">
                        <Link href={`/producto/?id=${i.id}`} className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface text-ink-muted">
                          {i.foto ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={i.foto} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-6 w-6" />
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm">{i.titulo}</p>
                          <p className="mt-0.5 text-sm font-extrabold text-brand">{dinero(i.precio)}</p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <button onClick={() => cambiar(i.id, i.cantidad - 1)} aria-label="Menos" className="rounded-full border border-line p-1"><Minus className="h-3.5 w-3.5" /></button>
                            <span className="w-6 text-center text-sm font-semibold">{i.cantidad}</span>
                            <button onClick={() => cambiar(i.id, i.cantidad + 1)} aria-label="Más" disabled={i.cantidad >= i.stock} className="rounded-full border border-line p-1 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
                            <button onClick={() => quitar(i.id)} aria-label={`Quitar ${i.titulo}`} className="ml-auto rounded-lg p-2 text-ink-muted hover:bg-brand-soft hover:text-brand"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <form onSubmit={pedir} className="h-fit space-y-3 rounded-xl bg-white p-4 shadow-card">
              <h2 className="text-sm font-bold">Datos de entrega</h2>
              {!cargando && !user && (
                <p className="rounded-lg bg-brand-soft p-3 text-sm text-brand-dark">Para pedir necesitas una cuenta. Tu carrito se guarda.</p>
              )}
              <label className="block text-sm font-medium">Dirección
                <input className={campo} value={entrega.direccion} onChange={(e) => setEntrega((s) => ({ ...s, direccion: e.target.value }))} required={!!user} placeholder="Calle, número, barrio" />
              </label>
              <label className="block text-sm font-medium">Referencia
                <input className={campo} value={entrega.referencia} onChange={(e) => setEntrega((s) => ({ ...s, referencia: e.target.value }))} placeholder="Frente a la farmacia…" />
              </label>
              <label className="block text-sm font-medium">Tu teléfono
                <input className={campo} type="tel" value={entrega.telefono} onChange={(e) => setEntrega((s) => ({ ...s, telefono: e.target.value }))} required={!!user} placeholder="0991234567" />
              </label>
              <p className="text-xs text-ink-muted">Solo AKOMO ve tu dirección y teléfono, para hacerte la entrega. El vendedor no los recibe.</p>

              <div className="border-t border-line pt-3">
                <p className="flex justify-between text-sm"><span>Total</span><span className="text-xl font-extrabold">{dinero(total)}</span></p>
                {tiendas.length > 1 && <p className="mt-1 text-xs text-ink-muted">Se crearán {tiendas.length} pedidos, uno por tienda.</p>}
              </div>

              {error && <p role="alert" className="rounded-lg bg-brand-soft p-3 text-sm text-brand-dark">{error}</p>}

              <button type="submit" disabled={enviando} className="btn-primary w-full py-3 text-base disabled:opacity-60">
                {enviando ? "Creando pedido…" : user ? "Hacer pedido" : "Ingresar para pedir"}
              </button>
              <p className="flex items-start gap-2 text-xs text-ink-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                El pago en línea se activa muy pronto. Tu dinero quedará protegido hasta que confirmes la entrega.
              </p>
            </form>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
