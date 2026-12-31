// Genera un producto completo con Gemini, por partes: primero el índice y después cada módulo.
// Variables en Vercel:
//   GEMINI_API_KEY (o GOOGLE_API_KEY)  clave de Google AI Studio
// El plan y el cupo de cada persona salen de su cuenta (ver _base.js)
//   GEMINI_MODEL    opcional: modelo que se prueba primero
import { base as bd, corto, json } from "./_base.js";

const clave = () => (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
const MAX_MODULOS = { gratis: 5, creador: 30, pro: 100 };

// Primero los económicos, para que cada plan deje ganancia; los otros son de respaldo.
// Si un modelo no existe, está saturado o sin cupo, se prueba el siguiente
const BARATOS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const MODELOS = [...BARATOS, "gemini-3.6-flash", "gemini-flash-latest"];
// El económico que respondió la última vez va primero; un respaldo caro no queda fijado
const modelos = preferido => [...new Set([process.env.GEMINI_MODEL, BARATOS.includes(preferido) && preferido, ...MODELOS].filter(Boolean))];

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
Ortografía impecable: todas las tildes y las eñes (balcón, día, también). Respetá la cantidad mínima de palabras que se pida para cada parte.
Escribí solo en español, sin palabras en inglés, sin HTML ni comentarios.
Texto plano con párrafos cortos (menos de 90 palabras) separados por una línea en blanco; cada paso o ítem de una lista va en su propio renglón. Sin markdown ni emojis; para listas usá guiones o números.
No inventes estudios, testimonios ni experiencia del autor. No prometas ganancias ni resultados garantizados. Si el tema es de salud, legal o financiero, aclará cuándo consultar a un profesional.`;

// El modelo a veces devuelve marcas raras o todo en un bloque: se corrige antes de entregarlo
export const limpiar = t => String(t ?? "").replace(/\r/g, "").replace(/<!--[\s\S]*?(-->|$)/g, "")
  .replace(/<br\s*\/?>|<\/(p|li)>/gi, "\n").replace(/<\/?(p|b|i|u|ul|ol|li|em|strong|span|div)\b[^>]*>/gi, "")
  .replace(/\*\*/g, "").replace(/^#{1,6}\s+/gm, "");
export function parrafos(t) {
  const conCortes = limpiar(t)
    .replace(/([.:;?!)])[ \t]+(?=\d{1,2}\.[ \t]+\S)/g, "$1\n")
    .replace(/([.?!])[ \t]+(?=(Pasos( a seguir)?|Errores comunes|Lista de control|Resumen|Consigna|Cómo saber)\b)/g, "$1\n\n");
  return conCortes.split("\n").map(linea => {
    if (linea.split(/\s+/).length <= 110) return linea;
    const grupos = [[]];
    let palabras = 0;
    for (const oracion of linea.split(/(?<=[.!?])(?<!\b\d{1,2}\.)[ \t]+(?=[A-ZÁÉÍÓÚÑ¿¡])/)) {
      grupos.at(-1).push(oracion);
      palabras += oracion.split(/\s+/).length;
      if (palabras >= 70) { grupos.push([]); palabras = 0; }
    }
    return grupos.filter(g => g.length).map(g => g.join(" ")).join("\n\n");
  }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
// En español corriente una de cada diez palabras lleva tilde o eñe: muy pocas es un texto mal escrito
const bienEscrito = m => m.lecciones.every(l => {
  const t = `${l.contenido} ${l.ejercicio}`;
  return (t.match(/[áéíóúñ]/gi)?.length || 0) >= t.split(/\s+/).length * .03 && !/<!--/.test(t);
});

// Vercel corta a los 300 s: cada intento tiene su propio límite para alcanzar a probar otro modelo
// "tope" limita cuánto puede escribir (y costar) cada pedido
async function preguntar(pedido, esquema, preferido, tope, revisar) {
  let ultimo = { status: 504, detalle: "Sin respuesta a tiempo." };
  const fin = Date.now() + 270000;
  let repetido = false;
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
            generationConfig: { maxOutputTokens: tope, ...(conNivel && { thinkingConfig: { thinkingLevel: "LOW" } }),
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
        const datos = esquema ? JSON.parse(salida) : salida;
        // Si salió mal escrito se pide una vez más, sin cobrarle otra parte a la persona
        if (revisar && !repetido && !revisar(datos) && fin - Date.now() > 100000) { repetido = true; continue; }
        return { datos, modelo };
      } catch (e) {
        ultimo = { status: 502, detalle: `${modelo}: respuesta incompleta (${corto(e.message, 80)})` };
        console.error(ultimo);
        // Si no entra en el límite no se reintenta con otros modelos
        if (c?.finishReason === "MAX_TOKENS") return { largo: true, falla: json({ error: "Ese texto es muy largo y no lo pudimos generar.", detalle: ultimo.detalle }, 422) };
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
  const token = corto(p?.token, 100);
  const cuenta = await bd("cupo", { p_token: token });
  if (cuenta.error) return json(cuenta, cuenta.sinSesion ? 401 : 503);
  const plan = cuenta.plan;
  if (p.paso === "consulta" && plan !== "pro") return json({ error: "El asesor es parte del plan Pro." }, 403);
  if (p.tipo === "mentoria" && plan !== "pro") return json({ error: "Las mentorías son parte del plan Pro." }, 403);
  if (p.tipo === "plantillas" && plan === "gratis") return json({ error: "Las plantillas son parte del plan Creador." }, 403);
  // Se reserva el cupo antes de llamar a Gemini y se devuelve si falla
  const conCupo = async (tipo, n, hacer) => {
    const r = await bd("cupo", { p_token: token, p_tipo: tipo, p_n: n, p_cobrar: true });
    if (r.error) return json(r, 403);
    const salida = await hacer();
    if (salida.largo) {
      // Se le devuelve el cupo (con un tope diario, para que no sirva para abusar) y se le avisa
      const d = r.reserva ? await bd("devolver_largo", { p_token: token, p_reserva: r.reserva }) : {};
      return json({ error: `Ese texto es muy largo y no lo pudimos generar. ${d.devuelto ? "No te descontamos nada. " : ""}Probá con una idea más corta o con menos partes en cada módulo.` }, 422);
    }
    if (salida.falla && r.reserva) await bd("devolver", { p_token: token, p_reserva: r.reserva });
    return salida.falla || json({ ...salida.datos, modelo: salida.modelo });
  };
  if (p?.paso === "consulta") {
    const duda = corto(p.pregunta, 800);
    if (duda.length < 3) return json({ error: "Escribí tu pregunta." }, 400);
    return conCupo("parte", 1, async () => {
      const r = await preguntar(`Sos asesor de alguien que está creando un producto digital en la web Forja.
Forja solo hace esto: escribe con IA el índice y el texto de ebooks, cursos, plantillas y mentorías; deja editarlos, elegir tapa y color, descargar el PDF y copiar un texto de venta; tiene calculadora de meta, escuela y plan de lanzamiento.
Forja NO vende, no cobra, no publica páginas de venta, no entrega archivos a compradores, no maneja varios precios ni versiones, y no crea planillas, videos ni diseños para redes. Para vender o cobrar hace falta otra plataforma (por ejemplo Hotmart o un link de Mercado Pago). No le atribuyas a Forja ninguna función que no esté en la primera lista.
Su producto: ${corto(p.tipo, 30)}. Idea: ${corto(p.tema, 300) || "todavía no la definió"}. Para quién: ${corto(p.publico, 200) || "sin definir"}. Precio: ${corto(p.precio, 40) || "sin definir"}.
Texto plano, sin markdown. Respondé su pregunta en menos de 350 palabras, con pasos concretos, un ejemplo aplicado a su idea y qué hacer hoy.\n\nPregunta: ${duda}`, null, p.modelo, 4000);
      return r.falla ? r : { datos: { respuesta: parrafos(r.datos) }, modelo: r.modelo };
    });
  }
  const tema = corto(p?.tema, 300);
  if (tema.length < 3) return json({ error: "Escribí tu idea." }, 400);
  const [forma, detalle] = TIPOS[p.tipo] || TIPOS.curso;
  const base = [`Idea: ${tema}`, corto(p.publico, 200) && `Para quién: ${corto(p.publico, 200)}`, corto(p.logro, 200) && `Qué debe lograr: ${corto(p.logro, 200)}`].filter(Boolean).join("\n");

  if (p.paso === "modulo") {
    const partes = (Array.isArray(p.lecciones) ? p.lecciones : []).slice(0, 6).map(l => ({ titulo: corto(l?.titulo, 150), objetivo: corto(l?.objetivo, 300) }));
    if (!partes.length) return json({ error: "Pedido no válido." }, 400);
    return conCupo("parte", partes.length, async () => {
      const r = await preguntar(`${base}\nProducto: ${corto(p.titulo, 100)}\n\nÍndice completo, para no repetir temas:\n${corto(p.indice, 4000)}\n
Escribí completo "${corto(p.nombre, 150)}". Devolvé estas partes, en este orden:\n${partes.map((l, i) => `${i + 1}. ${l.titulo} (objetivo: ${l.objetivo})`).join("\n")}\n
${detalle}\n"ejercicio" es una actividad concreta con consigna, pasos y cómo saber si salió bien. "minutos" es el tiempo estimado.`, MODULO, p.modelo, 3000 + partes.length * 4000, bienEscrito);
      if (!r.falla) for (const l of r.datos.lecciones) Object.assign(l, { titulo: limpiar(l.titulo), contenido: parrafos(l.contenido), ejercicio: parrafos(l.ejercicio) });
      return r;
    });
  }
  // El índice grande se arma por tandas de hasta 10 módulos
  const entre = (v, max) => Math.min(max, Math.max(1, Math.trunc(Number(v)) || 1));
  const cantidad = entre(p.cantidad, Math.min(10, MAX_MODULOS[plan])), por = entre(p.por, plan === "gratis" ? 5 : 20);
  const previos = corto(p.previos, 8000);
  // Sin módulos previos es un producto nuevo y cuenta como una creación.
  // Todo índice descuenta partes (1 cada 10 títulos), así nadie puede pedirlos sin límite
  if (previos && plan === "gratis") return json({ error: "El plan Gratis incluye 1 sola creación." }, 403);
  return conCupo(previos ? "parte" : "creacion", Math.ceil(cantidad * por / 10), () => preguntar(`${base}\n\nEs ${forma}.
Escribí exactamente ${cantidad} módulos nuevos, con ${por} partes cada uno.
${previos ? `Ya existen estos módulos; continuá el recorrido sin repetirlos y con mayor profundidad:\n${previos}` : "Es el comienzo del recorrido."}
${p.cierre ? 'Después de esos, agregá un módulo llamado "Material extra" con: lista de control general, preguntas frecuentes, glosario y plan de acción de 30 días.' : ""}
"titulo" tiene como máximo 60 caracteres. "extra" describe en una frase el material incluido.`, INDICE, p.modelo, Math.min(30000, 4000 + (cantidad + 1) * por * 150)));
}
