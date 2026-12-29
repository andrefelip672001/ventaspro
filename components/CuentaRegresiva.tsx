"use client";

import { useEffect, useState } from "react";

// Cuenta regresiva hasta la medianoche (hora local del visitante): crea la sensación de "oferta del día".
function restante() {
  const ahora = new Date();
  const fin = new Date(ahora);
  fin.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((fin.getTime() - ahora.getTime()) / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
}

export function CuentaRegresiva() {
  const [t, setT] = useState<number[] | null>(null);
  useEffect(() => {
    setT(restante());
    const id = setInterval(() => setT(restante()), 1000);
    return () => clearInterval(id);
  }, []);
  const [h, m, s] = t ?? [0, 0, 0];
  const dos = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="inline-flex items-center gap-1 font-mono text-sm font-black" aria-label="Tiempo que queda de las ofertas de hoy" suppressHydrationWarning>
      {[h, m, s].map((n, i) => (
        <span key={i} className="flex items-center gap-1">
          <span className="rounded-md bg-brand px-1.5 py-0.5 text-white">{t ? dos(n) : "--"}</span>
          {i < 2 && <span className="text-brand">:</span>}
        </span>
      ))}
    </span>
  );
}
