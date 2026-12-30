// Genera un producto completo con Gemini. Variables en Vercel:
//   GEMINI_API_KEY  clave de Google AI Studio
//   FORJA_CODIGO    opcional: si está, solo genera quien lo sepa
//   GEMINI_MODEL    opcional: por defecto el último modelo Flash
import { timingSafeEqual, createHash } from "node:crypto";

// Se acepta cualquiera de los dos nombres que usa Google
const clave = () => (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
const activa = () => Boolean(clave());
const huella = s => createHash("sha256").update(String(s)).digest();
const json = (datos, status = 200) => Response.json(datos, { status, headers: { "cache-control": "no-store" } });
const corto = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

const texto = { type: "string" };
const objeto = props => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });
const ESQUEMA = objeto({
  titulo: texto, publico: texto, logro: texto, extra: texto,
  modulos: { type: "array", items: objeto({
    nombre: texto,
    lecciones: { type: "array", items: objeto({ titulo: texto, objetivo: texto, contenido: texto, ejercicio: texto, minutos: { type: "integer" } }) },
  }) },
});

const SISTEMA = `Creás productos digitales en español rioplatense (voseo) para personas que nunca hicieron uno.
Escribí contenido concreto y aplicable: pasos, ejemplos, errores comunes. Nada de relleno.
Estructura: 4 módulos con 3 lecciones cada uno. Cada lección tiene entre 300 y 450 palabras, en texto plano con párrafos separados por una línea en blanco, sin markdown ni emojis.
No inventes cifras, estudios, testimonios ni experiencia del autor. No prometas ganancias ni resultados garantizados. Si el tema es de salud, legal o financiero, aclará cuándo consultar a un profesional.
"titulo" tiene como máximo 60 caracteres. "extra" describe en una frase el material que sí está incluido.`;

export function GET() {
  return json({ activa: activa(), codigo: Boolean(process.env.FORJA_CODIGO) });
}

export async function POST(request) {
  if (!activa()) return json({ error: "La generación automática todavía no está activada." }, 503);
  let p;
  try { p = await request.json(); } catch { return json({ error: "Pedido no válido." }, 400); }
  if (process.env.FORJA_CODIGO && !timingSafeEqual(huella(p?.codigo), huella(process.env.FORJA_CODIGO))) return json({ error: "El código de acceso no es correcto." }, 401);
  const tema = corto(p?.tema, 300);
  if (tema.length < 3) return json({ error: "Escribí tu idea." }, 400);
  const pedido = [`Tipo de producto: ${corto(p.tipo, 40) || "Curso"}`, `Idea: ${tema}`,
    corto(p.publico, 200) && `Para quién: ${corto(p.publico, 200)}`, corto(p.logro, 200) && `Qué debe lograr: ${corto(p.logro, 200)}`].filter(Boolean).join("\n");

  const modelo = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:streamGenerateContent?alt=sse`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": clave() },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SISTEMA }] },
      contents: [{ role: "user", parts: [{ text: pedido }] }],
      generationConfig: { maxOutputTokens: 32000, responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: ESQUEMA } } },
    }),
  });
  if (!r.ok) {
    console.error(r.status, await r.text());
    if (r.status === 429) return json({ error: "Se llegó al límite gratis por ahora. Probá más tarde o mañana." }, 429);
    return json({ error: `Gemini rechazó el pedido (error ${r.status}). Revisá la clave en Vercel.` }, 502);
  }

  const cod = new TextEncoder();
  // Se reenvía a medida que Gemini escribe, así el navegador muestra avance y no corta la espera
  const cuerpo = new ReadableStream({
    async start(salida) {
      const dec = new TextDecoder();
      let resto = "", fin = "";
      const leer = linea => {
        if (!linea.startsWith("data:")) return;
        const c = JSON.parse(linea.slice(5)).candidates?.[0];
        for (const parte of c?.content?.parts || []) if (parte.text && !parte.thought) salida.enqueue(cod.encode(parte.text));
        if (c?.finishReason) fin = c.finishReason;
      };
      try {
        for await (const trozo of r.body) {
          const lineas = (resto + dec.decode(trozo, { stream: true })).split("\n");
          resto = lineas.pop();
          lineas.forEach(leer);
        }
        leer(resto + dec.decode());
        if (fin !== "STOP") salida.enqueue(cod.encode("\n@@ERROR No se pudo completar ese tema. Probá describirlo de otra forma."));
      } catch (e) {
        console.error(e);
        salida.enqueue(cod.encode("\n@@ERROR Falló la generación. Probá de nuevo en unos minutos."));
      }
      salida.close();
    },
  });
  return new Response(cuerpo, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
