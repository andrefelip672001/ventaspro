"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { PanelLayout } from "@/components/PanelLayout";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { comprimirImagen } from "@/lib/imagen";
import type { CategoriaDB } from "@/lib/tipos";

const MAX_FOTOS = 4;

function Formulario() {
  const { user } = useAuth();
  const router = useRouter();
  const [cats, setCats] = useState<CategoriaDB[]>([]);
  const [f, setF] = useState({
    titulo: "", descripcion: "", precio: "", precio_anterior: "", stock: "1", estado: "nuevo", categoria_id: "",
    marca: "", modelo: "", anio_desde: "", anio_hasta: "", numero_parte: "",
  });
  const [perfil, setPerfil] = useState({ nombre_tienda: "", telefono: "", ciudad: "Santo Domingo" });
  const [fotos, setFotos] = useState<File[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [errorCats, setErrorCats] = useState("");

  useEffect(() => {
    supabase
      .from("categorias")
      .select("id,slug,nombre,padre_id")
      .order("orden")
      .then(({ data, error }) => {
        if (error || !data || data.length === 0) {
          setErrorCats(
            `No se pudieron cargar las categorías${error ? ` (${error.message})` : " (la tabla está vacía)"}. Revisa el script supabase/schema.sql en el SQL Editor de Supabase.`,
          );
        } else setCats(data as CategoriaDB[]);
      });
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("nombre_tienda,ciudad")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPerfil((s) => ({ ...s, nombre_tienda: data.nombre_tienda ?? "", ciudad: data.ciudad ?? s.ciudad }));
      });
    supabase
      .from("perfiles_privados")
      .select("telefono")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.telefono) setPerfil((s) => ({ ...s, telefono: data.telefono }));
      });
  }, [user]);

  const cambiar = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  function elegirFotos(e: React.ChangeEvent<HTMLInputElement>) {
    const nuevas = Array.from(e.target.files ?? []).filter((x) => x.type.startsWith("image/"));
    setFotos((a) => [...a, ...nuevas].slice(0, MAX_FOTOS));
    e.target.value = "";
  }

  async function publicar(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError("");
    if (!perfil.telefono.trim()) {
      setError("Escribe tu teléfono: AKOMO lo usa para coordinar la entrega. No se muestra a los compradores.");
      return;
    }
    setEnviando(true);
    try {
      const { error: ePerfil } = await supabase.from("profiles").upsert({
        id: user.id,
        nombre_tienda: perfil.nombre_tienda.trim() || null,
        ciudad: perfil.ciudad.trim() || null,
      });
      if (ePerfil) throw ePerfil;
      const { error: ePriv } = await supabase.from("perfiles_privados").upsert({
        id: user.id,
        telefono: perfil.telefono.trim(),
        updated_at: new Date().toISOString(),
      });
      if (ePriv) throw ePriv;

      const urls: string[] = [];
      for (const foto of fotos) {
        const blob = await comprimirImagen(foto);
        const ruta = `${user.id}/${crypto.randomUUID()}.jpg`;
        const { error: eSub } = await supabase.storage.from("productos").upload(ruta, blob, { contentType: "image/jpeg" });
        if (eSub) throw eSub;
        urls.push(supabase.storage.from("productos").getPublicUrl(ruta).data.publicUrl);
      }

      const num = (v: string) => (v.trim() ? Number(v) : null);
      if (f.precio_anterior.trim() && Number(f.precio_anterior) <= Number(f.precio)) throw new Error("el precio anterior debe ser mayor que el precio actual.");
      const { error: eProd } = await supabase.from("productos").insert({
        vendedor_id: user.id,
        categoria_id: f.categoria_id ? Number(f.categoria_id) : null,
        titulo: f.titulo.trim(),
        descripcion: f.descripcion.trim() || null,
        precio: Number(f.precio),
        precio_anterior: num(f.precio_anterior),
        stock: Number(f.stock || 1),
        estado: f.estado,
        marca: f.marca.trim() || null,
        modelo: f.modelo.trim() || null,
        anio_desde: num(f.anio_desde),
        anio_hasta: num(f.anio_hasta),
        numero_parte: f.numero_parte.trim() || null,
        fotos: urls,
      });
      if (eProd) throw eProd;
      router.push("/vendedor/");
    } catch (err) {
      const m = err instanceof Error ? err.message : (err as { message?: string })?.message ?? "";
      setError(m ? `No se pudo publicar: ${m}` : "No se pudo publicar. Intenta de nuevo.");
      setEnviando(false);
    }
  }

  // Categorías agrupadas: las principales con subcategorías se muestran como grupo.
  const principales = cats.filter((c) => !c.padre_id);
  const opcionesCategoria = principales.map((c) => {
    const hijas = cats.filter((h) => h.padre_id === c.id);
    if (hijas.length === 0) return <option key={c.id} value={c.id}>{c.nombre}</option>;
    return (
      <optgroup key={c.id} label={c.nombre}>
        <option value={c.id}>Otros de {c.nombre}</option>
        {hijas.map((h) => <option key={h.id} value={h.id}>{h.nombre}</option>)}
      </optgroup>
    );
  });
  const elegida = cats.find((c) => String(c.id) === f.categoria_id);
  const esVehiculo = !!elegida && (elegida.slug === "vehiculos" || cats.find((c) => c.id === elegida.padre_id)?.slug === "vehiculos");

  const campo = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand";
  const etiqueta = "block text-sm font-medium";

  return (
    <>
      <h1 className="text-2xl font-extrabold">Publicar producto</h1>
      <p className="text-sm text-ink-muted">Los compradores verán tu producto junto al de otros vendedores: un buen precio y buenas fotos te ayudan a ganar la venta.</p>

      <form onSubmit={publicar} className="mt-5 max-w-2xl space-y-6">
        <section className="space-y-3 rounded-xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-bold">Producto</h2>
          <label className={etiqueta}>Título
            <input className={campo} value={f.titulo} onChange={cambiar("titulo")} required minLength={3} maxLength={120} placeholder="Ej: Pastillas de freno delanteras Bosch" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={etiqueta}>Categoría
              <select className={campo} value={f.categoria_id} onChange={cambiar("categoria_id")} required>
                <option value="">Elige una…</option>
                {opcionesCategoria}
              </select>
            </label>
            <label className={etiqueta}>Estado
              <select className={campo} value={f.estado} onChange={cambiar("estado")}>
                <option value="nuevo">Nuevo</option>
                <option value="usado">Usado</option>
                <option value="reconstruido">Reconstruido</option>
              </select>
            </label>
            <label className={etiqueta}>Precio (USD)
              <input className={campo} type="number" min="0" step="0.01" value={f.precio} onChange={cambiar("precio")} required />
            </label>
            <label className={etiqueta}>Precio antes (opcional)
              <input className={campo} type="number" min="0" step="0.01" value={f.precio_anterior} onChange={cambiar("precio_anterior")} placeholder="Si está en oferta" />
              <span className="mt-1 block text-xs font-normal text-ink-muted">Si lo llenas, se muestra tachado con el % de descuento y más gente lo ve.</span>
            </label>
            <label className={etiqueta}>Cantidad disponible
              <input className={campo} type="number" min="0" step="1" value={f.stock} onChange={cambiar("stock")} required />
            </label>
          </div>
          {errorCats && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorCats}</p>}
          <label className={etiqueta}>Descripción
            <textarea className={campo} rows={4} value={f.descripcion} onChange={cambiar("descripcion")} placeholder="Detalles, garantía, forma de entrega…" />
          </label>
        </section>

        <section className="space-y-3 rounded-xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-bold">Fotos (hasta {MAX_FOTOS})</h2>
          <ul className="flex flex-wrap gap-3">
            {fotos.map((foto, i) => (
              <li key={`${foto.name}-${i}`} className="relative h-20 w-20 overflow-hidden rounded-lg border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={URL.createObjectURL(foto)} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                <button type="button" onClick={() => setFotos((a) => a.filter((_, j) => j !== i))} aria-label={`Quitar foto ${i + 1}`} className="absolute right-0.5 top-0.5 rounded-full bg-ink/70 p-0.5 text-white">
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
            {fotos.length < MAX_FOTOS && (
              <li>
                <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-xs text-ink-muted hover:border-brand hover:text-brand">
                  <ImagePlus className="h-5 w-5" /> Añadir
                  <input type="file" accept="image/*" multiple className="sr-only" onChange={elegirFotos} />
                </label>
              </li>
            )}
          </ul>
        </section>

        {esVehiculo && <section className="space-y-3 rounded-xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-bold">Compatibilidad del repuesto</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={etiqueta}>Marca del vehículo
              <input className={campo} value={f.marca} onChange={cambiar("marca")} placeholder="Toyota" />
            </label>
            <label className={etiqueta}>Modelo
              <input className={campo} value={f.modelo} onChange={cambiar("modelo")} placeholder="Corolla" />
            </label>
            <label className={etiqueta}>Año desde
              <input className={campo} type="number" min="1950" max="2100" value={f.anio_desde} onChange={cambiar("anio_desde")} />
            </label>
            <label className={etiqueta}>Año hasta
              <input className={campo} type="number" min="1950" max="2100" value={f.anio_hasta} onChange={cambiar("anio_hasta")} />
            </label>
          </div>
          <label className={etiqueta}>Número de parte
            <input className={campo} value={f.numero_parte} onChange={cambiar("numero_parte")} />
          </label>
        </section>}

        <section className="space-y-3 rounded-xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-bold">Tu tienda</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={etiqueta}>Nombre de tu tienda
              <input className={campo} value={perfil.nombre_tienda} onChange={(e) => setPerfil((s) => ({ ...s, nombre_tienda: e.target.value }))} placeholder="Opcional" />
            </label>
            <label className={etiqueta}>Ciudad
              <input className={campo} value={perfil.ciudad} onChange={(e) => setPerfil((s) => ({ ...s, ciudad: e.target.value }))} placeholder="Santo Domingo" />
            </label>
          </div>
          <label className={etiqueta}>Teléfono de contacto
            <input className={campo} type="tel" value={perfil.telefono} onChange={(e) => setPerfil((s) => ({ ...s, telefono: e.target.value }))} required placeholder="0991234567" />
          </label>
          <p className="text-xs text-ink-muted">Es privado: solo lo usa AKOMO para coordinar la entrega. Los compradores no lo ven.</p>
        </section>

        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={enviando} className="btn-primary w-full py-3 text-base disabled:opacity-60">
          {enviando ? "Publicando…" : "Publicar producto"}
        </button>
      </form>
    </>
  );
}

export default function NuevoProducto() {
  return (
    <PanelLayout activo="nuevo">
      <Formulario />
    </PanelLayout>
  );
}
