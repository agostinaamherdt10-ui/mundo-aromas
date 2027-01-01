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
const vacio = () => ({ tipo: "guia", tema: "", publico: "", logro: "", titulo: "", autor: "", precio: "", pago: "", bio: "", extra: "", garantia: "", gen: false, faltan: 0, por: 5, cierre: true, estilo: 0, hecho: [], color: 0, caps: [{ t: "", x: "" }] });
let d = vacio(), paso = 0, vista = 0;
try { d = { ...d, ...JSON.parse(localStorage.getItem("lanzo")) }; } catch {}
const guardar = () => {
  try { localStorage.setItem("lanzo", JSON.stringify(d)); $("aviso-img").textContent = ""; }
  catch { $("aviso-img").textContent = "No queda lugar para guardar en este navegador. Sacá alguna imagen o guardá una copia."; }
};
const ESTILOS = ["Ondas", "Bloques", "Líneas"];
const imagen = v => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v || "") ? v : "";
// Arte de tapa dibujado solo: cambia con el título, el color y el estilo
let memo = ["", ""];
const arte = () => {
  const color = (COLORES[d.color] || COLORES[0])[1], clave = [titulo(), color, d.estilo].join("|");
  if (memo[0] === clave) return memo[1];
  let s = [...clave].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const azar = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const lienzo = document.createElement("canvas"); lienzo.width = 840; lienzo.height = 1188;
  const g = lienzo.getContext("2d"), tintas = ["#c8ff3d", "#ffffff", "#0e9f6e", "#d0176e"];
  g.fillStyle = color; g.fillRect(0, 0, 840, 1188);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = g.strokeStyle = tintas[i % 4]; g.globalAlpha = .1 + azar() * .22;
    const x = azar() * 840, y = azar() * 1188, r = 90 + azar() * 330;
    if (d.estilo === 1) g.fillRect(Math.floor(x / 140) * 140, Math.floor(y / 132) * 132, 140 * Math.ceil(r / 180), 132 * Math.ceil(azar() * 3));
    else if (d.estilo === 2) { g.lineWidth = 3 + azar() * 26; g.beginPath(); g.moveTo(-50, y); g.lineTo(890, y - 300 - azar() * 300); g.stroke(); }
    else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  const sombra = g.createLinearGradient(0, 0, 0, 1188); sombra.addColorStop(0, "#0006"); sombra.addColorStop(.5, "#0002"); sombra.addColorStop(1, "#000a");
  g.fillStyle = sombra; g.fillRect(0, 0, 840, 1188);
  memo = [clave, lienzo.toDataURL("image/jpeg", .85)];
  return memo[1];
};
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
// En los cursos cada parte se numera dentro de su módulo: "Parte 1: ", "Parte 2: "…
const parte = c => d.tipo === "curso" && c.m && !/^parte\s*\d/i.test(c.t) ? `Parte ${d.caps.filter(y => y.m === c.m).indexOf(c) + 1}: ` : "";
const enlaceSeguro = () => /^https:\/\/\S+$/.test(d.pago.trim()) ? d.pago.trim() : "";
const textoVenta = () => [titulo(), d.logro && `Vas a lograr: ${d.logro}.`, d.publico && `Pensada para: ${d.publico}.`,
  escritos().length ? "Qué incluye:\n" + escritos().map(c => "- " + parte(c) + (c.t || "Sin título")).join("\n") : "",
  d.extra && `También incluye: ${d.extra}`, d.garantia && `Reembolsos: ${d.garantia}`, d.precio && `Precio: ${d.precio}`, enlaceSeguro() && `Comprala acá: ${enlaceSeguro()}`].filter(Boolean).join("\n\n");

