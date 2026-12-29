// Marcos de color vivos para las fotos de producto (cada producto siempre tiene el mismo).
export const MARCOS = [
  "from-cyan-400 to-teal-500",
  "from-rose-500 to-red-600",
  "from-fuchsia-500 to-purple-600",
  "from-amber-400 to-orange-500",
  "from-sky-400 to-indigo-500",
  "from-pink-500 to-rose-500",
  "from-emerald-400 to-green-600",
  "from-violet-500 to-blue-600",
];

export function marcoProducto(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return MARCOS[h % MARCOS.length];
}

// Degradados intensos para los accesos de categoría.
export const ISLAS = [
  "from-fuchsia-500 via-pink-500 to-orange-400",
  "from-sky-400 to-blue-600",
  "from-violet-500 to-purple-700",
  "from-rose-500 to-red-600",
  "from-emerald-400 to-teal-600",
  "from-amber-400 to-orange-600",
  "from-cyan-400 to-indigo-600",
  "from-lime-400 to-green-600",
];
