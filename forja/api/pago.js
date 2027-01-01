// Suscripciones mensuales con Mercado Pago: se cobran solas y activan el plan.
// Necesita MP_ACCESS_TOKEN en Vercel y los avisos (webhooks) apuntando a /api/pago.
import { base, corto, json } from "./_base.js";

const PRECIOS = { creador: 14899, pro: 31399 }; // en pesos argentinos
const WEB = process.env.FORJA_WEB || "https://forja-crear-2026.vercel.app";
const llave = () => (process.env.FORJA_LLAVE || "").trim();

const mp = async (ruta, cuerpo, metodo = cuerpo ? "POST" : "GET") => {
  const r = await fetch(`https://api.mercadopago.com${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${(process.env.MP_ACCESS_TOKEN || "").trim()}`, "content-type": "application/json" },
    body: cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Object.assign(new Error(`Mercado Pago ${r.status}: ${(await r.text()).slice(0, 200)}`), { status: r.status });
  return r.json();
};
const ID = /^[A-Za-z0-9]{1,64}$/;
// Mercado Pago rechaza símbolos en la referencia: el correo viaja codificado
const marcar = (plan, correo) => `forja_${plan}_${Buffer.from(correo).toString("base64url")}`;
const leer = ref => {
  const m = /^forja_(creador|pro)_([A-Za-z0-9_-]+)$/.exec(String(ref || ""));
  return m ? { plan: m[1], correo: Buffer.from(m[2], "base64url").toString() } : {};
};

// Da de baja todas las suscripciones de una cuenta, salvo la indicada
async function darDeBaja(correo, salvo) {
  const r = await base("ver_suscripciones", { p_llave: llave(), p_correo: correo });
  if (r.error) throw new Error(r.error);
  let bajas = 0;
  for (const id of r.ids) {
    if (id === salvo) continue;
    const s = await mp(`/preapproval/${id}`).catch(() => null);
    if (!s || s.status === "cancelled") continue;
    await mp(`/preapproval/${id}`, { status: "cancelled" }, "PUT");
    bajas++;
  }
  return bajas;
}

// "pago" viene siempre de Mercado Pago, nunca de lo que mandó el navegador
async function activar(pago, referencia, suscripcion) {
  const { plan, correo } = leer(referencia);
  if (pago.status !== "approved" || !plan) return json({ activado: false });
  if (pago.currency_id !== "ARS" || !(pago.transaction_amount >= PRECIOS[plan])) return json({ activado: false });
  const r = await base("activar_pago", { p_llave: llave(), p_pago: String(pago.id), p_correo: correo, p_plan: plan });
  // Si la base falla se responde con error para que Mercado Pago vuelva a avisar
  if (r.error) return json(r, r.caida ? 503 : 400);
  // Si cambió de plan, la suscripción anterior no tiene que seguir cobrando
  if (suscripcion && !r.repetido) await darDeBaja(correo, suscripcion).catch(e => console.error("baja", e.message));
  return json({ activado: true, plan });
}

// Aviso de un cobro mensual
async function cobroMensual(id) {
  const c = await mp(`/authorized_payments/${id}`);
  if (!c.payment?.id) return json({ activado: false });
  const s = await mp(`/preapproval/${c.preapproval_id}`);
  return activar({ id: c.payment.id, status: c.payment.status, currency_id: c.currency_id, transaction_amount: Number(c.transaction_amount) }, s.external_reference, s.id);
}

// Al volver de suscribirse: se buscan los cobros de esa suscripción
async function verificar(id) {
  const s = await mp(`/preapproval/${id}`);
  const { results = [] } = await mp(`/authorized_payments/search?preapproval_id=${id}`);
  const c = results.find(x => x.payment?.status === "approved");
  if (!c) return json({ activado: false });
  return activar({ id: c.payment.id, status: "approved", currency_id: c.currency_id, transaction_amount: Number(c.transaction_amount) }, s.external_reference, s.id);
}

export function GET() {
  return json({ activo: Boolean(process.env.MP_ACCESS_TOKEN) });
}

export async function POST(request) {
  if (!process.env.MP_ACCESS_TOKEN) return json({ error: "El pago automático todavía no está activado." }, 503);
  const url = new URL(request.url);
  const p = await request.json().catch(() => ({}));
  try {
    if (p?.accion === "pagar" || p?.accion === "baja") {
      const cuenta = await base("cupo", { p_token: corto(p.token, 100) });
      if (cuenta.error) return json(cuenta, cuenta.sinSesion ? 401 : 503);
      if (p.accion === "baja") return json({ bajas: await darDeBaja(cuenta.correo) });
      const pagador = corto(p.correoMp, 200);
      if (!(p.plan in PRECIOS) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(pagador)) return json({ error: "Escribí el correo de tu cuenta de Mercado Pago." }, 400);
      const s = await mp("/preapproval", {
        reason: `Forja ${p.plan === "pro" ? "Pro" : "Creador"} mensual`,
        external_reference: marcar(p.plan, cuenta.correo),
        payer_email: pagador,
        auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: PRECIOS[p.plan], currency_id: "ARS" },
        back_url: `${WEB}/`,
        status: "pending",
      });
      // Si no se puede anotar, no se sigue: después no se podría dar de baja
      const g = await base("guardar_suscripcion", { p_llave: llave(), p_id: s.id, p_correo: cuenta.correo });
      if (g.error) return json(g, 503);
      return json({ ir: s.init_point });
    }
    if (p?.accion === "verificar") return ID.test(p.id || "") ? await verificar(p.id) : json({ error: "Pedido no válido." }, 400);
    // Avisos de Mercado Pago
    const tema = url.searchParams.get("type") || url.searchParams.get("topic") || p?.type;
    const id = String(url.searchParams.get("data.id") || url.searchParams.get("id") || p?.data?.id || "");
    if (!ID.test(id)) return json({ ok: true });
    if (tema === "subscription_authorized_payment") return await cobroMensual(id);
    if (tema === "payment") {
      const pago = await mp(`/v1/payments/${id}`);
      return await activar(pago, pago.external_reference);
    }
    return json({ ok: true });
  } catch (e) {
    console.error("pago", e.message);
    return json({ error: "No pudimos hablar con Mercado Pago. Revisá el correo e intentá de nuevo en un momento." }, 502);
  }
}