const previa = () => {
  const c = COLORES[d.color] ? COLORES[d.color][1] : COLORES[0][1], p = $("previa");
  if (vista === 0) p.innerHTML = `<div class="tapa" style="background:${c} url(${arte()}) center/cover"><span>${esc(d.publico)}</span><strong>${esc(titulo())}</strong><span>${esc(d.autor || "Tu nombre")}</span></div>`;
  else if (vista === 1) p.innerHTML = `<div class="venta"><h3>${esc(titulo())}</h3><p>${d.logro ? "Vas a lograr: " + esc(d.logro) + "." : "Completá qué va a lograr quien lo compre."}</p>${d.publico ? `<h4>Para quién es</h4><p>${esc(d.publico)}</p>` : ""}${escritos().length ? `<h4>Qué incluye</h4>${indice()}${d.tipo === "curso" && minutos() ? `<p>Duración total: ${minutos()} minutos.</p>` : ""}` : ""}${[["También incluye", d.extra], ["Sobre quien lo creó", d.bio], ["Reembolsos", d.garantia]].filter(x => x[1].trim()).map(x => `<h4>${x[0]}</h4><p class="hoja">${esc(x[1])}</p>`).join("")}<p class="precio">${esc(d.precio || "Tu precio")}</p>${enlaceSeguro() ? `<a class="btn" style="background:${c};border-color:${c}" href="${esc(enlaceSeguro())}" target="_blank" rel="noopener">Comprar</a>` : "<p>El botón de compra aparece al agregar tu enlace de pago.</p>"}</div>`;
  else p.innerHTML = `<div class="venta">${escritos().map((x, i, todos) => `${x.m && x.m !== todos[i - 1]?.m ? `<div class="separador"><span>${d.tipo === "curso" ? "Módulo" : "Parte"} ${new Set(todos.slice(0, i + 1).map(y => y.m).filter(Boolean)).size}</span><strong>${esc(x.m.replace(/^(m[oó]dulo|parte)\s*\d+\s*[:.\-]\s*/i, ""))}</strong></div>` : ""}<h4>${parte(x)}${esc(x.t || "Sin título")}</h4>${imagen(x.img) ? `<img src="${imagen(x.img)}" alt="">` : ""}<p class="hoja">${cerrado(x) ? "🔒 Esta parte se escribe con el plan Creador." : esc(x.x)}</p>${x.e ? `<p class="hoja"><strong>Ejercicio:</strong> ${esc(x.e)}</p>` : ""}${url(x.v) ? `<p><a href="${esc(url(x.v))}" target="_blank" rel="noopener">${esc(rotuloVideo(url(x.v), x.vt))}</a></p>` : ""}${url(x.r) ? `<p><a href="${esc(url(x.r))}" target="_blank" rel="noopener">${rotuloRec(url(x.r))}</a></p>` : x.r ? `<p class="hoja"><strong>Recomendado:</strong> ${esc(x.r)}</p>` : ""}`).join("") || "<p>Todavía no hay capítulos escritos.</p>"}</div>`;
  const falta = [["Título o tema", titulo() !== "Tu producto"], ["Para quién es", d.publico.trim()], ["Al menos tres partes escritas", d.caps.filter(x => x.t.trim() && x.x.trim().length > 40).length >= 3], ["Firma", d.autor.trim()], ["Precio", d.precio.trim()], ["Sobre vos", d.bio.trim()], ["Política de reembolso", d.garantia.trim()], ...(d.tipo === "curso" ? [["Video en cada lección", escritos().length && escritos().every(c => url(c.v))]] : [])];
  $("revision").innerHTML = falta.map(([t, ok]) => `<li class="${ok ? "" : "falta"}">${t}${ok ? "" : " (falta)"}</li>`).join("");
  $("bajar").disabled = !d.caps.some(x => x.x.trim());
};
const campo = (i, c, k, rotulo, extra = "", area = 0) => `<label>${rotulo}${area ? `<textarea data-i="${i}" data-k="${k}" rows="${area}" ${extra}>${esc(c[k] || "")}</textarea>` : `<input data-i="${i}" data-k="${k}" value="${esc(c[k] || "")}" ${extra}>`}</label>`;
const capitulos = () => {
  const curso = d.tipo === "curso";
  let abierta = null;
  $("capitulos").innerHTML = d.caps.map((c, i) => `${(c.m || "") !== abierta ? `${abierta !== null ? "</details>" : ""}<details class="carpeta"${d.caps.length > 30 ? "" : " open"}><summary>${esc((abierta = c.m || "") || "Sin carpeta")}</summary>` : ""}<fieldset><legend>${parte(c).slice(0, -2) || `${tipo()[2]} ${i + 1}`}${cerrado(c) ? " 🔒 con el plan Creador" : ""}</legend>
    ${campo(i, c, "m", "Carpeta o módulo", 'placeholder="Módulo 1: Las bases"')}
    ${campo(i, c, "t", "Título")}
    ${curso ? campo(i, c, "o", "Qué van a lograr", 'placeholder="Al terminar van a poder…"') : ""}
    ${campo(i, c, "x", curso ? "Guion o explicación" : "Contenido", `placeholder="${GUIA_ESCRITURA}"`, 12)}
    ${curso ? campo(i, c, "e", "Ejercicio", "", 2) + campo(i, c, "v", "Videos (dejá el sugerido, borralo o pegá el tuyo)", 'type="url" placeholder="https://"') + (c.vt && url(c.v) ? `<a href="${esc(url(c.v))}" target="_blank" rel="noopener">Ver: ${esc(c.vt)}</a>` : "") + campo(i, c, "r", "Recomendaciones (expertos, libros o enlaces)", "", 2) + campo(i, c, "min", "Duración en minutos", 'type="number" min="0"') : ""}
    ${imagen(c.img) ? `<img src="${imagen(c.img)}" alt="Imagen de ${esc(c.t)}"><button type="button" class="enlace" data-sacar="${i}">Sacar imagen</button>` : ""}
    <label>Imagen<input type="file" accept="image/*" data-img="${i}"></label>
    <div class="orden"><button type="button" class="enlace" data-subir="${i}" ${i ? "" : "disabled"}>Subir</button><button type="button" class="enlace" data-quitar="${i}">Quitar</button></div></fieldset>`).join("") + (d.caps.length ? "</details>" : "");
};
const url = v => /^https:\/\/\S+$/.test((v || "").trim()) ? v.trim() : "";
// Sugerencias de cada lección: son búsquedas reales (la IA inventa enlaces y nombres), y se pueden borrar o cambiar
const busqueda = (sitio, ...texto) => sitio + encodeURIComponent(texto.join(" ").slice(0, 150));
const sugerir = c => ({
  v: c.v || busqueda("https://www.youtube.com/results?search_query=", c.t, d.tema),
  r: c.r || busqueda("https://www.google.com/search?q=", "expertos y guías sobre", c.t, d.tema),
});
const rotuloVideo = (v, titulo) => titulo ? "Video: " + titulo : v.includes("youtube.com/results") ? "Videos sugeridos sobre este tema" : "Ver video";
const videosDe = busqueda => fetch("api/videos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, busqueda }) }).then(r => r.json()).then(r => r.videos || []).catch(() => []);
const rotuloRec = r => r.includes("google.com/search") ? "Expertos y guías sobre este tema" : "Ver recomendación";
const minutos = () => d.caps.reduce((s, c) => s + (+c.min || 0), 0);
const indice = () => {
  let ultimo = null, html = "";
  escritos().forEach(c => {
    const m = (c.m || "").trim();
    if (m !== ultimo) { html += (html ? "</ol>" : "") + (m ? `<h4>${esc(m)}</h4>` : "") + "<ol>"; ultimo = m; }
    html += `<li${parte(c) ? ' style="list-style:none"' : ""}>${parte(c)}${esc(c.t || "Sin título")}${d.tipo === "curso" && +c.min > 0 ? ` (${+c.min} min)` : ""}</li>`;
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
  $("clases").innerHTML = Object.entries(TIPOS).map(([k, t]) => `<button type="button" data-clase="${k}" aria-pressed="${k === d.tipo}">${t[0]}</button>`).join("");
  $("estilos").innerHTML = ESTILOS.map((t, i) => `<button type="button" data-estilo="${i}" aria-pressed="${i === d.estilo}">${t}</button>`).join("");
  $("colores").innerHTML = COLORES.map(([n, c], i) => `<button type="button" data-color="${i}" aria-label="${n}" aria-pressed="${i === d.color}" style="background:${c}"></button>`).join("");
  document.querySelectorAll(".paso").forEach(e => (e.hidden = +e.dataset.p !== paso));
  $("atras").disabled = paso === 0;
  $("seguir").hidden = paso === 3;
};
const ir = n => { paso = n; vista = n === 1 ? 2 : n === 3 ? 1 : 0; botonera(); previa(); };
const pintar = () => { CAMPOS.forEach(k => ($(k).value = d[k])); planPintar(); capitulos(); botonera(); previa(); };

document.querySelector(".taller").addEventListener("input", e => {
  const t = e.target;
  if (t.type === "file" || ["nmod", "nlec", "duda", "cu-correo", "cu-clave", "cu-codigo", "c-correo", "c-mensaje"].includes(t.id)) return;
  if (CAMPOS.includes(t.id)) d[t.id] = t.value;
  else if (t.dataset.k) { d.caps[t.dataset.i][t.dataset.k] = t.value; if (t.dataset.k === "v") d.caps[t.dataset.i].vt = ""; }
  guardar(); previa();
});
document.querySelector(".taller").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const x = b.dataset;
  if (x.paso) ir(+x.paso);
  else if (x.vista) { vista = +x.vista; botonera(); previa(); }
  else if (x.color) { d.color = +x.color; vista = 0; guardar(); botonera(); previa(); }
  else if (x.clase) { if (!PLANES[plan].tipos.includes(x.clase)) return ($("aviso-ia").textContent = x.clase === "mentoria" ? "Las mentorías son del plan Pro." : "Ese tipo es del plan Creador."); $("aviso-ia").textContent = ""; d.tipo = x.clase; guardar(); botonera(); capitulos(); previa(); }
  else if (x.estilo) { if (+x.estilo && !PLANES[plan].estilos) return ($("aviso-img").textContent = "Los otros estilos son del plan Creador."), ($("estado").textContent = ""); d.estilo = +x.estilo; vista = 0; guardar(); botonera(); previa(); }
  else if (x.sacar) { d.caps[x.sacar].img = ""; guardar(); capitulos(); previa(); }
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
// Achica la imagen antes de guardarla
document.querySelector(".taller").addEventListener("change", async e => {
  const i = e.target.dataset.img, f = e.target.files?.[0];
  if (i === undefined || !f) return;
  if (!PLANES[plan].imagenes) return ($("aviso-img").textContent = "Las imágenes propias son del plan Creador.");
  try {
    const foto = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(foto.width, foto.height));
    const l = document.createElement("canvas"); l.width = Math.round(foto.width * k); l.height = Math.round(foto.height * k);
    const g = l.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, l.width, l.height); g.drawImage(foto, 0, 0, l.width, l.height);
    d.caps[i].img = l.toDataURL("image/jpeg", .75);
    capitulos(); previa(); guardar();
  } catch { $("aviso-img").textContent = "No pude leer esa imagen. Probá con un JPG o PNG."; }
});
$("carpeta").onclick = () => {
  const n = new Set(d.caps.map(c => c.m).filter(Boolean)).size + 1;
  d.caps.push({ m: `Módulo ${n}`, t: "", x: "" }); guardar(); capitulos(); previa();
};

// Generación automática
fetch("api/generar").then(r => r.json()).then(r => {
  if (!r.activa) throw 0;
}).catch(() => {
  $("generar").disabled = $("preguntar").disabled = true;
  $("aviso-ia").textContent = "La generación automática todavía no está activada.";
});
let pisar = false, generando = false, modelo = "";
// El plan y el cupo salen de la cuenta; el servidor los controla
const PLANES = {
  gratis: { nombre: "Gratis", mods: 20, tipos: ["guia", "curso"], estilos: false, imagenes: false, sumar: false, asesor: false },
  creador: { nombre: "Creador", mods: 30, tipos: ["guia", "curso", "plantillas", "otro"], estilos: true, imagenes: true, sumar: false, asesor: false },
  pro: { nombre: "Pro", mods: 100, tipos: ["guia", "curso", "plantillas", "mentoria", "otro"], estilos: true, imagenes: true, sumar: true, asesor: true },
};
let plan = "gratis", token = "", cuenta = null;
try { token = localStorage.getItem("forja-token") || ""; } catch {}
const sinCupo = () => plan === "gratis" && cuenta?.creaciones >= 1;
// Gratis ve el índice completo, pero se escriben como máximo 6 módulos y siempre quedan 2 con candado
const libres = total => Math.max(1, Math.min(6, total - 2));
const cerrado = c => {
  if (plan !== "gratis" || !d.gen || c.x.trim()) return false;
  const m = [...new Set(d.caps.map(x => x.m || ""))];
  return m.indexOf(c.m || "") >= libres(m.length + (d.faltan || 0));
};
const aplicarPlan = () => {
  const p = PLANES[plan];
  $("mi-plan").textContent = cuenta ? `${cuenta.correo} · Plan ${p.nombre}. Hasta ${p.mods} módulos${plan === "gratis" ? ", con 6 escritos como máximo" : ""}.${plan === "gratis" ? (sinCupo() ? " Ya usaste tu creación gratis." : " Tenés 1 creación gratis.") : ` Usaste ${cuenta.partes} de ${cuenta.tope} partes este mes.`}` : "Para generar, creá tu cuenta gratis con tu correo.";
  $("abrir-cuenta").textContent = cuenta ? "Mi cuenta" : "Crear cuenta gratis";
  $("nmod").max = p.mods;
  if (+$("nmod").value > p.mods) $("nmod").value = p.mods;
  calcularTamano();
  $("preguntar").disabled = !p.asesor;
  $("atajos").hidden = !p.asesor;
  $("respuesta").textContent = p.asesor ? "" : "El asesor es parte del plan Pro.";
  if (!p.estilos) d.estilo = 0;
  pintar(); rotuloGenerar();
};
const cuentaApi = async cuerpo => {
  const r = await fetch("api/cuenta", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({ error: `El servidor falló (error ${r.status}).` }));
  if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status });
  return j;
};
const guardarToken = t => { token = t; try { t ? localStorage.setItem("forja-token", t) : localStorage.removeItem("forja-token"); } catch {} };
const actualizarCuenta = async () => {
  if (token) {
    try { cuenta = await cuentaApi({ accion: "estado", token }); plan = cuenta.plan; }
    catch (e) { if (e.status === 401) { guardarToken(""); cuenta = null; plan = "gratis"; } }
  } else { cuenta = null; plan = "gratis"; }
  aplicarPlan(); pintarCuenta();
};
let modo = "registrar";
const TITULOS = { registrar: ["Creá tu cuenta gratis", "Crear cuenta"], entrar: ["Iniciá sesión", "Entrar"], recuperar: ["Recuperá tu contraseña", "Cambiar contraseña"] };
const pintarCuenta = () => {
  const nuevo = !$("cu-nuevo").hidden, dentro = !!cuenta && !nuevo;
  $("cu-dentro").hidden = !dentro; $("cu-form").hidden = dentro || nuevo;
  $("cu-titulo").textContent = nuevo ? "Cuenta creada" : dentro ? "Mi cuenta" : TITULOS[modo][0];
  $("cu-datos").textContent = dentro ? $("mi-plan").textContent : "";
  $("cu-enviar").textContent = TITULOS[modo][1];
  $("cu-rec").hidden = modo !== "recuperar"; $("cu-codigo").required = modo === "recuperar";
  $("cu-rotulo").textContent = modo === "entrar" ? "Contraseña" : modo === "recuperar" ? "Contraseña nueva (mínimo 8 caracteres)" : "Contraseña (mínimo 8 caracteres)";
  $("cu-clave").autocomplete = modo === "entrar" ? "current-password" : "new-password";
};
const abrirCuenta = e => { e?.preventDefault(); $("cu-aviso").textContent = ""; pintarCuenta(); $("cuenta").showModal(); actualizarCuenta(); };
$("abrir-cuenta").onclick = $("nav-cuenta").onclick = abrirCuenta;
$("cu-cerrar").onclick = () => $("cuenta").close();
$("cuenta").addEventListener("click", e => { const m = e.target.dataset.modo; if (m) { modo = m; $("cu-aviso").textContent = ""; pintarCuenta(); } });
$("cu-form").onsubmit = async e => {
  e.preventDefault();
  $("cu-enviar").disabled = true; $("cu-aviso").textContent = "Un momento…";
  try {
    const r = await cuentaApi({ accion: modo, correo: $("cu-correo").value, clave: $("cu-clave").value, codigo: $("cu-codigo").value });
    guardarToken(r.token); $("cu-form").reset(); $("cu-aviso").textContent = "";
    if (r.codigo) { $("cu-ver").textContent = r.codigo; $("cu-nuevo").hidden = false; }
    await actualizarCuenta();
  } catch (err) { $("cu-aviso").textContent = err.message; }
  $("cu-enviar").disabled = false;
};
$("cu-copiar").onclick = () => navigator.clipboard.writeText($("cu-ver").textContent).then(() => ($("cu-aviso").textContent = "Código copiado."), () => ($("cu-aviso").textContent = "Seleccioná el código y copialo a mano."));
$("cu-listo").onclick = () => { $("cu-ver").textContent = ""; $("cu-nuevo").hidden = true; $("cuenta").close(); };
$("cuenta").addEventListener("cancel", e => { if (!$("cu-nuevo").hidden) e.preventDefault(); });
$("cu-salir").onclick = async () => { await cuentaApi({ accion: "salir", token }).catch(() => {}); guardarToken(""); modo = "entrar"; await actualizarCuenta(); };

