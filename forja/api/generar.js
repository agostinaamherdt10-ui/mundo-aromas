// Genera un producto completo con Claude. Variables en Vercel:
//   ANTHROPIC_API_KEY  clave de la API (cada generación se cobra)
//   FORJA_CODIGO       código de acceso, para que un desconocido no gaste tu saldo
import Anthropic from "@anthropic-ai/sdk";
import { timingSafeEqual, createHash } from "node:crypto";

const activa = () => Boolean(process.env.ANTHROPIC_API_KEY && process.env.FORJA_CODIGO);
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
  return json({ activa: activa() });
}

export async function POST(request) {
  if (!activa()) return json({ error: "La generación automática todavía no está activada." }, 503);
  let p;
  try { p = await request.json(); } catch { return json({ error: "Pedido no válido." }, 400); }
  if (!timingSafeEqual(huella(p.codigo), huella(process.env.FORJA_CODIGO))) return json({ error: "El código de acceso no es correcto." }, 401);
  const tema = corto(p.tema, 300);
  if (tema.length < 3) return json({ error: "Escribí tu idea." }, 400);
  const pedido = [`Tipo de producto: ${corto(p.tipo, 40) || "Curso"}`, `Idea: ${tema}`,
    corto(p.publico, 200) && `Para quién: ${corto(p.publico, 200)}`, corto(p.logro, 200) && `Qué debe lograr: ${corto(p.logro, 200)}`].filter(Boolean).join("\n");

  const cod = new TextEncoder();
  // Se envía a medida que se escribe, así el navegador muestra avance y no corta la espera
  const cuerpo = new ReadableStream({
    async start(salida) {
      try {
        const stream = new Anthropic().beta.messages.stream({
          model: "claude-opus-5-6",
          max_tokens: 32000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: SISTEMA,
          output_config: { effort: "low", format: { type: "json_schema", schema: ESQUEMA } },
          messages: [{ role: "user", content: pedido }],
        });
        stream.on("text", t => salida.enqueue(cod.encode(t)));
        const fin = await stream.finalMessage();
        if (fin.stop_reason !== "end_turn") salida.enqueue(cod.encode("\n@@ERROR No se pudo completar ese tema. Probá describirlo de otra forma."));
      } catch (e) {
        console.error(e);
        salida.enqueue(cod.encode("\n@@ERROR Falló la generación. Probá de nuevo en unos minutos."));
      }
      salida.close();
    },
  });
  return new Response(cuerpo, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
