"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Send, ShieldAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { mensajeError } from "@/lib/pedidos";

type Mensaje = { id: number; autor_id: string; texto: string; created_at: string };

export function Chat({ pedidoId, yo, otro, cerrado = false }: { pedidoId: string; yo: string; otro: string; cerrado?: boolean }) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fin = useRef<HTMLDivElement>(null);

  const cargar = useCallback(async () => {
    const { data } = await supabase
      .from("mensajes")
      .select("id,autor_id,texto,created_at")
      .eq("pedido_id", pedidoId)
      .order("id", { ascending: true });
    if (data) setMensajes(data as Mensaje[]);
  }, [pedidoId]);

  // Se actualiza solo cada pocos segundos (sin necesidad de recargar).
  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 5000);
    return () => clearInterval(t);
  }, [cargar]);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "nearest" });
  }, [mensajes.length]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    setError("");
    setEnviando(true);
    const { error: err } = await supabase.from("mensajes").insert({ pedido_id: pedidoId, autor_id: yo, texto: t });
    setEnviando(false);
    if (err) {
      setError(mensajeError(err));
      return;
    }
    setTexto("");
    cargar();
  }

  return (
    <section className="rounded-xl bg-white shadow-card" aria-label="Chat del pedido">
      <h2 className="border-b border-line px-4 py-3 text-sm font-bold">Chat con {otro}</h2>
      <ul className="max-h-80 min-h-32 space-y-2 overflow-y-auto p-4">
        {mensajes.length === 0 && <li className="py-6 text-center text-sm text-ink-muted">Aún no hay mensajes. Escribe para coordinar tu pedido.</li>}
        {mensajes.map((m) => (
          <li key={m.id} className={`flex ${m.autor_id === yo ? "justify-end" : "justify-start"}`}>
            <span className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${m.autor_id === yo ? "bg-brand text-white" : "bg-surface"}`}>
              {m.texto}
            </span>
          </li>
        ))}
        <div ref={fin} />
      </ul>
      {cerrado ? (
        <p className="border-t border-line p-3 text-center text-xs text-ink-muted">Este pedido fue cancelado: el chat está cerrado.</p>
      ) : (
        <form onSubmit={enviar} className="border-t border-line p-3">
          {error && (
            <p role="alert" className="mb-2 flex items-start gap-2 rounded-lg bg-brand-soft p-2.5 text-xs text-brand-dark">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error}
            </p>
          )}
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="msg">Mensaje</label>
            <input
              id="msg"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={500}
              placeholder="Escribe un mensaje…"
              className="min-w-0 flex-1 rounded-full border border-line px-4 py-2 text-sm outline-none focus:border-brand"
            />
            <button type="submit" disabled={enviando || !texto.trim()} aria-label="Enviar" className="rounded-full bg-brand p-2.5 text-white disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
