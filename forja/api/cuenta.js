// Registro, ingreso, recuperación, estado de la cuenta y consultas
import { base, corto, json } from "./_base.js";

export async function POST(request) {
  let p;
  try { p = await request.json(); } catch { return json({ error: "Pedido no válido." }, 400); }
  const correo = corto(p?.correo, 200), clave = typeof p?.clave === "string" ? p.clave.slice(0, 100) : "", token = corto(p?.token, 100);
  // La llave demuestra que el pedido sale de este servidor; la conexión sirve para limitar abusos
  const origen = { p_llave: (process.env.FORJA_LLAVE || "").trim(), p_ip: corto(request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0], 64) };
  const pedido = {
    registrar: ["registrar", { p_correo: correo, p_clave: clave, ...origen }],
    entrar: ["entrar", { p_correo: correo, p_clave: clave, ...origen }],
    recuperar: ["recuperar", { p_correo: correo, p_codigo: corto(p?.codigo, 60), p_clave: clave, ...origen }],
    salir: ["salir", { p_token: token }],
    estado: ["cupo", { p_token: token }],
    consulta: ["consultar", { p_correo: correo, p_mensaje: corto(p?.mensaje, 2000), ...origen }],
  }[p?.accion];
  if (!pedido) return json({ error: "Pedido no válido." }, 400);
  const r = await base(...pedido);
  return json(r, r.error ? (r.sinSesion ? 401 : r.caida ? 503 : 400) : 200);
}
