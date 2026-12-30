{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORES = [["Esmeralda", "#05503c"], ["Frambuesa", "#a3104f"], ["Rojo", "#a31621"], ["Oliva", "#4a5409"], ["Negro", "#121212"]];
const PASOS = ["Idea", "Contenido", "Presentación", "Lanzar"], VISTAS = ["Tapa", "Página de venta", "Contenido"];
// [nombre, precio inicial en US$ (supuesto, editable), unidad, índice propuesto]
const TIPOS = {
  guia: ["Guía o ebook", 15, "Capítulo", ["Antes de empezar", "El error más común", "Lo que necesitás", "Paso a paso", "Tu plan de acción"]],
  curso: ["Curso", 60, "Lección", ["Bienvenida y objetivo", "Las bases", "La técnica paso a paso", "Práctica guiada", "Proyecto final"]],
  plantillas: ["Pack de plantillas", 25, "Plantilla", ["Cómo usar el pack", "Plantilla principal", "Plantilla de seguimiento", "Ejemplo completo"]],
  mentoria: ["Mentoría", 150, "Sesión", ["Diagnóstico", "Plan a medida", "Acompañamiento", "Revisión de resultados"]],
  otro: ["Otra cosa", 30, "Parte", ["De qué se trata", "Qué incluye", "Cómo se usa", "Próximos pasos"]],
};
const tipo = () => TIPOS[d.tipo] || TIPOS.guia;
const vacio = () => ({ tipo: "guia", tema: "", publico: "", logro: "", titulo: "", autor: "", precio: "", pago: "", color: 0, caps: [{ t: "", x: "" }] });
let d = vacio(), paso = 0, vista = 0;
try { d = { ...d, ...JSON.parse(localStorage.getItem("lanzo")) }; } catch {}
const guardar = () => { try { localStorage.setItem("lanzo", JSON.stringify(d)); } catch {} };
const CAMPOS = ["tema", "publico", "logro", "titulo", "autor", "precio", "pago"];

$("cinta").innerHTML = Array(2).fill(["Recetarios", "Guías de oficio", "Planes de entrenamiento", "Manuales", "Plantillas explicadas", "Itinerarios"]).flat().map(c => `<span>${c}</span>`).join("");
$("lista-ideas").innerHTML = [
  ["Cocina y pastelería", "Cómo calcular el precio de cada pedido."],
  ["Belleza", "Cuidados después de un tratamiento, explicados para clientas."],
  ["Carpintería y oficios", "Planos y pasos para construir un mueble."],
  ["Mascotas", "Primeros meses con un cachorro."],
  ["Estudio y docencia", "Resúmenes y ejercicios para rendir una materia."],
  ["Emprendimientos", "Cómo organizar stock, pedidos y cobros."],
].map(i => `<li class="sube"><h3>${i[0]}</h3><p>${i[1]}</p></li>`).join("");

const titulo = () => d.titulo.trim() || d.tema.trim() || "Tu producto";
const escritos = () => d.caps.filter(c => c.t.trim() || c.x.trim());
const enlaceSeguro = () => /^https:\/\/\S+$/.test(d.pago.trim()) ? d.pago.trim() : "";
const textoVenta = () => [titulo(), d.logro && `Vas a lograr: ${d.logro}.`, d.publico && `Pensada para: ${d.publico}.`,
  escritos().length ? "Qué incluye:\n" + escritos().map(c => "- " + (c.t || "Sin título")).join("\n") : "",
  d.precio && `Precio: ${d.precio}`, enlaceSeguro() && `Comprala acá: ${enlaceSeguro()}`].filter(Boolean).join("\n\n");

const previa = () => {
  const c = COLORES[d.color] ? COLORES[d.color][1] : COLORES[0][1], p = $("previa");
  if (vista === 0) p.innerHTML = `<div class="tapa" style="background:${c}"><span>${esc(d.publico)}</span><strong>${esc(titulo())}</strong><span>${esc(d.autor || "Tu nombre")}</span></div>`;
  else if (vista === 1) p.innerHTML = `<div class="venta"><h3>${esc(titulo())}</h3><p>${d.logro ? "Vas a lograr: " + esc(d.logro) + "." : "Completá qué va a lograr quien la lea."}</p>${d.publico ? `<h4>Para quién es</h4><p>${esc(d.publico)}</p>` : ""}${escritos().length ? `<h4>Qué incluye</h4><ol>${escritos().map(x => `<li>${esc(x.t || "Sin título")}</li>`).join("")}</ol>` : ""}<p class="precio">${esc(d.precio || "Tu precio")}</p>${enlaceSeguro() ? `<a class="btn" style="background:${c};border-color:${c}" href="${esc(enlaceSeguro())}" target="_blank" rel="noopener">Comprar</a>` : "<p>El botón de compra aparece al agregar tu enlace de pago.</p>"}</div>`;
  else p.innerHTML = `<div class="venta">${escritos().map(x => `<h4>${esc(x.t || "Sin título")}</h4><p class="hoja">${esc(x.x)}</p>`).join("") || "<p>Todavía no hay capítulos escritos.</p>"}</div>`;
  const falta = [["Título o tema", titulo() !== "Tu producto"], ["Para quién es", d.publico.trim()], ["Al menos tres partes escritas", d.caps.filter(x => x.t.trim() && x.x.trim().length > 40).length >= 3], ["Firma", d.autor.trim()], ["Precio", d.precio.trim()]];
  $("revision").innerHTML = falta.map(([t, ok]) => `<li class="${ok ? "" : "falta"}">${t}${ok ? "" : " (falta)"}</li>`).join("");
  $("bajar").disabled = !d.caps.some(x => x.x.trim());
};
const capitulos = () => {
  $("capitulos").innerHTML = d.caps.map((c, i) => `<fieldset><legend>${tipo()[2]} ${i + 1}</legend><input data-i="${i}" data-k="t" aria-label="Título del capítulo ${i + 1}" placeholder="Título" value="${esc(c.t)}"><textarea data-i="${i}" data-k="x" rows="5" aria-label="Texto del capítulo ${i + 1}" placeholder="${esc(c.g || "Escribí este capítulo con tus palabras")}">${esc(c.x)}</textarea><button type="button" class="enlace" data-quitar="${i}">Quitar</button></fieldset>`).join("");
};
const botonera = () => {
  $("pestanas").innerHTML = PASOS.map((t, i) => `<button type="button" data-paso="${i}" aria-pressed="${i === paso}">${i + 1}. ${t}</button>`).join("");
  $("vistas").innerHTML = VISTAS.map((t, i) => `<button type="button" data-vista="${i}" aria-pressed="${i === vista}">${t}</button>`).join("");
  $("colores").innerHTML = COLORES.map(([n, c], i) => `<button type="button" data-color="${i}" aria-label="${n}" aria-pressed="${i === d.color}" style="background:${c}"></button>`).join("");
  document.querySelectorAll(".paso").forEach(e => (e.hidden = +e.dataset.p !== paso));
  $("atras").disabled = paso === 0;
  $("seguir").hidden = paso === 3;
};
const ir = n => { paso = n; vista = n === 1 ? 2 : n === 3 ? 1 : 0; botonera(); previa(); };
const pintar = () => { CAMPOS.forEach(k => ($(k).value = d[k])); capitulos(); botonera(); previa(); };

document.querySelector(".taller").addEventListener("input", e => {
  const t = e.target;
  if (CAMPOS.includes(t.id)) d[t.id] = t.value;
  else if (t.dataset.k) d.caps[t.dataset.i][t.dataset.k] = t.value;
  guardar(); previa();
});
document.querySelector(".taller").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const x = b.dataset;
  if (x.paso) ir(+x.paso);
  else if (x.vista) { vista = +x.vista; botonera(); previa(); }
  else if (x.color) { d.color = +x.color; vista = 0; guardar(); botonera(); previa(); }
  else if (x.quitar) {
    const c = d.caps[x.quitar];
    if (c.x.trim() && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = "Tocá de nuevo para borrar este texto"; return; }
    d.caps.splice(x.quitar, 1); guardar(); capitulos(); previa();
  }
});
$("atras").onclick = () => ir(Math.max(0, paso - 1));
$("seguir").onclick = () => ir(Math.min(3, paso + 1));
$("mas").onclick = () => { d.caps.push({ t: "", x: "" }); guardar(); capitulos(); previa(); };
$("proponer").onclick = () => {
  if (!d.tema.trim()) { $("aviso-idea").textContent = "Primero escribí sobre qué es tu producto."; $("tema").focus(); return; }
  if (d.caps.some(c => c.x.trim())) { $("aviso-idea").textContent = "Ya tenés texto escrito, así que no lo reemplacé."; return ir(1); }
  d.caps = tipo()[3].map(t => ({ t, x: "", g: "" }));
  guardar(); capitulos(); ir(1);
};
let confirmar = false;
$("borrar").onclick = () => {
  if (!confirmar) { confirmar = true; $("borrar").textContent = "Tocá de nuevo para borrar todo"; setTimeout(() => { confirmar = false; $("borrar").textContent = "Empezar de nuevo"; }, 4000); return; }
  confirmar = false; $("borrar").textContent = "Empezar de nuevo"; d = vacio(); paso = vista = 0; guardar(); pintar();
};
$("copiar").onclick = async () => {
  const t = textoVenta();
  try { await navigator.clipboard.writeText(t); $("estado").textContent = "Texto de venta copiado."; }
  catch { $("estado").textContent = t; }
};

