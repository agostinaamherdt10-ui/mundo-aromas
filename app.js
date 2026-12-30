{
const $ = id => document.getElementById(id);
const N = window.NEGOCIO || {};
const tel = (N.whatsapp || "").replace(/\D/g, "");
const mail = (N.email || "").trim();

if (N.nombre) {
  document.querySelectorAll("[data-nombre]").forEach(e => (e.textContent = N.nombre));
}

const TALLES = [
  ["Emprendimiento", "Lo esencial en un solo lugar: pedidos, clientes, cobros y turnos, para usar desde el celular."],
  ["Pyme", "Se suman stock, compras, facturas, reportes y usuarios para el equipo, sobre la misma base."],
  ["Gran empresa", "Conexión con el ERP y otros sistemas, varias sedes, permisos por área, auditoría y tableros de gestión."],
];

// [nombre, columna, fila desde abajo, dibujo]
const PIEZAS = [
  ["Pedidos", 0, 1, "M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 12h6"],
  ["Clientes", 1, 1, "M12 4a4 4 0 1 0 .1 0M4 21c1-9 15-9 16 0"],
  ["Cobros", 0, 0, "M2 6h20v12H2zM2 10h20M6 15h4"],
  ["Turnos", 1, 0, "M3 5h18v16H3zM3 10h18M8 2v5M16 2v5M8 15h3"],
  ["Stock", 0, 2, "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"],
  ["Facturas", 1, 2, "M6 2h9l4 4v16H6zM15 2v5h4M9 12h7M9 16h7"],
  ["Reportes", 2, 2, "M3 21h18M6 21v-7M12 21V5M18 21V10"],
  ["Equipo", 2, 1, "M8 5a3 3 0 1 0 .1 0M16 5a3 3 0 1 0 .1 0M2 20c0-8 12-8 12 0M15 14c4-1 7 2 7 6"],
  ["Compras", 2, 0, "M2 3h3l3 12h11l2-9H6M9 20h.1M17 20h.1"],
  ["ERP", 0, 3, "M12 3a3 3 0 1 0 .1 0M5 15a3 3 0 1 0 .1 0M19 15a3 3 0 1 0 .1 0M10 9l-4 6M14 9l4 6M8 18h8"],
  ["Sedes", 1, 3, "M12 22c-9-10-8-19 0-20 8 1 9 10 0 20M12 7a2 2 0 1 0 .1 0"],
  ["Permisos", 2, 3, "M5 11h14v10H5zM8 11V7c0-6 8-6 8 0v4M12 15v2"],
  ["Auditoría", 3, 3, "M10 3a7 7 0 1 0 .1 0M15 15l6 6M7 10l2 2 4-4"],
  ["Tableros", 3, 2, "M3 3h8v11H3zM14 3h7v6h-7zM14 12h7v9h-7zM3 17h8v4H3z"],
  ["API", 3, 1, "M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"],
  ["Logística", 3, 0, "M2 6h12v11H2zM14 10h5l3 4v3h-8M6 17a2 2 0 1 0 .1 0M18 17a2 2 0 1 0 .1 0"],
];
const anillo = p => Math.max(1, p[1], p[2]) - 1;

$("molde").innerHTML =
  [4, 3, 2].map(n => `<div class="linea" data-n="${n - 2}" style="width:${n * 25}%;height:${n * 25}%"></div>`).join("") +
  PIEZAS.map(p => `<div class="pieza a${anillo(p)}" data-n="${anillo(p)}" style="left:${p[1] * 25}%;bottom:${p[2] * 25}%"><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p[3]}"/></svg><span>${p[0]}</span></div></div>`).join("");
$("marcas").innerHTML = TALLES.map((t, i) => `<button type="button" data-i="${i}">${t[0]}</button>`).join("");

const elegir = i => {
  const [nombre, texto] = TALLES[i];
  $("talle").value = i;
  $("talle").setAttribute("aria-valuetext", nombre);
  $("f-talle").selectedIndex = i;
  $("t-nombre").textContent = nombre;
  $("t-texto").textContent = texto;
  $("molde").setAttribute("aria-label", "Módulos: " + PIEZAS.filter(p => anillo(p) <= i).map(p => p[0]).join(", "));
  document.querySelectorAll(".linea").forEach(e => e.classList.toggle("on", +e.dataset.n === i));
  document.querySelectorAll(".pieza").forEach(e => e.classList.toggle("off", +e.dataset.n > i));
  document.querySelectorAll("#marcas button").forEach((b, j) => b.setAttribute("aria-pressed", j === i));
};
$("talle").addEventListener("input", e => elegir(+e.target.value));
$("f-talle").addEventListener("change", e => elegir(e.target.selectedIndex));
$("marcas").addEventListener("click", e => e.target.dataset.i && elegir(+e.target.dataset.i));
document.querySelectorAll("[data-talle]").forEach(a => a.addEventListener("click", () => { elegir(+a.dataset.talle); guardar(); }));

$("casos").innerHTML = [
  ["Los pedidos llegan por mensaje y se pierden", "Sistema de pedidos con estado, cliente y entrega, conectado a la tienda o al catálogo."],
  ["Nunca se sabe cuánto stock hay", "Control de inventario con alertas de reposición, por depósito o por sucursal."],
  ["La agenda se maneja a mano", "Turnos online con recordatorios, disponibilidad por persona y registro de asistencia."],
  ["Hay que cargar lo mismo en tres programas", "Integración entre sistemas para que cada dato se ingrese una sola vez."],
  ["El informe mensual lleva días", "Tableros que se actualizan solos, con ventas, costos y resultados por área."],
  ["Las aprobaciones se traban en el correo", "Flujos internos con responsables, vencimientos y registro de cada decisión."],
].map(c => `<li><q>${c[0]}</q><p>${c[1]}</p></li>`).join("");

// Contacto: solo se muestran los canales cargados en config.js
const botones = [];
if (tel) botones.push(["wa", "Enviar por WhatsApp"]);
if (mail) botones.push(["mail", "Enviar por correo"]);
botones.push(["copiar", "Copiar consulta"]);
$("envios").innerHTML = botones.map((b, i) => `<button class="btn${i ? " dark" : ""}" value="${b[0]}">${b[1]}</button>`).join("");
const directo = (href, texto) => {
  const li = document.createElement("li"), a = document.createElement("a");
  a.href = href; a.textContent = texto; li.append(a); $("directo").append(li);
};
if (tel) directo("https://wa.me/" + tel, "WhatsApp +" + tel);
if (mail) directo("mailto:" + mail, mail);

$("form").addEventListener("submit", async e => {
  e.preventDefault();
  const negocio = $("f-negocio").value.trim();
  const texto = `Hola, soy ${$("f-nombre").value.trim()}${negocio ? ` de ${negocio}` : ""} (${$("f-talle").value}).\nNecesito resolver: ${$("f-mensaje").value.trim()}`;
  const canal = e.submitter?.value || botones[0][0];
  if (canal === "wa") {
    location.href = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  } else if (canal === "mail") {
    location.href = `mailto:${mail}?subject=${encodeURIComponent("Consulta por software a medida")}&body=${encodeURIComponent(texto)}`;
  } else {
    try {
      await navigator.clipboard.writeText(texto);
      $("estado").textContent = "Consulta copiada. Todavía no se envió: falta pegarla en un mensaje.";
    } catch {
      $("estado").textContent = "No se pudo copiar automáticamente. Este es el texto:\n" + texto;
    }
  }
});

// Borrador: conserva lo escrito si la página se recarga
const CAMPOS = ["f-nombre", "f-negocio", "f-mensaje"];
const guardar = () => {
  try { sessionStorage.setItem("consulta", JSON.stringify([$("f-talle").selectedIndex, ...CAMPOS.map(c => $(c).value)])); } catch {}
};
let previo = null;
try { previo = JSON.parse(sessionStorage.getItem("consulta")); } catch {}
if (previo) CAMPOS.forEach((c, i) => ($(c).value = previo[i + 1] || ""));
elegir(previo ? previo[0] : 1);
document.addEventListener("input", guardar);
$("marcas").addEventListener("click", guardar);
}
