// Reduce la foto antes de subirla: ahorra almacenamiento y carga más rápido.
export async function comprimirImagen(file: File, max = 1280): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const escala = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * escala);
  canvas.height = Math.round(bmp.height * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo procesar la imagen");
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fallo) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : fallo(new Error("No se pudo procesar la imagen"))),
      "image/jpeg",
      0.82,
    ),
  );
}