// PDF: tapa a color, índice y un capítulo tras otro, con salto de página automático
const limpio = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\n\x20-\x7e\xa0-\xff]/g, "");
const crearPDF = () => {
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  const renglones = (t, tam, ancho = 166) => { doc.setFontSize(tam); return doc.splitTextToSize(limpio(t), ancho); };
  const c = (COLORES[d.color] || COLORES[0])[1];
  doc.setFillColor(c); doc.rect(0, 0, 210, 297, "F"); doc.setTextColor("#ffffff");
  doc.setFont("helvetica", "normal"); doc.text(renglones(d.publico, 13), 22, 32);
  doc.setFont("helvetica", "bold"); doc.text(renglones(titulo(), 38), 22, 110, { lineHeightFactor: 1.1 });
  doc.setFont("helvetica", "normal"); doc.text(renglones(d.autor, 16), 22, 270);
  let y;
  const hoja = () => { doc.addPage(); doc.setTextColor("#151515"); y = 28; };
  const escribir = (t, tam, estilo, alto) => {
    doc.setFont("helvetica", estilo);
    for (const r of renglones(t, tam)) { if (y > 270) { hoja(); doc.setFontSize(tam); doc.setFont("helvetica", estilo); } doc.text(r, 22, y); y += alto; }
  };
  hoja();
  escribir("Contenido", 22, "bold", 14);
  escritos().forEach((x, i) => escribir(`${i + 1}. ${x.t || "Sin título"}`, 13, "normal", 9));
  escritos().forEach(x => { hoja(); escribir(x.t || "Sin título", 20, "bold", 10); y += 5; escribir(x.x, 12, "normal", 6.5); });
  return doc;
};
// En la vista previa de claude.ai la descarga pasa por la plataforma; publicada en la web, es directa
const descargas = window.claude?.use ? window.claude.use("downloads") : Promise.resolve(null);
$("bajar").onclick = async () => {
  if (!window.jspdf) { $("estado").textContent = "No se pudo cargar el generador de PDF. Recargá la página."; return; }
  const nombre = (limpio(titulo()).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "guia") + ".pdf";
  try {
    const doc = crearPDF(), api = await descargas;
    if (api) await api.save({ filename: nombre, data: doc.output("blob") });
    else doc.save(nombre);
    $("estado").textContent = "PDF generado: " + nombre;
  } catch { $("estado").textContent = "No se completó la descarga."; }
};

