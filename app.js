{
const $ = id => document.getElementById(id), { esc, copiar } = U;
const N = window.NEGOCIO || {}, tel = (N.whatsapp || "").replace(/\D/g, ""), mail = (N.email || "").trim();
if (N.nombre) document.querySelectorAll("[data-nombre]").forEach(e => (e.textContent = N.nombre));

// Sistemas de muestra. Cada uno tiene enlace directo: #carpinteria, #veterinaria, #kiosco, #empresa
const claves = Object.keys(DEMOS);
$("tabs").innerHTML = claves.map(k => `<button type="button" data-k="${k}">${DEMOS[k].titulo}</button>`).join("");
const mostrar = k => {
  document.body.dataset.rubro = k;
  claves.forEach(c => ($("d-" + c).hidden = c !== k));
  document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
  $("app-nombre").textContent = DEMOS[k].app;
  $("detras").textContent = DEMOS[k].detras;
};
claves.forEach(k => DEMOS[k].iniciar($("d-" + k)));
$("tabs").addEventListener("click", e => e.target.dataset.k && mostrar(e.target.dataset.k));
const porHash = () => { const k = location.hash.slice(1); if (DEMOS[k]) mostrar(k); };
mostrar(claves[0]); porHash();
addEventListener("hashchange", porHash);

// [rubro, palabras de búsqueda, sistema, capacidades]
const RUBROS = [
  ["Taller mecánico", "auto moto gomeria chapista", "Gestión integral por vehículo", ["Historial por patente, con fotos, repuestos y garantías", "Presupuesto que el cliente aprueba desde el teléfono", "Aviso de próximo service calculado por kilómetros y uso"]],
  ["Restaurante", "bar cafeteria comida pizzeria panaderia rotiseria", "Salón, cocina y costos conectados", ["Comandas que llegan a cada sector en el orden correcto", "Costo real de cada plato según la última compra", "Producción sugerida por día, reservas y ventas anteriores"]],
  ["Clínica", "medico salud consultorio odontologo dentista hospital psicologo", "Atención y agenda médica", ["Agenda por profesional, consultorio y equipo", "Historia clínica con permisos y registro de accesos", "Autorizaciones y liquidación a coberturas"]],
  ["Constructora", "obra arquitecto construccion albañil electricista plomero", "Control de obra", ["Avance físico contra presupuesto, por rubro", "Certificados, acopios y subcontratistas", "Parte diario desde la obra, incluso sin señal"]],
  ["Inmobiliaria", "alquiler propiedades", "Administración de propiedades", ["Contratos con actualización automática por índice", "Liquidaciones a propietarios y reclamos con seguimiento", "Cruce de búsquedas con propiedades disponibles"]],
  ["Fábrica", "industria metalurgica produccion textil imprenta", "Planificación de la producción", ["Secuencia de órdenes según máquina, material y entrega", "Trazabilidad de lote, de la materia prima al cliente", "Paradas, desperdicio y rendimiento por línea"]],
  ["Agro", "campo ganaderia agricultura vivero", "Gestión de campo", ["Labores, insumos y costos por lote", "Trazabilidad de hacienda y sanidad", "Margen por campaña con escenarios de rinde y precio"]],
  ["Logística", "transporte flete envios camion mensajeria", "Rutas y entregas", ["Recorridos optimizados por ventana horaria y capacidad", "Prueba de entrega con firma, foto y ubicación", "Costo y rentabilidad por viaje"]],
  ["Hotel", "turismo cabañas hospedaje", "Operación hotelera", ["Disponibilidad sincronizada entre canales de reserva", "Tarifa sugerida por ocupación y temporada", "Limpieza y mantenimiento coordinados con cada salida"]],
  ["Indumentaria", "ropa moda zapateria tienda local", "Venta en todos los canales", ["Stock único por talle, color y sucursal", "Cambios entre tienda física y online", "Reposición y liquidación según velocidad de venta"]],
  ["Estudio jurídico", "abogado escribania legal", "Gestión de expedientes", ["Plazos calculados con días hábiles y feriados", "Escritos generados desde los datos del caso", "Horas, gastos y honorarios por cliente"]],
  ["Estudio contable", "contador impuestos", "Producción contable", ["Vencimientos por cliente y responsable", "Conciliación bancaria con reglas propias", "Portal para recibir documentación y seguir pendientes"]],
  ["Gimnasio", "deporte club pilates yoga cancha", "Socios y rendimiento", ["Acceso automático según cuota y cupo", "Rutinas con progreso por ejercicio", "Alerta temprana de socios que dejan de venir"]],
  ["Peluquería", "estetica barberia belleza spa uñas", "Agenda y fidelización", ["Turnos que combinan profesional, sillón y duración", "Ficha con fórmulas, fotos y preferencias", "Comisiones calculadas por servicio y producto"]],
  ["Educación", "escuela colegio instituto academia universidad", "Gestión académica", ["Inscripción, correlatividades y cupos", "Armado de horarios sin superposiciones", "Seguimiento de asistencia y riesgo de abandono"]],
  ["Farmacia", "drogueria perfumeria", "Mostrador y abastecimiento", ["Control de lotes y vencimientos", "Validación de recetas y coberturas", "Compra sugerida entre droguerías por precio y entrega"]],
];
const limpio = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
let rubro = 0;
const pintarRubros = () => {
  const texto = $("b-rubro").value.trim(), f = limpio(texto);
  const van = RUBROS.map((r, i) => i).filter(i => limpio(RUBROS[i][0] + " " + RUBROS[i][1]).includes(f));
  const demo = f.length > 2 && claves.find(k => limpio(DEMOS[k].titulo + { carpinteria: " carpintero muebles", veterinaria: " veterinario mascotas", kiosco: " kiosquito almacen despensa", empresa: " multinacional corporacion" }[k]).includes(f));
  if (van.length && !van.includes(rubro)) rubro = van[0];
  $("lista").innerHTML = van.map(i => `<button type="button" data-i="${i}" aria-pressed="${!demo && i === rubro}">${RUBROS[i][0]}</button>`).join("");
  if (demo) $("ficha").innerHTML = `<span>${DEMOS[demo].titulo}</span><h3>Este ya lo podés usar</h3><p>${DEMOS[demo].detras}</p><a class="btn" href="#inicio" data-demo="${demo}">Abrir el sistema</a>`;
  else if (van.length) { const r = RUBROS[rubro]; $("ficha").innerHTML = `<span>${r[0]}</span><h3>${r[2]}</h3><ul>${r[3].map(c => `<li>${c}</li>`).join("")}</ul><a class="btn" href="#contacto" data-rubro="${r[0]}">Consultar por este sistema</a>`; }
  else $("ficha").innerHTML = `<span>${esc(texto)}</span><h3>Lo diseñamos desde cero</h3><p>No partimos de una plantilla: primero entendemos cómo funciona la actividad y dónde se pierde tiempo o dinero. Contanos lo tuyo.</p><a class="btn" href="#contacto" data-rubro="${esc(texto)}">Consultar por mi rubro</a>`;
};
$("b-rubro").addEventListener("input", pintarRubros);
$("lista").addEventListener("click", e => { if (e.target.dataset.i) { rubro = +e.target.dataset.i; pintarRubros(); } });
$("ficha").addEventListener("click", e => {
  const d = e.target.dataset;
  if (d.demo) mostrar(d.demo);
  if (d.rubro) { $("f-rubro").value = d.rubro; guardar(); }
});
pintarRubros();

// Contacto: solo aparecen los canales cargados en config.js
const botones = [...(tel ? [["wa", "Enviar por WhatsApp"]] : []), ...(mail ? [["mail", "Enviar por correo"]] : []), ["copiar", "Copiar consulta"]];
$("envios").innerHTML = botones.map((b, i) => `<button class="btn${i ? " linea" : ""}" value="${b[0]}">${b[1]}</button>`).join("");
const directo = (href, texto) => { const li = document.createElement("li"), a = document.createElement("a"); a.href = href; a.textContent = texto; li.append(a); $("directo").append(li); };
if (tel) directo("https://wa.me/" + tel, "WhatsApp +" + tel);
if (mail) directo("mailto:" + mail, mail);
$("form").addEventListener("submit", e => {
  e.preventDefault();
  const texto = `Hola, soy ${$("f-nombre").value.trim()}.\nRubro: ${$("f-rubro").value.trim()} (${$("f-escala").value})\nQuiero resolver: ${$("f-mensaje").value.trim()}`;
  const canal = e.submitter?.value || botones[0][0];
  if (canal === "wa") location.href = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  else if (canal === "mail") location.href = `mailto:${mail}?subject=${encodeURIComponent("Consulta por software a medida")}&body=${encodeURIComponent(texto)}`;
  else copiar(texto, $("estado"));
});

// Borrador: conserva lo escrito si la página se recarga
const CAMPOS = ["f-nombre", "f-rubro", "f-escala", "f-mensaje"];
const guardar = () => { try { sessionStorage.setItem("borrador", JSON.stringify(CAMPOS.map(c => $(c).value))); } catch {} };
try { JSON.parse(sessionStorage.getItem("borrador"))?.forEach((v, i) => v && ($(CAMPOS[i]).value = v)); } catch {}
$("form").addEventListener("input", guardar);
}
