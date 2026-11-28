"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type Estado = { user: User | null; cargando: boolean; salir: () => Promise<void> };

const Contexto = createContext<Estado>({ user: null, cargando: true, salir: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUser(sesion?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const salir = async () => {
    await supabase.auth.signOut();
  };

  return <Contexto.Provider value={{ user, cargando, salir }}>{children}</Contexto.Provider>;
}

export const useAuth = () => useContext(Contexto);
