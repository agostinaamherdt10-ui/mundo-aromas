// Cobro con Mercado Pago y activación automática del plan.
// Necesita MP_ACCESS_TOKEN en Vercel. El plan se activa solo si Mercado Pago confirma el pago.
import { base, corto, json } from "./_base.js";

const PRECIOS = { creador: 14899, pro: 31399 }; // en pesos argentinos
const WEB = process.env.FORJA_WEB || "https://forja-crear-2026.vercel.app";

const mp = async (ruta, cuerpo) => {
  const r = await fetch(`https://api.mercadopago.com${ruta}`, {
    method: cuerpo ? "POST" : "GET",
    headers: { authorization: `Bearer ${(process.env.MP_ACCESS_TOKEN || "").trim()}`, "content-type": "application/json" },
    body: cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Mercado Pago ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
};

// Nunca se confía en lo que llega de afuera: el pago se vuelve a consultar en Mercado Pago
async function confirmar(id) {
  if (!/^\d{1,30}$/.test(id)) return json({ error: "Pedido no válido." }, 400);
  const pago = await mp(`/v1/payments/${id}`);
  const [marca, plan, ...correo] = String(pago.external_reference || "").split("|");
  if (pago.status !== "approved" || marca !== "forja" || !(plan in PRECIOS)) return json({ activado: false });
  if (pago.currency_id !== "ARS" || !(pago.transaction_amount >= PRECIOS[plan])) return json({ activado: false });
  const r = await base("activar_pago", { p_llave: (process.env.FORJA_LLAVE || "").trim(), p_pago: String(pago.id), p_correo: correo.join("|"), p_plan: plan });
  // Si la base falla se responde con error para que Mercado Pago vuelva a avisar
  return r.error ? json(r, r.caida ? 503 : 400) : json({ activado: true, plan });
}

export function GET() {
  return json({ activo: Boolean(process.env.MP_ACCESS_TOKEN) });
}

export async function POST(request) {
  if (!process.env.MP_ACCESS_TOKEN) return json({ error: "El pago automático todavía no está activado." }, 503);
  const url = new URL(request.url);
  const p = await request.json().catch(() => ({}));
  try {
    if (p?.accion === "pagar") {
      if (!(p.plan in PRECIOS)) return json({ error: "Pedido no válido." }, 400);
      const cuenta = await base("cupo", { p_token: corto(p.token, 100) });
      if (cuenta.error) return json(cuenta, cuenta.sinSesion ? 401 : 503);
      const pref = await mp("/checkout/preferences", {
        items: [{ title: `Forja ${p.plan === "pro" ? "Pro" : "Creador"} (1 mes)`, quantity: 1, currency_id: "ARS", unit_price: PRECIOS[p.plan] }],
        external_reference: `forja|${p.plan}|${cuenta.correo}`,
        notification_url: `${WEB}/api/pago`,
        back_urls: { success: `${WEB}/`, pending: `${WEB}/`, failure: `${WEB}/` },
        auto_return: "approved",
      });
      return json({ ir: pref.init_point });
    }
    if (p?.accion === "verificar") return await confirmar(corto(p.id, 30));
    // Aviso de Mercado Pago
    const tema = url.searchParams.get("type") || url.searchParams.get("topic") || p?.type;
    const id = url.searchParams.get("data.id") || url.searchParams.get("id") || p?.data?.id;
    return tema === "payment" && id ? await confirmar(String(id)) : json({ ok: true });
  } catch (e) {
    console.error("pago", e.message);
    return json({ error: "No pudimos hablar con Mercado Pago. Probá de nuevo en un momento." }, 502);
  }
}
