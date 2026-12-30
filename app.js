{
const $ = id => document.getElementById(id);
const N = window.NEGOCIO || {}, tel = (N.whatsapp || "").replace(/\D/g, ""), mail = (N.email || "").trim();
if (N.nombre) document.querySelectorAll("[data-nombre]").forEach(e => (e.textContent = N.nombre));
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

const cosas = ["Páginas web", "Tiendas online", "Sistemas de gestión", "Turnos y reservas", "Paneles de control", "Integraciones"];
$("cinta").innerHTML = [...cosas, ...cosas].map(c => `<span>${c}</span>`).join("");

$("lista-servicios").innerHTML = [
  ["Página web", "Tu carta de presentación: quién sos, qué ofrecés y cómo contactarte."],
  ["Tienda online", "Catálogo, carrito y cobros para vender a cualquier hora."],
  ["Turnos y reservas", "Tus clientes eligen día y horario sin llamar ni esperar respuesta."],
  ["Sistema de gestión", "Stock, ventas, clientes y cuentas ordenados en un solo lugar."],
  ["Software a medida", "Cuando ningún programa hace lo que necesitás, lo creamos."],
].map(s => `<li class="sube"><h3>${s[0]}</h3><p>${s[1]}</p></li>`).join("");

// Planes: [clave, nombre, para quién, incluye, destacado]
const PLANES = [
  ["presencia", "Presencia", "Para quien quiere que lo encuentren y le escriban.", ["Página de una sola vista", "Diseño propio adaptado a celular", "Botones de contacto y mapa", "Publicación en internet"]],
  ["tienda", "Tienda", "Para vender productos o tomar turnos por internet.", ["Todo lo de Presencia", "Catálogo o agenda online", "Cobros en línea", "Panel para cargar tus cambios"], true],
  ["sistema", "Sistema", "Para ordenar el trabajo diario de un negocio.", ["Software según tus procesos", "Usuarios y permisos", "Reportes y tableros", "Capacitación de uso"]],
  ["corporativo", "Corporativo", "Para empresas con varias áreas, sedes o sistemas.", ["Alcance definido en conjunto", "Conexión con sistemas actuales", "Implementación por etapas", "Soporte acordado por contrato"]],
];
$("grilla").innerHTML = PLANES.map(([k, n, para, inc, top], i) => `<article class="plan sube${top ? " destacado" : ""}" style="--d:${i * 0.1}s">
  ${top ? '<span class="marca">Para empezar a vender</span>' : ""}<h3>${n}</h3><p class="ideal">${para}</p><p class="precio" data-precio="${k}"></p>
  <ul>${inc.map(x => `<li>${x}</li>`).join("")}</ul><a class="btn" href="#contacto" data-plan="${n}">Elegir ${n}</a></article>`).join("");
document.querySelectorAll("[data-precio]").forEach(e => (e.textContent = N.precios?.[e.dataset.precio] || "A presupuestar"));
$("f-plan").innerHTML = ["Todavía no sé", ...PLANES.map(p => p[1])].map(p => `<option>${p}</option>`).join("");

// Aparición al bajar
if (!quieto && "IntersectionObserver" in window) {
  document.documentElement.classList.add("anima");
  const ver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visto"); ver.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll(".sube").forEach(e => ver.observe(e));
}

// Recorrido y barra de progreso. En pantallas muy bajas o sin animación se muestra todo terminado
const armado = $("armado"), demo = $("nav-demo"), pasos = [...$("pasos").children];
const fijar = () => !quieto && innerHeight >= 620;
const mover = () => {
  const total = document.documentElement.scrollHeight - innerHeight;
  $("progreso").style.transform = `scaleX(${total > 0 ? scrollY / total : 0})`;
  const fijo = fijar();
  document.documentElement.classList.toggle("fijo", fijo);
  const r = armado.getBoundingClientRect();
  const avance = Math.min(0.999, Math.max(0, (68 - r.top) / Math.max(1, r.height - innerHeight + 68)));
  const p = fijo ? Math.floor(avance * 5) : 4;
  demo.dataset.paso = p;
  pasos.forEach((li, i) => li.classList.toggle("on", i === p));
};
addEventListener("scroll", mover, { passive: true });
addEventListener("resize", mover);
mover();

// Contacto: solo aparecen los canales cargados en config.js
const botones = [...(tel ? [["wa", "Enviar por WhatsApp"]] : []), ...(mail ? [["mail", "Enviar por correo"]] : []), ["copiar", "Copiar consulta"]];
$("envios").innerHTML = botones.map((b, i) => `<button class="btn${i ? " borde" : ""}" value="${b[0]}">${b[1]}</button>`).join("");
const directo = (href, texto) => { const li = document.createElement("li"), a = document.createElement("a"); a.href = href; a.textContent = texto; li.append(a); $("directo").append(li); };
if (tel) directo("https://wa.me/" + tel, "WhatsApp +" + tel);
if (mail) directo("mailto:" + mail, mail);
$("form").addEventListener("submit", async e => {
  e.preventDefault();
  const negocio = $("f-negocio").value.trim();
  const texto = `Hola ${N.nombre || "Plim"}, soy ${$("f-nombre").value.trim()}${negocio ? ` de ${negocio}` : ""}.\nPlan: ${$("f-plan").value}\nNecesito: ${$("f-mensaje").value.trim()}`;
  const canal = e.submitter?.value || botones[0][0];
  if (canal === "wa") location.href = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  else if (canal === "mail") location.href = `mailto:${mail}?subject=${encodeURIComponent("Consulta por mi web")}&body=${encodeURIComponent(texto)}`;
  else {
    try { await navigator.clipboard.writeText(texto); $("estado").textContent = "Consulta copiada. Todavía no se envió: falta pegarla en un mensaje."; }
    catch { $("estado").textContent = "Copiá este texto:\n" + texto; }
  }
});

// Borrador: conserva lo escrito si la página se recarga
const CAMPOS = ["f-nombre", "f-negocio", "f-plan", "f-mensaje"];
const guardar = () => { try { sessionStorage.setItem("borrador", JSON.stringify(CAMPOS.map(c => $(c).value))); } catch {} };
try { JSON.parse(sessionStorage.getItem("borrador"))?.forEach((v, i) => v && ($(CAMPOS[i]).value = v)); } catch {}
$("form").addEventListener("input", guardar);
document.querySelectorAll("[data-plan]").forEach(a => a.addEventListener("click", () => { $("f-plan").value = a.dataset.plan; guardar(); }));
}
