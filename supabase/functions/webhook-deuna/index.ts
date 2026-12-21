// Supabase Edge Function: DeUna avisa aquí cuando un pago se aprueba.
//
// ⚠️ ESQUELETO: la firma, los nombres de campos y los estados dependen de la documentación de DeUna.
// Desplegar SIN verificación de JWT (DeUna no manda sesión):  supabase functions deploy webhook-deuna --no-verify-jwt
//
// Secretos: DEUNA_WEBHOOK_SECRET (y los que Supabase ya trae: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function firmaValida(cuerpo: string, firma: string | null, secreto: string) {
  if (!firma) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(cuerpo));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === firma.toLowerCase();
}

Deno.serve(async (req) => {
  const cuerpo = await req.text();

  // AJUSTAR (DeUna): nombre del encabezado de la firma y algoritmo.
  const ok = await firmaValida(cuerpo, req.headers.get("x-deuna-signature"), Deno.env.get("DEUNA_WEBHOOK_SECRET") ?? "");
  if (!ok) return new Response("firma inválida", { status: 401 });

  const e = JSON.parse(cuerpo);

  // AJUSTAR (DeUna): nombres reales de estado, referencia, monto e id de transacción.
  const aprobado = ["approved", "paid", "APPROVED", "PAID"].includes(e.status);
  if (!aprobado) return new Response("ignorado", { status: 200 });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await admin.rpc("registrar_pago_aprobado", {
    p_pedido: e.reference,
    p_proveedor: "deuna",
    p_ref: String(e.transaction_id ?? e.id),
    p_monto: Number(e.amount),
  });

  // Si falla, devolvemos error para que DeUna reintente el aviso.
  if (error) return new Response(error.message, { status: 500 });
  return new Response("ok", { status: 200 });
});
