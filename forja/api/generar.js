// Genera un producto completo con Gemini, por partes: primero el índice y después cada módulo.
// Variables en Vercel:
//   GEMINI_API_KEY (o GOOGLE_API_KEY)  clave de Google AI Studio
//   FORJA_CODIGO_CREADOR y FORJA_CODIGO_PRO   códigos que dás a quien te paga cada plan
//   GEMINI_MODEL    opcional: modelo que se prueba primero
import { timingSafeEqual, createHash } from "node:crypto";

const clave = () => (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
const huella = s => createHash("sha256").update(String(s)).digest();
const json = (datos, status = 200) => Response.json(datos, { status, headers: { "cache-control": "no-store" } });
// Sin código es Gratis. Devuelve null si el código no existe
const planDe = codigo => {
  const c = corto(codigo, 100);
  if (!c) return "gratis";
  return [["pro", process.env.FORJA_CODIGO_PRO], ["creador", process.env.FORJA_CODIGO_CREADOR]]
    .find(([, real]) => real && timingSafeEqual(huella(c), huella(real.trim())))?.[0] || null;
};
const MAX_MODULOS = { gratis: 5, creador: 30, pro: 100 };
const corto = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

// Si un modelo no existe, está saturado o sin cupo, se prueba el siguiente
const MODELOS = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.1-flash-lite"];
// El que respondió la última vez va primero (solo se aceptan nombres de la lista)
const modelos = preferido => [...new Set([MODELOS.includes(preferido) && preferido, process.env.GEMINI_MODEL, ...MODELOS].filter(Boolean))];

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

// Vercel corta a los 300 s: cada intento tiene su propio límite para alcanzar a probar otro modelo
async function preguntar(pedido, esquema, preferido) {
  let ultimo = { status: 504, detalle: "Sin respuesta a tiempo." };
  const fin = Date.now() + 270000;
  for (const modelo of modelos(preferido)) {
    let conNivel = true;
    for (;;) {
      const queda = fin - Date.now();
      if (queda < 15000) break;
      let r, cuerpo;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": clave() },
          signal: AbortSignal.timeout(Math.min(queda, 100000)),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SISTEMA }] },
            contents: [{ role: "user", parts: [{ text: pedido }] }],
            generationConfig: { maxOutputTokens: 30000, ...(conNivel && { thinkingConfig: { thinkingLevel: "LOW" } }),
              ...(esquema && { responseMimeType: "application/json", responseJsonSchema: esquema }) },
          }),
        });
        cuerpo = await r.json();
      } catch (e) {
        ultimo = { status: 504, detalle: `${modelo}: tardó demasiado o se cortó.` };
        console.error(ultimo, e.name);
        break;
      }
      if (!r.ok) {
        const mensaje = corto(cuerpo.error?.message, 220);
        if (r.status === 400 && conNivel && /thinking/i.test(mensaje)) { conNivel = false; continue; }
        ultimo = { status: r.status, detalle: `${modelo}: ${mensaje}` };
        console.error(ultimo);
        break;
      }
      const c = cuerpo.candidates?.[0];
      try {
        if (c?.finishReason !== "STOP") throw new Error(c?.finishReason || cuerpo.promptFeedback?.blockReason || "sin respuesta");
        const salida = c.content.parts.filter(p => p.text && !p.thought).map(p => p.text).join("");
        return { datos: esquema ? JSON.parse(salida) : salida, modelo };
      } catch (e) {
        ultimo = { status: 502, detalle: `${modelo}: respuesta incompleta (${corto(e.message, 80)})` };
        console.error(ultimo);
        break;
      }
    }
    // La clave rechazada falla igual con cualquier modelo
    if ([401, 403].includes(ultimo.status)) break;
  }
  const error = ultimo.status === 429 ? "Se llegó al límite gratis de Gemini. Esperá un rato y tocá continuar."
    : [400, 401, 403].includes(ultimo.status) ? "Google rechazó la clave o el pedido." : "Gemini no pudo responder esta vez.";
  return { falla: json({ error, detalle: ultimo.detalle }, ultimo.status) };
}

export function GET() {
  return json({ activa: Boolean(clave()) });
}

