"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { X } from "lucide-react";

// Abre la cámara trasera y avisa cuando lee un QR. Necesita HTTPS (o localhost).
export function EscanerQR({ onLeido, onCerrar }: { onLeido: (texto: string) => void; onCerrar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const leido = useRef(onLeido);
  leido.current = onLeido;

  useEffect(() => {
    let flujo: MediaStream | null = null;
    let activo = true;
    let ultimo = 0;
    const lienzo = document.createElement("canvas");
    const ctx = lienzo.getContext("2d", { willReadFrequently: true });

    const mirar = (t: number) => {
      if (!activo) return;
      const v = video.current;
      if (v && ctx && v.readyState === v.HAVE_ENOUGH_DATA && t - ultimo > 120) {
        ultimo = t;
        lienzo.width = v.videoWidth;
        lienzo.height = v.videoHeight;
        ctx.drawImage(v, 0, 0, lienzo.width, lienzo.height);
        const img = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
        const r = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
        if (r?.data) {
          activo = false;
          leido.current(r.data);
          return;
        }
      }
      requestAnimationFrame(mirar);
    };

    (async () => {
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (!activo) return flujo.getTracks().forEach((x) => x.stop());
        if (video.current) {
          video.current.srcObject = flujo;
          await video.current.play();
        }
        requestAnimationFrame(mirar);
      } catch {
        setError("No pudimos abrir la cámara. Permite el acceso a la cámara en tu navegador o usa el código de 6 dígitos.");
      }
    })();

    return () => {
      activo = false;
      flujo?.getTracks().forEach((x) => x.stop());
    };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label="Escanear QR" className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between p-4 text-white">
        <p className="font-bold">Escanea el QR del cliente</p>
        <button onClick={onCerrar} aria-label="Cerrar" className="rounded-full bg-white/15 p-2"><X className="h-5 w-5" /></button>
      </div>
      <div className="relative flex-1">
        <video ref={video} playsInline muted className="h-full w-full object-cover" />
        <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-4 border-sol" />
      </div>
      <p className="p-4 text-center text-sm text-white/90">{error || "Apunta la cámara al QR que muestra el cliente en su celular."}</p>
    </div>
  );
}
