"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type ItemCarrito = {
  id: string; // id del producto
  titulo: string;
  precio: number; // solo para mostrar; el precio real lo toma la base de datos al crear el pedido
  foto: string | null;
  vendedor_id: string;
  tienda: string;
  cantidad: number;
  stock: number;
};

type Ctx = {
  items: ItemCarrito[];
  cantidadTotal: number;
  total: number;
  agregar: (i: Omit<ItemCarrito, "cantidad">, cantidad?: number) => void;
  cambiar: (id: string, cantidad: number) => void;
  quitar: (id: string) => void;
  vaciar: () => void;
};

const CLAVE = "akomo_carrito";
const Contexto = createContext<Ctx>({
  items: [], cantidadTotal: 0, total: 0, agregar: () => {}, cambiar: () => {}, quitar: () => {}, vaciar: () => {},
});

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    try {
      const g = localStorage.getItem(CLAVE);
      if (g) setItems(JSON.parse(g) as ItemCarrito[]);
    } catch {
      /* sin almacenamiento: el carrito vive solo en memoria */
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items));
    } catch {
      /* ignorar */
    }
  }, [items, listo]);

  const agregar = useCallback((i: Omit<ItemCarrito, "cantidad">, cantidad = 1) => {
    setItems((a) => {
      const ya = a.find((x) => x.id === i.id);
      if (ya) return a.map((x) => (x.id === i.id ? { ...x, ...i, cantidad: Math.min(x.cantidad + cantidad, Math.max(i.stock, 1)) } : x));
      return [...a, { ...i, cantidad: Math.min(cantidad, Math.max(i.stock, 1)) }];
    });
  }, []);
  const cambiar = useCallback((id: string, cantidad: number) => {
    setItems((a) => a.map((x) => (x.id === id ? { ...x, cantidad: Math.max(1, Math.min(cantidad, Math.max(x.stock, 1))) } : x)));
  }, []);
  const quitar = useCallback((id: string) => setItems((a) => a.filter((x) => x.id !== id)), []);
  const vaciar = useCallback(() => setItems([]), []);

  const valor = useMemo<Ctx>(
    () => ({
      items,
      cantidadTotal: items.reduce((n, x) => n + x.cantidad, 0),
      total: items.reduce((n, x) => n + x.cantidad * x.precio, 0),
      agregar, cambiar, quitar, vaciar,
    }),
    [items, agregar, cambiar, quitar, vaciar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useCarrito = () => useContext(Contexto);