// Pagos: pegar acá los enlaces públicos de pago de cada plan. Sin enlaces, se piden por el formulario
const PAGOS = {
  creador: { "Mercado Pago": "https://mpago.la/2AY5yWb", PayPal: "" },
  pro: { "Mercado Pago": "https://mpago.la/1UzTsMk", PayPal: "" },
};
document.querySelectorAll(".pagar").forEach(caja => {
  const nombre = PLANES[caja.dataset.plan].nombre;
  const enlaces = Object.entries(PAGOS[caja.dataset.plan]).filter(([, url]) => url);
  for (const [medio, url] of enlaces)
    caja.append(Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener", className: "btn", textContent: `Pagar con ${medio}` }));
  const pedirlo = Object.assign(document.createElement("a"), { href: "#contacto", className: "btn borde", textContent: enlaces.length ? "Ya pagué, activar" : `Quiero ${nombre}` });
  pedirlo.onclick = () => {
    $("c-mensaje").value = `${enlaces.length ? "Ya pagué" : "Quiero"} el plan ${nombre}. El correo de mi cuenta es: ${cuenta?.correo || ""}`;
    if (cuenta) $("c-correo").value = cuenta.correo;
  };
  caja.append(pedirlo);
});

// Suscripción mensual: si el servidor tiene la clave de Mercado Pago, reemplaza los enlaces fijos
const pagoApi = async cuerpo => {
  const r = await fetch("api/pago", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({ error: `El servidor falló (error ${r.status}).` }));
  if (!r.ok) throw new Error(j.error);
  return j;
};
fetch("api/pago").then(r => r.json()).then(r => {
  if (!r.activo) return;
  document.querySelectorAll(".pagar").forEach(caja => {
    const rotulo = Object.assign(document.createElement("label"), { textContent: "Correo de tu cuenta de Mercado Pago" });
    const correo = Object.assign(document.createElement("input"), { type: "email", autocomplete: "email" });
    rotulo.append(correo);
    const boton = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "Suscribirme con Mercado Pago" });
    const aviso = Object.assign(document.createElement("small"), { role: "status", textContent: `Se cobran $${caja.dataset.plan === "pro" ? "31.399" : "14.899"} pesos solos todos los meses. Podés darte de baja cuando quieras.` });
    boton.onclick = async () => {
      if (!cuenta) return abrirCuenta();
      correo.value ||= cuenta.correo;
      boton.disabled = true; aviso.textContent = "Abriendo Mercado Pago…";
      try { location.href = (await pagoApi({ accion: "pagar", plan: caja.dataset.plan, correoMp: correo.value.trim(), token })).ir; }
      catch (e) { aviso.textContent = e.message; boton.disabled = false; }
    };
    caja.replaceChildren(rotulo, boton, aviso);
  });
  // La baja tiene que ser tan fácil de encontrar como el alta
  const baja = Object.assign(document.createElement("button"), { type: "button", className: "enlace", textContent: "Dar de baja mi suscripción" });
  const estado = Object.assign(document.createElement("p"), { role: "status" });
  baja.onclick = async () => {
    if (!baja.dataset.seguro) { baja.dataset.seguro = 1; baja.textContent = "Tocá de nuevo para confirmar la baja"; return; }
    baja.disabled = true;
    try { estado.textContent = (await pagoApi({ accion: "baja", token })).bajas ? "Listo: no se te va a cobrar más. Tu plan sigue hasta que termine el mes pagado." : "No encontramos ninguna suscripción activa."; }
    catch (e) { estado.textContent = e.message; }
    delete baja.dataset.seguro; baja.textContent = "Dar de baja mi suscripción"; baja.disabled = false;
  };
  $("cu-dentro").append(baja, estado);
  const enlaceBaja = Object.assign(document.createElement("button"), { type: "button", className: "btn borde", textContent: "Botón de baja" });
  enlaceBaja.onclick = abrirCuenta;
  document.querySelector("#planes .wrap")?.append(enlaceBaja);
}).catch(() => {});
// Al volver de suscribirse se confirma en el momento, sin esperar el aviso de Mercado Pago
const vuelta = new URLSearchParams(location.search).get("preapproval_id");
if (/^[A-Za-z0-9]{1,64}$/.test(vuelta || "")) pagoApi({ accion: "verificar", id: vuelta }).then(async r => {
  if (!r.activado) return alert("Tu suscripción quedó registrada. El plan se activa solo cuando Mercado Pago confirma el primer cobro, que puede tardar hasta una hora.");
  await actualizarCuenta();
  history.replaceState(null, "", location.pathname);
  alert("¡Listo! Tu plan ya está activo.");
}).catch(() => alert("No pudimos confirmar el cobro en este momento. Si se aprobó, el plan se activa solo."));

