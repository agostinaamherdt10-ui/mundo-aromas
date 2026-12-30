// Genera un producto completo con Gemini, por partes: primero el índice y después cada módulo.
// Variables en Vercel:
//   GEMINI_API_KEY (o GOOGLE_API_KEY)  clave de Google AI Studio
//   FORJA_CODIGO    opcional: si está, solo genera quien lo sepa
//   GEMINI_MODEL    opcional: modelo que se prueba primero
import { timingSafeEqual, createHash } from "node:crypto";

const clave = () => (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
const huella = s => createHash("sha256").update(String(s)).digest();
const json = (datos, status = 200) => Response.json(datos, { status, headers: { "cache-control": "no-store" } });
const corto = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

// Si un modelo no existe, está saturado o sin cupo, se prueba el siguiente
const modelos = () => [...new Set([process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"].filter(Boolean))];

const texto = { type: "string" };
const lista = items => ({ type: "array", items });
const objeto = props => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });
const INDICE = objeto({ titulo: texto, publico: texto, logro: texto, extra: texto,
  modulos: lista(objeto({ nombre: texto, lecciones: lista(objeto({ titulo: texto, objetivo: texto })) })) });
const MODULO = objeto({ lecciones: lista(objeto({ titulo: texto, contenido: texto, ejercicio: texto, minutos: { type: "integer" } })) });

// [cómo se arma el índice, qué lleva cada parte]
const TIPOS = {
  curso: ["un curso: módulos con lecciones, de cero a un nivel avanzado",
    "Cada lección: entre 700 y 1000 palabras, con explicación a fondo, pasos numerados, un ejemplo desarrollado, errores comunes y cómo corregirlos, y un resumen."],
  guia: ["un ebook: partes con capítulos",
    "Cada capítulo: entre 900 y 1200 palabras, con explicación a fondo, un caso de ejemplo, pasos numerados, errores comunes y una lista de control."],
  plantillas: ["un pack: grupos de plantillas listas para usar",
    "Cada plantilla: para qué sirve y cuándo usarla, instrucciones campo por campo, la plantilla entera para copiar (con campos ______ y casillas [ ]), y la misma plantilla completada con un ejemplo."],
  mentoria: ["un programa de mentoría: etapas con sesiones",
    "Cada sesión: objetivo, preparación, agenda minuto a minuto, preguntas para hacer, respuestas difíciles y cómo manejarlas, tareas y cómo medir el avance."],
  otro: ["un producto digital: bloques con partes",
    "Cada parte: entre 700 y 1000 palabras, con explicación, pasos, ejemplo desarrollado, errores comunes y material listo para usar."],
};

const SISTEMA = `Creás productos digitales en español rioplatense (voseo), muy completos y profesionales, para vender.
Nada de respuestas simples ni genéricas: detalle, ejemplos con nombres y cantidades ilustrativas (aclarando que son ejemplos), y pasos que se puedan seguir hoy.
Texto plano con párrafos separados por una línea en blanco. Sin markdown ni emojis; para listas usá guiones o números.
No inventes estudios, testimonios ni experiencia del autor. No prometas ganancias ni resultados garantizados. Si el tema es de salud, legal o financiero, aclará cuándo consultar a un profesional.`;

async function preguntar(pedido, esquema) {
  let ultimo = { status: 502, detalle: "" };
  for (const modelo of modelos()) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": clave() },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SISTEMA }] },
        contents: [{ role: "user", parts: [{ text: pedido }] }],
        generationConfig: { maxOutputTokens: 60000, responseMimeType: "application/json", responseJsonSchema: esquema },
      }),
    });
    const cuerpo = await r.json().catch(() => ({}));
    if (!r.ok) {
      ultimo = { status: r.status, detalle: `${modelo}: ${corto(cuerpo.error?.message, 220)}` };
      console.error(ultimo);
      if ([404, 429, 500, 503].includes(r.status)) continue;
      break;
    }
    const c = cuerpo.candidates?.[0];
    try {
      if (c?.finishReason !== "STOP") throw new Error(c?.finishReason || cuerpo.promptFeedback?.blockReason || "sin respuesta");
      return { datos: JSON.parse(c.content.parts.filter(p => p.text && !p.thought).map(p => p.text).join("")) };
    } catch (e) {
      ultimo = { status: 502, detalle: `${modelo}: respuesta incompleta (${corto(e.message, 80)})` };
      console.error(ultimo);
    }
  }
  const error = ultimo.status === 429 ? "Se llegó al límite gratis de Gemini. Esperá un rato y tocá continuar."
    : [400, 401, 403].includes(ultimo.status) ? "Google rechazó la clave o el pedido." : "Gemini no pudo responder esta vez.";
  return { falla: json({ error, detalle: ultimo.detalle }, ultimo.status) };
}

export function GET() {
  return json({ activa: Boolean(clave()), codigo: Boolean(process.env.FORJA_CODIGO) });
}

export async function POST(request) {
  if (!clave()) return json({ error: "La generación automática todavía no está activada." }, 503);
  let p;
  try { p = await request.json(); } catch { return json({ error: "Pedido no válido." }, 400); }
  if (process.env.FORJA_CODIGO && !timingSafeEqual(huella(p?.codigo), huella(process.env.FORJA_CODIGO))) return json({ error: "El código de acceso no es correcto." }, 401);
  const tema = corto(p?.tema, 300);
  if (tema.length < 3) return json({ error: "Escribí tu idea." }, 400);
  const [forma, detalle] = TIPOS[p.tipo] || TIPOS.curso;
  const base = [`Idea: ${tema}`, corto(p.publico, 200) && `Para quién: ${corto(p.publico, 200)}`, corto(p.logro, 200) && `Qué debe lograr: ${corto(p.logro, 200)}`].filter(Boolean).join("\n");

  if (p.paso === "modulo") {
    const partes = (Array.isArray(p.lecciones) ? p.lecciones : []).slice(0, 6).map(l => ({ titulo: corto(l?.titulo, 150), objetivo: corto(l?.objetivo, 300) }));
    if (!partes.length) return json({ error: "Pedido no válido." }, 400);
    const r = await preguntar(`${base}\nProducto: ${corto(p.titulo, 100)}\n\nÍndice completo, para no repetir temas:\n${corto(p.indice, 4000)}\n
Escribí completo "${corto(p.nombre, 150)}". Devolvé estas partes, en este orden:\n${partes.map((l, i) => `${i + 1}. ${l.titulo} (objetivo: ${l.objetivo})`).join("\n")}\n
${detalle}\n"ejercicio" es una actividad concreta con consigna, pasos y cómo saber si salió bien. "minutos" es el tiempo estimado.`, MODULO);
    return r.falla || json(r.datos);
  }
  // El índice grande se arma por tandas de hasta 10 módulos
  const entre = (v, max) => Math.min(max, Math.max(1, Math.trunc(Number(v)) || 1));
  const cantidad = entre(p.cantidad, 10), por = entre(p.por, 20);
  const previos = corto(p.previos, 8000);
  const r = await preguntar(`${base}\n\nEs ${forma}.
Escribí exactamente ${cantidad} módulos nuevos, con ${por} partes cada uno.
${previos ? `Ya existen estos módulos; continuá el recorrido sin repetirlos y con mayor profundidad:\n${previos}` : "Es el comienzo del recorrido."}
${p.cierre ? 'Después de esos, agregá un módulo llamado "Material extra" con: lista de control general, preguntas frecuentes, glosario y plan de acción de 30 días.' : ""}
"titulo" tiene como máximo 60 caracteres. "extra" describe en una frase el material incluido.`, INDICE);
  return r.falla || json(r.datos);
}