export async function POST(request) {
  if (!clave()) return json({ error: "La generación automática todavía no está activada." }, 503);
  let p;
  try { p = await request.json(); } catch { return json({ error: "Pedido no válido." }, 400); }
  const plan = planDe(p?.codigo);
  if (!plan) return json({ error: "Ese código no es correcto." }, 401);
  if (p?.paso === "plan") return json({ plan });
  if (p?.paso === "consulta" && plan !== "pro") return json({ error: "El asesor es parte del plan Pro." }, 403);
  if (p?.tipo === "mentoria" && plan !== "pro") return json({ error: "Las mentorías son parte del plan Pro." }, 403);
  if (p?.tipo === "plantillas" && plan === "gratis") return json({ error: "Las plantillas son parte del plan Creador." }, 403);
  if (p?.paso === "consulta") {
    const duda = corto(p.pregunta, 800);
    if (duda.length < 3) return json({ error: "Escribí tu pregunta." }, 400);
    const r = await preguntar(`Sos asesor de alguien que está creando un producto digital en la web Forja.
Su producto: ${corto(p.tipo, 30)}. Idea: ${corto(p.tema, 300) || "todavía no la definió"}. Para quién: ${corto(p.publico, 200) || "sin definir"}. Precio: ${corto(p.precio, 40) || "sin definir"}.
Texto plano, sin markdown. Respondé su pregunta en menos de 350 palabras, con pasos concretos, un ejemplo aplicado a su idea y qué hacer hoy.\n\nPregunta: ${duda}`, null, p.modelo);
    return r.falla || json({ respuesta: r.datos, modelo: r.modelo });
  }
  const tema = corto(p?.tema, 300);
  if (tema.length < 3) return json({ error: "Escribí tu idea." }, 400);
  const [forma, detalle] = TIPOS[p.tipo] || TIPOS.curso;
  const base = [`Idea: ${tema}`, corto(p.publico, 200) && `Para quién: ${corto(p.publico, 200)}`, corto(p.logro, 200) && `Qué debe lograr: ${corto(p.logro, 200)}`].filter(Boolean).join("\n");

  if (p.paso === "modulo") {
    const partes = (Array.isArray(p.lecciones) ? p.lecciones : []).slice(0, 6).map(l => ({ titulo: corto(l?.titulo, 150), objetivo: corto(l?.objetivo, 300) }));
    if (!partes.length) return json({ error: "Pedido no válido." }, 400);
    const r = await preguntar(`${base}\nProducto: ${corto(p.titulo, 100)}\n\nÍndice completo, para no repetir temas:\n${corto(p.indice, 4000)}\n
Escribí completo "${corto(p.nombre, 150)}". Devolvé estas partes, en este orden:\n${partes.map((l, i) => `${i + 1}. ${l.titulo} (objetivo: ${l.objetivo})`).join("\n")}\n
${detalle}\n"ejercicio" es una actividad concreta con consigna, pasos y cómo saber si salió bien. "minutos" es el tiempo estimado.`, MODULO, p.modelo);
    return r.falla || json({ ...r.datos, modelo: r.modelo });
  }
  // El índice grande se arma por tandas de hasta 10 módulos
  const entre = (v, max) => Math.min(max, Math.max(1, Math.trunc(Number(v)) || 1));
  const cantidad = entre(p.cantidad, Math.min(10, MAX_MODULOS[plan])), por = entre(p.por, 20);
  const previos = corto(p.previos, 8000);
  const r = await preguntar(`${base}\n\nEs ${forma}.
Escribí exactamente ${cantidad} módulos nuevos, con ${por} partes cada uno.
${previos ? `Ya existen estos módulos; continuá el recorrido sin repetirlos y con mayor profundidad:\n${previos}` : "Es el comienzo del recorrido."}
${p.cierre ? 'Después de esos, agregá un módulo llamado "Material extra" con: lista de control general, preguntas frecuentes, glosario y plan de acción de 30 días.' : ""}
"titulo" tiene como máximo 60 caracteres. "extra" describe en una frase el material incluido.`, INDICE, p.modelo);
  return r.falla || json({ ...r.datos, modelo: r.modelo });
}