// Consultas
const CONTACTO = { correo: "forjaa.webb@gmail.com", whatsapp: "" }; // whatsapp: solo números, con código de país
$("consulta").onsubmit = async e => {
  e.preventDefault();
  try { await cuentaApi({ accion: "consulta", correo: $("c-correo").value, mensaje: $("c-mensaje").value }); $("consulta").reset(); $("c-aviso").textContent = "Recibimos tu consulta. Te respondemos a tu correo."; }
  catch (err) { $("c-aviso").textContent = err.message; }
};
for (const [dato, url, rotulo] of [[CONTACTO.correo, "mailto:", "Correo"], [CONTACTO.whatsapp, "https://wa.me/", "WhatsApp"]]) {
  if (!dato) continue;
  const a = Object.assign(document.createElement("a"), { href: url + dato, textContent: `${rotulo}: ${dato}`, className: "btn borde" });
  $("c-directo").append(a, " ");
}

const pedir = async (cuerpo, aviso) => {
  for (let intento = 0; ; intento++) {
    const r = await fetch("api/generar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...cuerpo, modelo }) });
    const j = await r.json().catch(() => ({ error: `El servidor falló (error ${r.status}).` }));
    if (r.ok) { modelo = j.modelo || ""; return j; }
    if (![429, 500, 503, 504].includes(r.status) || intento === 2) throw new Error(j.error + (j.detalle ? ` Detalle: ${j.detalle}` : ""));
    aviso("Gemini está ocupado. Reintento en 40 segundos…");
    await new Promise(ok => setTimeout(ok, 40000));
  }
};
const pendientes = () => d.gen && (d.faltan > 0 || d.caps.some(c => !c.x.trim() && !cerrado(c)));
const rotuloGenerar = () => {
  $("generar").textContent = pendientes() ? "Continuar donde quedó" : "Generar mi producto completo";
  $("sumar").hidden = !PLANES[plan].sumar || pendientes() || !d.caps.some(c => c.x.trim());
};
const cuantos = (id, max) => Math.min(max, Math.max(1, Math.trunc(+$(id).value) || 1));
const calcularTamano = () => {
  const m = cuantos("nmod", PLANES[plan].mods), l = cuantos("nlec", plan === "gratis" ? 5 : 20), pedidos = Math.ceil(m / Math.min(10, Math.ceil(60 / l))) + m * Math.ceil(l / 2);
  const n = Math.max(3, m);
  $("calculo").textContent = plan === "gratis" ? `Vas a ver el índice de ${n} módulos y se escriben ${libres(n)}. El resto se completa con el plan Creador.` : `${m * l} partes en total.${pedidos > 20 ? " Es grande: puede tardar bastante; si se corta, se continúa donde quedó." : ""}`;
};
["nmod", "nlec"].forEach(id => $(id).addEventListener("input", calcularTamano));

const generar = async sumar => {
  const aviso = t => ($("aviso-ia").textContent = t);
  if (generando) return;
  if (!d.tema.trim()) { aviso("Primero escribí tu idea arriba."); return $("tema").focus(); }
  const seguir = sumar || pendientes();
  if (!cuenta) return abrirCuenta();
  if (!PLANES[plan].tipos.includes(d.tipo)) return aviso("Ese tipo de producto no está en tu plan.");
  if (sumar && !PLANES[plan].sumar) return aviso("Sumar módulos es parte del plan Pro.");
  if (!seguir && sinCupo()) return aviso(d.caps.some(cerrado) ? "Para escribir los módulos con candado, pasate al plan Creador. Mirá los planes más abajo." : "El plan Gratis incluye 1 sola creación. Mirá los planes más abajo.");
  if (!seguir && d.caps.some(c => c.x.trim()) && !pisar) { pisar = true; return aviso("Ya tenés texto escrito. Tocá de nuevo para reemplazarlo."); }
  pisar = false; generando = true; $("generar").disabled = $("sumar").disabled = true;
  if (!seguir) Object.assign(d, { caps: [], titulo: "", gen: true, faltan: Math.max(plan === "gratis" ? 3 : 1, cuantos("nmod", PLANES[plan].mods)), por: cuantos("nlec", plan === "gratis" ? 5 : 20), cierre: true });
  if (sumar) Object.assign(d, { caps: d.caps.filter(c => c.x.trim()), gen: true, faltan: cuantos("nmod", PLANES[plan].mods), por: cuantos("nlec", plan === "gratis" ? 5 : 20), cierre: false });
  const trabajo = d, comun = () => ({ token, tipo: trabajo.tipo, tema: trabajo.tema, publico: trabajo.publico, logro: trabajo.logro });
  const carpetas = () => [...new Set(d.caps.map(c => c.m || ""))];
  try {
    while (d.faltan > 0) {
      aviso(`Armando el índice: faltan ${d.faltan} módulos…`);
      const cantidad = Math.min(10, d.faltan, Math.ceil(60 / d.por));
      const g = await pedir({ ...comun(), cantidad, por: d.por, previos: carpetas().join("; "), cierre: d.cierre && cantidad === d.faltan }, aviso);
      if (d !== trabajo) return;
      const caps = g.modulos.flatMap(m => m.lecciones.map(l => ({ m: m.nombre, t: l.titulo, o: l.objetivo, x: "" })));
      if (!caps.length) throw new Error("Llegó un índice vacío. Probá de nuevo.");
      d.caps.push(...caps); d.faltan -= cantidad;
      d.titulo ||= g.titulo; d.publico ||= g.publico; d.logro ||= g.logro; d.extra ||= g.extra;
      pintar(); guardar();
    }
    const nombres = carpetas();
    let hallados = {};
    for (const [i, nombre] of nombres.entries()) {
      for (;;) {
        const partes = d.caps.filter(c => (c.m || "") === nombre && !c.x.trim() && !cerrado(c)).slice(0, 2);
        if (!partes.length) break;
        // Una búsqueda de videos por módulo, repartida entre sus lecciones
        if (d.tipo === "curso" && hallados.modulo !== nombre) hallados = { modulo: nombre, videos: await videosDe(`${nombre.replace(/^(m[oó]dulo|parte)\s*\d+\s*[:.\-]\s*/i, "")} ${d.tema}`) };
        aviso(`Escribiendo módulo ${i + 1} de ${nombres.length}: ${nombre}. No cierres la página.`);
        const indice = `${nombres.join("; ")}\nPartes de este módulo: ${d.caps.filter(c => (c.m || "") === nombre).map(c => c.t).join("; ")}`;
        const g = await pedir({ ...comun(), paso: "modulo", titulo: d.titulo, indice, nombre, lecciones: partes.map(c => ({ titulo: c.t, objetivo: c.o })) }, aviso);
        if (d !== trabajo) return;
        partes.forEach((c, k) => { const l = g.lecciones[k]; if (l) Object.assign(c, { x: l.contenido, e: l.ejercicio, min: String(l.minutos) }, d.tipo === "curso" ? sugerir(c) : null);
          const video = d.tipo === "curso" && hallados.videos[d.caps.filter(x => (x.m || "") === nombre).indexOf(c) % hallados.videos.length];
          if (video && c.v.includes("youtube.com/results")) Object.assign(c, { v: video.url, vt: video.titulo }); });
        if (partes.some(c => !c.x.trim())) throw new Error("Quedaron partes sin escribir.");
        capitulos(); previa(); guardar();
      }
    }
    const candados = new Set(d.caps.filter(cerrado).map(c => c.m)).size;
    d.gen = candados > 0; guardar(); capitulos(); ir(1);
    if (candados) aviso(`Listo: escribimos ${nombres.length - candados} de ${nombres.length} módulos. Los ${candados} con candado se completan con el plan Creador, sin empezar de nuevo.`);
    else aviso(`Listo: ${d.caps.length} partes y ${d.caps.reduce((t, c) => t + c.x.split(/\s+/).length, 0).toLocaleString("es-AR")} palabras. Revisalo antes de venderlo.`);
  } catch (e) { aviso(`${e.message} Lo que ya se escribió quedó guardado.`); }
  finally { generando = false; $("generar").disabled = $("sumar").disabled = false; aplicarPlan(); $("aviso-ia").scrollIntoView({ block: "nearest" }); actualizarCuenta(); }
};
$("generar").onclick = () => generar(false);
$("sumar").onclick = () => generar(true);
// Asesor
const preguntarAsesor = async duda => {
  if (!duda.trim()) return ($("respuesta").textContent = "Escribí tu pregunta.");
  $("preguntar").disabled = true; $("respuesta").textContent = "Pensando…";
  try {
    const r = await pedir({ paso: "consulta", token, pregunta: duda, tipo: d.tipo, tema: d.tema, publico: d.publico, precio: d.precio }, t => ($("respuesta").textContent = t));
    $("respuesta").textContent = r.respuesta;
  } catch (e) { $("respuesta").textContent = e.message; }
  $("preguntar").disabled = false;
};
$("preguntar").onclick = () => preguntarAsesor($("duda").value);
$("atajos").onclick = e => { if (e.target.dataset.duda) { $("duda").value = e.target.dataset.duda; preguntarAsesor(e.target.dataset.duda); } };
$("atajos").innerHTML = ["¿Mi idea se puede vender?", "¿Cuánto debería cobrar?", "¿Cómo consigo mis primeros 10 compradores?", "¿Qué publico esta semana?", "¿Cómo grabo mi primera lección?"].map(t => `<button type="button" data-duda="${t}">${t}</button>`).join("");
$("proponer").onclick = () => {
  if (!d.tema.trim()) { $("aviso-idea").textContent = "Primero escribí sobre qué es tu producto."; $("tema").focus(); return; }
  if (d.caps.some(c => c.x.trim())) { $("aviso-idea").textContent = "Ya tenés texto escrito, así que no lo reemplacé."; return ir(1); }
  d.caps = ESTRUCTURAS[d.tipo].flatMap(([m, partes]) => partes.map(t => ({ m, t, x: "" })));
  d.gen = false;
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
  doc.addImage(arte(), "JPEG", 0, 0, 210, 297, "tapa"); doc.setTextColor("#ffffff");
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
  escritos().forEach((x, i) => escribir(`${parte(x) || `${i + 1}. `}${x.t || "Sin título"}${cerrado(x) ? " (plan Creador)" : ""}`, 13, "normal", 9));
  let modulo = "";
  escritos().filter(x => !cerrado(x)).forEach(x => {
    if (x.m && x.m !== modulo) { modulo = x.m; doc.addPage(); doc.addImage(arte(), "JPEG", 0, 0, 210, 297, "tapa"); doc.setTextColor("#ffffff"); doc.setFont("helvetica", "bold"); doc.text(renglones(modulo, 30), 22, 140); }
    hoja(); doc.setFillColor(c); doc.rect(0, 0, 210, 9, "F"); escribir(parte(x) + (x.t || "Sin título"), 20, "bold", 10); y += 5;
    if (imagen(x.img)) {
      const p = doc.getImageProperties(x.img), k = Math.min(166 / p.width, 100 / p.height);
      doc.addImage(x.img, "JPEG", 22, y - 4, p.width * k, p.height * k); y += p.height * k + 6;
    }
    escribir(x.x, 12, "normal", 6.5);
    if (x.o) { y += 5; escribir("Objetivo: " + x.o, 12, "bold", 6.5); }
    if (x.e) { y += 5; escribir("Ejercicio: " + x.e, 12, "normal", 6.5); }
    // En el PDF los enlaces van como texto corto que se puede tocar
    const enlace = (rotulo, destino) => { y += 5; if (y > 270) hoja(); doc.setFontSize(12); doc.setFont("helvetica", "normal"); doc.setTextColor(c); doc.textWithLink(rotulo, 22, y, { url: destino }); doc.setTextColor("#151515"); y += 4; };
    if (url(x.v)) enlace(limpio(rotuloVideo(url(x.v), x.vt)).slice(0, 80) + " >", url(x.v));
    if (url(x.r)) enlace(rotuloRec(url(x.r)) + " >", url(x.r));
    else if (x.r) { y += 5; escribir("Recomendado: " + x.r, 12, "normal", 6.5); } });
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
    n.estilo = ESTILOS[j.estilo] ? +j.estilo : 0;
    n.hecho = [...new Set((Array.isArray(j.hecho) ? j.hecho : []).filter(i => Number.isInteger(i) && i >= 0 && i < PLAN.length))];
    n.caps = j.caps.map(c => Object.fromEntries(["m", "t", "o", "x", "e", "v", "vt", "r", "min", "g", "img"].map(k => [k, k === "img" ? imagen(texto(c?.[k])) : texto(c?.[k])])));
    d = n; guardar(); pintar(); elegir(d.tipo); ir(1);
  } catch { $("estado2").textContent = "Ese archivo no es una copia de Forja."; }
  e.target.value = "";
};
$("temas").innerHTML = ESCUELA.map(([t, parrafos, pasos, ejemplo, tarea], i) => `<details${i ? "" : " open"}><summary>${i + 1}. ${t}</summary>${parrafos.map(v => `<p>${v}</p>`).join("")}<h4>Paso a paso</h4><ol>${pasos.map(v => `<li>${v}</li>`).join("")}</ol><h4>Ejemplo</h4><p>${ejemplo}</p><h4>Tu tarea</h4><p>${tarea}</p></details>`).join("");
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
aplicarPlan();
actualizarCuenta();

// Avisa cuando un texto llega al largo máximo, en vez de cortarlo sin decir nada
["tema", "publico", "logro", "duda"].forEach(id => {
  const campo = $(id), aviso = Object.assign(document.createElement("small"), { role: "status" });
  campo.after(aviso);
  campo.addEventListener("input", () => (aviso.textContent = campo.value.length >= campo.maxLength ? `Llegaste al máximo de ${campo.maxLength} letras. Resumilo un poco.` : ""));
});
}
