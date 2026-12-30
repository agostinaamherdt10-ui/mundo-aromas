// Base de datos de Forja (Supabase). La clave publicable es pública: las tablas están cerradas
// y solo se puede llamar a las funciones de cuentas, cupo y consultas.
const URL_BASE = process.env.SUPABASE_URL || "https://zxrlinmyhasxhzwhgpuw.supabase.co";
const CLAVE = process.env.SUPABASE_KEY || "sb_publishable_CC1CLEymJ0IsmplFTOm7rA_tQ_ln-9-";

export const corto = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
export const json = (datos, status = 200) => Response.json(datos, { status, headers: { "cache-control": "no-store" } });
export async function base(funcion, args) {
  try {
    const r = await fetch(`${URL_BASE}/rest/v1/rpc/${funcion}`, {
      method: "POST", headers: { "content-type": "application/json", apikey: CLAVE },
      body: JSON.stringify(args), signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    return await r.json();
  } catch (e) {
    console.error(funcion, e.message);
    return { error: "No pudimos acceder a las cuentas. Probá de nuevo en un momento.", caida: true };
  }
}