if (!quieto && "IntersectionObserver" in window) {
  document.documentElement.classList.add("anima");
  const ver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visto"); ver.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll(".sube").forEach(e => ver.observe(e));
}
pintar();

// Simulador de meta: cuentas simples sobre supuestos visibles
let elegido = TIPOS[d.tipo] ? d.tipo : "guia";
const n = v => Math.ceil(v).toLocaleString("es-AR");
const calcular = () => {
  const meta = +$("objetivo").value, precio = +$("valor").value, conv = +$("conv").value;
  $("monto").textContent = "US$ " + meta.toLocaleString("es-AR");
  $("objetivo").setAttribute("aria-valuetext", $("monto").textContent + " por mes");
  if (!(precio > 0 && conv > 0 && conv <= 100)) { $("cuentas").innerHTML = "<p>Completá un precio y un porcentaje válidos.</p>"; $("camino").innerHTML = ""; return; }
  const ventas = Math.ceil(meta / precio), visitas = ventas * 100 / conv;
  $("cuentas").innerHTML = [["Ventas por mes", n(ventas)], ["Ventas por día", ventas < 30 ? "menos de 1" : n(ventas / 30)], ["Visitas por mes", n(visitas)]].map(([t, v]) => `<div>${t}<b>${v}</b></div>`).join("");
  const etapas = [["Primera venta", "Que una persona que no conocés pague. Prueba que la idea interesa.", 1]];
  if (meta > 500) etapas.push(["US$ 500", "Ajustás el producto con lo que te dicen los primeros compradores.", Math.ceil(500 / precio)]);
  if (meta / 4 > 500) etapas.push(["US$ " + n(meta / 4), "Publicás seguido y repetís lo que trae visitas.", Math.ceil(meta / 4 / precio)]);
  etapas.push(["Tu meta", "Probablemente con más de un producto y publicidad.", ventas]);
  $("camino").innerHTML = etapas.map(([t, x, v]) => `<li><h3>${t}</h3><p>${x}</p><p><strong>${n(v)} ${v === 1 ? "venta" : "ventas por mes"}</strong></p></li>`).join("");
};
const elegir = k => {
  elegido = k;
  $("tipos").innerHTML = Object.entries(TIPOS).map(([c, t]) => `<button type="button" data-t="${c}" aria-pressed="${c === k}">${t[0]}</button>`).join("");
  $("valor").value = TIPOS[k][1];
  calcular();
};
$("tipos").onclick = e => e.target.dataset.t && elegir(e.target.dataset.t);
["objetivo", "valor", "conv"].forEach(id => $(id).addEventListener("input", calcular));
$("usar").onclick = () => {
  d.tipo = elegido;
  if ($("idea").value.trim()) d.tema = $("idea").value.trim();
  if (+$("valor").value > 0) d.precio = "US$ " + $("valor").value;
  if (!d.caps.some(c => c.x.trim())) d.caps = [{ t: "", x: "" }];
  guardar(); paso = vista = 0; pintar();
  $("crear").scrollIntoView();
};
elegir(elegido);
}
