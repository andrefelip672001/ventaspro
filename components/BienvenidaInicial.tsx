"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Primera visita desde un celular: muestra la pantalla de bienvenida una sola vez.
export function BienvenidaInicial() {
  const router = useRouter();
  useEffect(() => {
    try {
      if (window.innerWidth < 768 && !localStorage.getItem("akomo_bienvenida")) router.replace("/bienvenida/");
    } catch {
      /* sin almacenamiento: no se muestra */
    }
  }, [router]);
  return null;
}
