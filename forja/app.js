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
const vacio = () => ({ tipo: "guia", tema: "", publico: "", logro: "", titulo: "", autor: "", precio: "", pago: "", bio: "", extra: "", garantia: "", hecho: [], color: 0, caps: [{ t: "", x: "" }] });
let d = vacio(), paso = 0, vista = 0;
try { d = { ...d, ...JSON.parse(localStorage.getItem("lanzo")) }; } catch {}
const guardar = () => { try { localStorage.setItem("lanzo", JSON.stringify(d)); } catch {} };
const CAMPOS = ["tema", "publico", "logro", "titulo", "autor", "precio", "pago", "bio", "extra", "garantia"];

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
  d.extra && `También incluye: ${d.extra}`, d.garantia && `Reembolsos: ${d.garantia}`, d.precio && `Precio: ${d.precio}`, enlaceSeguro() && `Comprala acá: ${enlaceSeguro()}`].filter(Boolean).join("\n\n");

const previa = () => {
  const c = COLORES[d.color] ? COLORES[d.color][1] : COLORES[0][1], p = $("previa");
  if (vista === 0) p.innerHTML = `<div class="tapa" style="background:${c}"><span>${esc(d.publico)}</span><strong>${esc(titulo())}</strong><span>${esc(d.autor || "Tu nombre")}</span></div>`;
  else if (vista === 1) p.innerHTML = `<div class="venta"><h3>${esc(titulo())}</h3><p>${d.logro ? "Vas a lograr: " + esc(d.logro) + "." : "Completá qué va a lograr quien lo compre."}</p>${d.publico ? `<h4>Para quién es</h4><p>${esc(d.publico)}</p>` : ""}${escritos().length ? `<h4>Qué incluye</h4>${indice()}${d.tipo === "curso" && minutos() ? `<p>Duración total: ${minutos()} minutos.</p>` : ""}` : ""}${[["También incluye", d.extra], ["Sobre quien lo creó", d.bio], ["Reembolsos", d.garantia]].filter(x => x[1].trim()).map(x => `<h4>${x[0]}</h4><p class="hoja">${esc(x[1])}</p>`).join("")}<p class="precio">${esc(d.precio || "Tu precio")}</p>${enlaceSeguro() ? `<a class="btn" style="background:${c};border-color:${c}" href="${esc(enlaceSeguro())}" target="_blank" rel="noopener">Comprar</a>` : "<p>El botón de compra aparece al agregar tu enlace de pago.</p>"}</div>`;
  else p.innerHTML = `<div class="venta">${escritos().map(x => `<h4>${esc(x.t || "Sin título")}</h4><p class="hoja">${esc(x.x)}</p>${x.e ? `<p class="hoja"><strong>Ejercicio:</strong> ${esc(x.e)}</p>` : ""}${url(x.v) ? `<p><a href="${esc(url(x.v))}" target="_blank" rel="noopener">Ver video</a></p>` : ""}`).join("") || "<p>Todavía no hay capítulos escritos.</p>"}</div>`;
  const falta = [["Título o tema", titulo() !== "Tu producto"], ["Para quién es", d.publico.trim()], ["Al menos tres partes escritas", d.caps.filter(x => x.t.trim() && x.x.trim().length > 40).length >= 3], ["Firma", d.autor.trim()], ["Precio", d.precio.trim()], ["Sobre vos", d.bio.trim()], ["Política de reembolso", d.garantia.trim()], ...(d.tipo === "curso" ? [["Video en cada lección", escritos().length && escritos().every(c => url(c.v))]] : [])];
  $("revision").innerHTML = falta.map(([t, ok]) => `<li class="${ok ? "" : "falta"}">${t}${ok ? "" : " (falta)"}</li>`).join("");
  $("bajar").disabled = !d.caps.some(x => x.x.trim());
};
const campo = (i, c, k, rotulo, extra = "", area = 0) => `<label>${rotulo}${area ? `<textarea data-i="${i}" data-k="${k}" rows="${area}" ${extra}>${esc(c[k] || "")}</textarea>` : `<input data-i="${i}" data-k="${k}" value="${esc(c[k] || "")}" ${extra}>`}</label>`;
const capitulos = () => {
  const curso = d.tipo === "curso";
  $("capitulos").innerHTML = d.caps.map((c, i) => `<fieldset><legend>${tipo()[2]} ${i + 1}</legend>
    ${curso ? campo(i, c, "m", "Módulo", 'placeholder="Módulo 1: Las bases"') : ""}
    ${campo(i, c, "t", "Título")}
    ${curso ? campo(i, c, "o", "Qué van a lograr", 'placeholder="Al terminar van a poder…"') : ""}
    ${campo(i, c, "x", curso ? "Guion o explicación" : "Contenido", "", 5)}
    ${curso ? campo(i, c, "e", "Ejercicio", "", 2) + campo(i, c, "v", "Enlace al video", 'type="url" placeholder="https://"') + campo(i, c, "min", "Duración en minutos", 'type="number" min="0"') : ""}
    <div class="orden"><button type="button" class="enlace" data-subir="${i}" ${i ? "" : "disabled"}>Subir</button><button type="button" class="enlace" data-quitar="${i}">Quitar</button></div></fieldset>`).join("");
};
const url = v => /^https:\/\/\S+$/.test((v || "").trim()) ? v.trim() : "";
const minutos = () => d.caps.reduce((s, c) => s + (+c.min || 0), 0);
const indice = () => {
  let ultimo = null, html = "";
  escritos().forEach(c => {
    const m = d.tipo === "curso" ? (c.m || "").trim() : "";
    if (m !== ultimo) { html += (html ? "</ol>" : "") + (m ? `<h4>${esc(m)}</h4>` : "") + "<ol>"; ultimo = m; }
    html += `<li>${esc(c.t || "Sin título")}${d.tipo === "curso" && +c.min > 0 ? ` (${+c.min} min)` : ""}</li>`;
  });
  return html && html + "</ol>";
};
const planPintar = () => {
  $("plan").innerHTML = PLAN.map((t, i) => `<label class="tarea"><input type="checkbox" data-tarea="${i}" ${d.hecho.includes(i) ? "checked" : ""}> ${t}</label>`).join("");
  $("avance").value = d.hecho.length; $("avance-texto").textContent = `${d.hecho.length} de ${PLAN.length} pasos hechos`;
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
const pintar = () => { CAMPOS.forEach(k => ($(k).value = d[k])); planPintar(); capitulos(); botonera(); previa(); };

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
  else if (x.subir) { const i = +x.subir; [d.caps[i - 1], d.caps[i]] = [d.caps[i], d.caps[i - 1]]; guardar(); capitulos(); previa(); }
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
  escritos().forEach(x => { hoja(); escribir(x.t || "Sin título", 20, "bold", 10); y += 5; escribir(x.x, 12, "normal", 6.5);
    if (x.o) { y += 5; escribir("Objetivo: " + x.o, 12, "bold", 6.5); }
    if (x.e) { y += 5; escribir("Ejercicio: " + x.e, 12, "normal", 6.5); }
    if (url(x.v)) { y += 5; escribir("Video: " + url(x.v), 11, "normal", 6); } });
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
$("plan").addEventListener("change", e => {
  const i = +e.target.dataset.tarea;
  d.hecho = e.target.checked ? [...d.hecho, i] : d.hecho.filter(x => x !== i);
  guardar(); $("avance").value = d.hecho.length; $("avance-texto").textContent = `${d.hecho.length} de ${PLAN.length} pasos hechos`;
});
$("respaldar").onclick = async () => {
  const data = new Blob([JSON.stringify(d)], { type: "application/json" });
  try {
    const api = await descargas;
    if (api) await api.save({ filename: "forja-copia.json", data });
    else { const a = document.createElement("a"); a.href = URL.createObjectURL(data); a.download = "forja-copia.json"; a.click(); }
    $("estado2").textContent = "Copia guardada.";
  } catch { $("estado2").textContent = "No se pudo guardar la copia."; }
};
// Solo se aceptan los campos conocidos y con el tipo esperado
$("restaurar").onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const j = JSON.parse(await f.text()), texto = v => typeof v === "string" ? v : "";
    if (!Array.isArray(j.caps)) throw 0;
    const n = vacio();
    CAMPOS.forEach(k => (n[k] = texto(j[k])));
    n.tipo = TIPOS[j.tipo] ? j.tipo : "guia";
    n.color = COLORES[j.color] ? +j.color : 0;
    n.hecho = [...new Set((Array.isArray(j.hecho) ? j.hecho : []).filter(i => Number.isInteger(i) && i >= 0 && i < PLAN.length))];
    n.caps = j.caps.map(c => Object.fromEntries(["m", "t", "o", "x", "e", "v", "min", "g"].map(k => [k, texto(c?.[k])])));
    d = n; guardar(); pintar(); elegir(d.tipo); ir(1);
  } catch { $("estado2").textContent = "Ese archivo no es una copia de Forja."; }
  e.target.value = "";
};
$("temas").innerHTML = ESCUELA.map(([t, x, l], i) => `<details${i ? "" : " open"}><summary>${t}</summary><p>${x}</p><ul>${l.map(v => `<li>${v}</li>`).join("")}</ul></details>`).join("");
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
  aconsejar(meta, precio, ventas, visitas);
  // 5, 10, 20 y, si la meta es grande, dos escalones más
  const pasos = [5, 10, 20, ...(ventas > 60 ? [Math.ceil(ventas / 4), Math.ceil(ventas / 2)].filter(v => v > 30) : [])].filter(v => v < ventas).concat(ventas);
  $("camino").innerHTML = pasos.map(v => {
    const fin = v === ventas, hacer = CONSEJOS.find(c => v <= c[0])[1], por = Math.min(100, v * precio * 100 / meta);
    return `<li><h4>${fin ? "Tu meta: " : ""}${n(v)} ${v === 1 ? "venta" : "ventas"} por mes</h4><div class="barra" aria-hidden="true"><i style="width:${por}%"></i></div><dl><dt>Ganás por mes</dt><dd>US$ ${n(v * precio)}</dd><dt>Visitas por mes</dt><dd>${n(v * 100 / conv)}</dd><dt>Visitas por día</dt><dd>${n(v * 100 / conv / 30)}</dd><dt>De tu meta</dt><dd>${Math.floor(por)}%</dd></dl><p>${hacer}</p></li>`;
  }).join("");
};
// [hasta cuántas ventas por mes, qué hacer]
const CONSEJOS = [
  [5, "Vendé a quienes ya te conocen o te preguntan. Hablá uno por uno y pedí su opinión."],
  [10, "Publicá 3 consejos por semana y mostrá, con permiso, lo que dicen tus primeros compradores."],
  [20, "Fijate de dónde vino cada venta y repetí eso. Regalá algo pequeño para juntar interesados."],
  [100, "Sumá colaboraciones con cuentas afines y probá publicidad con poca plata, midiendo cada venta."],
  [Infinity, "Ya es un negocio: publicidad sostenida, ayuda para responder consultas y un segundo producto."],
];
const aconsejar = (meta, precio, ventas, visitas) => {
  const niveles = PRECIOS[elegido];
  $("precios").innerHTML = NIVELES.map(([t, x], i) => `<button type="button" data-precio="${niveles[i]}" aria-pressed="${niveles[i] === precio}"><span>${t}</span><b>US$ ${niveles[i]}</b><span>${n(meta / niveles[i])} ventas por mes</span><small>${x}</small></button>`).join("");
  const nombre = TIPOS[elegido][0].toLowerCase();
  let aviso = "";
  if (elegido === "mentoria" && ventas > 40) aviso = "Son muchas mentorías para una sola persona. Conviene subir el precio, hacerlas grupales o sumar un curso.";
  else if (ventas > 200 && precio < niveles[2]) aviso = `Son muchas ventas para empezar. Con un precio de US$ ${niveles[2]} serían ${n(meta / niveles[2])}, si el contenido lo justifica.`;
  else if (ventas > 200) aviso = "Son muchas ventas para empezar. Poné primero una meta más chica y sumá otros productos con el tiempo.";
  else if (ventas <= 10) aviso = "Es una meta de pocas ventas: un buen primer objetivo.";
  $("consejo").innerHTML = `<p>Para ganar <strong>US$ ${n(meta)}</strong> por mes con ${nombre} a <strong>US$ ${precio.toLocaleString("es-AR")}</strong>, necesitás <strong>${n(ventas)} ${ventas === 1 ? "venta" : "ventas"}</strong>: ${ventas < 30 ? "menos de una por día" : "unas " + n(ventas / 30) + " por día"}. Para lograrlo tendrían que ver tu página unas <strong>${n(visitas / 30)}</strong> personas por día.</p>${aviso ? `<p>${aviso}</p>` : ""}`;
};
const NIVELES = [["Para arrancar", "Accesible, para conseguir las primeras opiniones."], ["Recomendado", "Un punto medio cuando el contenido está completo."], ["Premium", "Si sumás acompañamiento o material extra."]];
const PRECIOS = { guia: [9, 15, 27], curso: [30, 60, 120], plantillas: [12, 25, 45], mentoria: [60, 150, 300], otro: [15, 30, 70] };
const elegir = k => {
  elegido = k;
  $("tipos").innerHTML = Object.entries(TIPOS).map(([c, t]) => `<button type="button" data-t="${c}" aria-pressed="${c === k}">${t[0]}</button>`).join("");
  $("valor").value = TIPOS[k][1];
  calcular();
};
$("tipos").onclick = e => e.target.dataset.t && elegir(e.target.dataset.t);
$("precios").onclick = e => {
  const b = e.target.closest("button");
  if (!b) return;
  $("valor").value = b.dataset.precio; calcular();
  $("precios").querySelector(`[data-precio="${b.dataset.precio}"]`).focus();
};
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
