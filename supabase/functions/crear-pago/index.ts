// Supabase Edge Function: crea el cobro en DeUna para un pedido y devuelve el enlace de pago.
//
// ⚠️ ESQUELETO: los puntos marcados con "AJUSTAR (DeUna)" dependen de la documentación oficial de
// DeUna Negocios (URL, autenticación, nombres de campos). Se completan cuando DeUna la entregue.
//
// Secretos necesarios (Supabase -> Edge Functions -> Secrets):
//   DEUNA_API_URL, DEUNA_API_KEY, SITE_URL (ej. https://tudominio.com), WEBHOOK_URL (url pública de webhook-deuna)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const { pedido_id } = await req.json();
    const auth = req.headers.get("Authorization") ?? "";

    // 1) ¿Quién es? Se valida con la sesión del navegador.
    const usuario = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const { data: u } = await usuario.auth.getUser();
    if (!u.user) return json({ error: "SIN_SESION" }, 401);

    // 2) El pedido debe ser suyo y seguir pendiente. El monto sale de la base de datos, no del navegador.
    const { data: ped } = await usuario.from("pedidos").select("id,numero,total,estado,comprador_id").eq("id", pedido_id).maybeSingle();
    if (!ped || ped.comprador_id !== u.user.id) return json({ error: "NO_ENCONTRADO" }, 404);
    if (ped.estado !== "pendiente") return json({ error: "PEDIDO_NO_PENDIENTE" }, 409);

    // 3) Crear el cobro en DeUna.  AJUSTAR (DeUna): ruta, autenticación y campos según su documentación.
    const r = await fetch(`${Deno.env.get("DEUNA_API_URL")}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("DEUNA_API_KEY")}` },
      body: JSON.stringify({
        amount: Number(ped.total).toFixed(2),
        currency: "USD",
        reference: ped.id, // así el webhook sabe a qué pedido pertenece
        description: `Pedido AKOMO #${ped.numero}`,
        callback_url: Deno.env.get("WEBHOOK_URL"),
        return_url: `${Deno.env.get("SITE_URL")}/pedido/?id=${ped.id}&pago=ok`,
        cancel_url: `${Deno.env.get("SITE_URL")}/pedido/?id=${ped.id}&pago=cancelado`,
      }),
    });
    if (!r.ok) return json({ error: "DEUNA_ERROR", detalle: await r.text() }, 502);
    const d = await r.json();

    // AJUSTAR (DeUna): nombre del campo que trae el enlace de pago.
    const url = d.payment_url ?? d.checkout_url ?? d.url;
    if (!url) return json({ error: "DEUNA_SIN_URL" }, 502);
    return json({ url });
  } catch (e) {
    return json({ error: "ERROR", detalle: String(e) }, 500);
  }
});
