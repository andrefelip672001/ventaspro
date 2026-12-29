"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/components/AuthProvider";
import { supabase, supabaseListo } from "@/lib/supabase";

function traducir(mensaje: string) {
  const m = mensaje.toLowerCase();
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("not confirmed")) return "Primero confirma tu correo con el enlace que te enviamos.";
  if (m.includes("already registered")) return "Ese correo ya está registrado. Prueba iniciando sesión.";
  if (m.includes("at least")) return "La contraseña debe tener al menos 6 caracteres.";
  if (m.includes("valid email") || m.includes("invalid email")) return "Escribe un correo válido.";
  if (m.includes("rate limit")) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  return mensaje;
}

// Después de ingresar, vuelve a donde estaba la persona (ej. el carrito); si no, a su cuenta.
function destino() {
  try {
    const v = localStorage.getItem("akomo_volver");
    if (v) {
      localStorage.removeItem("akomo_volver");
      return v;
    }
  } catch {
    /* ignorar */
  }
  return "/cuenta/";
}

export default function Ingresar() {
  const router = useRouter();
  const { user, cargando } = useAuth();
  const [modo, setModo] = useState<"entrar" | "registro">("entrar");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("modo") === "crear") setModo("registro");
  }, []);

  useEffect(() => {
    if (!cargando && user) router.replace(destino());
  }, [cargando, user, router]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setAviso("");
    if (!supabaseListo) {
      setError("Falta la conexión con Supabase (archivo .env).");
      return;
    }
    setEnviando(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
        if (error) throw error;
        // La redirección la hace el efecto de arriba cuando la sesión queda lista.
      } else {
        const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
        const { data, error } = await supabase.auth.signUp({
          email: correo,
          password: clave,
          options: {
            data: { nombre },
            emailRedirectTo: `${window.location.origin}${base}/cuenta/`,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setAviso("Cuenta creada. Te enviamos un correo: ábrelo y pulsa el enlace para confirmarla.");
        }
      }
    } catch (err) {
      setError(traducir(err instanceof Error ? err.message : "No se pudo completar la acción."));
    } finally {
      setEnviando(false);
    }
  }

  const campo = "w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand";

  return (
    <>
      <Header activo="" />
      <main className="container-page flex justify-center py-10">
        <div className="w-full max-w-md rounded-xl border border-line bg-white p-6 shadow-card">
          <h1 className="text-2xl font-extrabold">{modo === "entrar" ? "Ingresar" : "Crear cuenta"}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {modo === "entrar"
              ? "Entra para publicar y administrar tus productos."
              : "Con una sola cuenta puedes comprar y vender."}
          </p>

          <div role="tablist" className="mt-5 grid grid-cols-2 rounded-lg bg-surface p-1 text-sm font-semibold">
            {(["entrar", "registro"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={modo === m}
                onClick={() => {
                  setModo(m);
                  setError("");
                  setAviso("");
                }}
                className={`rounded-md py-2 ${modo === m ? "bg-white shadow-card" : "text-ink-muted"}`}
              >
                {m === "entrar" ? "Ya tengo cuenta" : "Soy nuevo"}
              </button>
            ))}
          </div>

          <form onSubmit={enviar} className="mt-5 space-y-3">
            {modo === "registro" && (
              <label className="block text-sm font-medium">
                Tu nombre
                <input className={`${campo} mt-1`} value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="name" />
              </label>
            )}
            <label className="block text-sm font-medium">
              Correo
              <input type="email" className={`${campo} mt-1`} value={correo} onChange={(e) => setCorreo(e.target.value)} required autoComplete="email" />
            </label>
            <label className="block text-sm font-medium">
              Contraseña
              <input
                type="password"
                className={`${campo} mt-1`}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                required
                minLength={6}
                autoComplete={modo === "entrar" ? "current-password" : "new-password"}
              />
            </label>

            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {aviso && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{aviso}</p>}

            <button type="submit" disabled={enviando} className="btn-primary w-full py-3 disabled:opacity-60">
              {enviando ? "Un momento…" : modo === "entrar" ? "Ingresar" : "Crear mi cuenta"}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
