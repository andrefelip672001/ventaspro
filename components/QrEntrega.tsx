"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode } from "lucide-react";
import { supabase } from "@/lib/supabase";

// QR de entrega del comprador. Solo él puede leer el código (lo protege la base de datos).
export function QrEntrega({ pedidoId, repartidor }: { pedidoId: string; repartidor?: string | null }) {
  const [codigo, setCodigo] = useState<string | null>(null);
  const [imagen, setImagen] = useState("");
  const [usado, setUsado] = useState(false);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    let vivo = true;
    const cargar = async () => {
      const { data, error } = await supabase.from("pedido_qr").select("token,codigo,usado_at").eq("pedido_id", pedidoId).maybeSingle();
      if (!vivo) return;
      if (error || !data) return setFalla(true);
      setFalla(false);
      setCodigo(data.codigo as string);
      setUsado(!!data.usado_at);
      const url = await QRCode.toDataURL(`AKOMO:${data.token}`, { margin: 1, width: 280, errorCorrectionLevel: "M" });
      if (vivo) setImagen(url);
    };
    cargar();
    return () => { vivo = false; };
  }, [pedidoId]);

  if (falla) return <p className="mt-3 rounded-lg bg-surface p-3 text-xs text-ink-muted">Tu código de entrega aparecerá aquí en unos segundos. Si no sale, recarga la página.</p>;

  return (
    <section aria-label="Código de entrega" className="mt-3 rounded-2xl border-2 border-brand/20 bg-brand-soft p-4 text-center">
      <p className="flex items-center justify-center gap-1.5 text-sm font-bold text-brand"><QrCode className="h-4 w-4" aria-hidden="true" /> Tu código de entrega</p>
      <p className="mt-1 text-xs text-ink-muted">
        {usado ? "Entrega confirmada." : `Muéstrale este QR al repartidor${repartidor ? ` (${repartidor})` : ""} cuando llegue. No lo compartas con nadie más.`}
      </p>
      {imagen && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imagen} alt="Código QR de entrega" width={224} height={224} className={`mx-auto mt-3 h-56 w-56 rounded-xl bg-white p-2 ${usado ? "opacity-30" : ""}`} />
      )}
      {codigo && !usado && (
        <p className="mt-3 text-xs text-ink-muted">
          ¿No se puede escanear? Dile este código: <span className="ml-1 rounded-md bg-white px-2 py-1 font-mono text-base font-black tracking-widest text-ink">{codigo}</span>
        </p>
      )}
    </section>
  );
}
