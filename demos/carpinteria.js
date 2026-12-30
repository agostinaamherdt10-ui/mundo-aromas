// Carpintería: optimizador de corte de placas (guillotina) con presupuesto
{
const { esc, num, pesos, alMedir } = U;
const PLACA = [2750, 1830], SIERRA = 4;
const TONOS = ["#9c3608", "#f2b48e", "#5e2006", "#e58a55", "#fbe0cf", "#c65a22", "#7d4a2f", "#f0cdb8"];
const CLAROS = new Set([1, 3, 4, 7]);

// Prueba varios órdenes y criterios de acomodo y se queda con el que usa menos placas
const ORDENES = [
  (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h,
  (a, b) => b.w * b.h - a.w * a.h,
  (a, b) => b.h - a.h || b.w - a.w,
  (a, b) => b.w - a.w || b.h - a.h,
];
function optimizar(piezas, girar) {
  let mejor = null, puntaje = Infinity;
  for (const orden of ORDENES) for (const giro of girar ? [false, true] : [false]) for (const invertir of [false, true]) {
    const r = acomodar(piezas, giro, orden, invertir);
    const fuera = piezas.reduce((s, p) => s + p.n, 0) - r.placas.reduce((s, pl) => s + pl.puestas.length, 0);
    // Primero que entre todo, después menos placas y, a igualdad, la última más vacía (mejor retazo)
    const ultima = r.placas.at(-1)?.puestas.reduce((s, p) => s + p.w * p.h, 0) || 0;
    const valor = fuera * 1e12 + r.placas.length * 1e9 + ultima / 100;
    if (valor < puntaje) { puntaje = valor; mejor = r; }
  }
  return mejor;
}

// Ubica cada pieza en el hueco donde menos sobra y parte el resto con cortes rectos
function acomodar(piezas, girar, orden, invertir) {
  const placas = [], afuera = [];
  const cola = piezas.flatMap((p, tipo) => Array.from({ length: p.n }, () => ({ ...p, tipo })))
    .sort(orden);
  const buscar = p => {
    let mejor = null;
    placas.forEach(pl => pl.libres.forEach((r, i) => {
      for (const [w, h] of girar ? [[p.w, p.h], [p.h, p.w]] : [[p.w, p.h]]) {
        if (w > r.w || h > r.h) continue;
        const sobra = Math.min(r.w - w, r.h - h);
        if (!mejor || sobra < mejor.sobra) mejor = { pl, i, r, w, h, sobra };
      }
    }));
    return mejor;
  };
  for (const p of cola) {
    let m = buscar(p);
    if (!m) {
      const nueva = { libres: [{ x: 0, y: 0, w: PLACA[0], h: PLACA[1] }], puestas: [] };
      placas.push(nueva);
      m = buscar(p);
      if (!m) { placas.pop(); afuera.push(p.nombre); continue; }
    }
    const { pl, i, r, w, h } = m, dw = r.w - w - SIERRA, dh = r.h - h - SIERRA;
    pl.puestas.push({ x: r.x, y: r.y, w, h, tipo: p.tipo, nombre: p.nombre });
    pl.libres.splice(i, 1);
    const alto = dw > dh !== invertir;
    if (dw > 0) pl.libres.push({ x: r.x + w + SIERRA, y: r.y, w: dw, h: alto ? r.h : h });
    if (dh > 0) pl.libres.push({ x: r.x, y: r.y + h + SIERRA, w: alto ? w : r.w, h: dh });
  }
  return { placas, afuera: [...new Set(afuera)] };
}

DEMOS.carpinteria = {
  titulo: "Carpintería",
  app: "Corte y presupuesto",
  detras: "Probá cambiar una medida: el sistema vuelve a acomodar todas las piezas, descuenta el ancho de la sierra y actualiza el presupuesto en el momento.",
  iniciar(el) {
    let piezas = [
      ["Lateral", 2400, 580, 2], ["Puerta", 2380, 445, 4], ["Techo y base", 1764, 580, 2],
      ["Estante", 880, 560, 5], ["Frente de cajón", 440, 200, 6], ["Zócalo", 1800, 100, 1],
    ].map(([nombre, w, h, n]) => ({ nombre, w, h, n }));
    el.innerHTML = `<div class="lado"><h3>Placard de 1,80 m</h3>
      <div class="fila"><label>Pieza</label><label>Largo</label><label>Ancho</label><label>Cant.</label></div>
      <div id="c-filas"></div><button class="btn linea" id="c-mas" type="button">Agregar pieza</button>
      <label class="sw"><input type="checkbox" id="c-girar">Permitir girar piezas (sin veta)</label>
      <div class="cuatro">
        <div><label for="c-placa">Precio por placa</label><input id="c-placa" type="number" min="0" value="95000"></div>
        <div><label for="c-canto">Tapacanto por metro</label><input id="c-canto" type="number" min="0" value="900"></div>
        <div><label for="c-mano">Mano de obra</label><input id="c-mano" type="number" min="0" value="420000"></div>
        <div><label for="c-margen">Margen %</label><input id="c-margen" type="number" min="0" value="25"></div>
      </div></div>
      <div><div class="kpis" id="c-kpis"></div><div id="c-aviso"></div><div class="placas" id="c-placas"></div><div class="sum" id="c-sum"></div></div>`;
    const q = s => el.querySelector(s), val = s => Math.max(0, +q(s).value || 0);
    const filas = () => {
      q("#c-filas").innerHTML = piezas.map((p, i) => `<div class="fila" data-i="${i}">
        <input data-k="nombre" aria-label="Nombre de la pieza ${i + 1}" value="${esc(p.nombre)}">
        ${[["w", "Largo en milímetros"], ["h", "Ancho en milímetros"], ["n", "Cantidad"]].map(([k, t]) => `<input data-k="${k}" type="number" min="0" aria-label="${t}, pieza ${i + 1}" value="${p[k]}">`).join("")}
        <button class="x" type="button" aria-label="Quitar pieza ${i + 1}">×</button></div>`).join("");
    };
    const calcular = () => {
      const validas = piezas.map(p => ({ ...p, n: p.w > 0 && p.h > 0 ? Math.min(60, Math.floor(p.n)) : 0 }));
      const { placas, afuera } = optimizar(validas, q("#c-girar").checked);
      const usado = placas.reduce((s, pl) => s + pl.puestas.reduce((a, p) => a + p.w * p.h, 0), 0);
      const canto = placas.reduce((s, pl) => s + pl.puestas.reduce((a, p) => a + 2 * (p.w + p.h), 0), 0) / 1000;
      const cant = placas.reduce((s, pl) => s + pl.puestas.length, 0);
      const mat = placas.length * val("#c-placa"), cc = canto * val("#c-canto"), mano = val("#c-mano");
      const margen = (mat + cc + mano) * val("#c-margen") / 100, total = mat + cc + mano + margen;
      const apro = placas.length ? usado / (placas.length * PLACA[0] * PLACA[1]) * 100 : 0;
      q("#c-kpis").innerHTML = [["Placas", placas.length], ["Aprovechamiento", num(apro) + " %"], ["Piezas", cant], ["Presupuesto", pesos(total)]]
        .map(k => `<div>${k[0]}<b>${k[1]}</b></div>`).join("");
      q("#c-aviso").innerHTML = afuera.length ? `<p class="aviso">No entran en la placa: ${afuera.map(esc).join(", ")}. ${q("#c-girar").checked ? "Hay que dividirlas." : "Probá permitir el giro o dividirlas."}</p>` : "";
      const ancho = q("#c-placas").clientWidth / (innerWidth > 720 ? 2 : 1);
      q("#c-placas").innerHTML = placas.map((pl, i) => `<figure><div class="placa">${pl.puestas.map(p => {
        const pw = p.w / PLACA[0] * ancho, ph = p.h / PLACA[1] * ancho * .665, t = p.tipo % 8;
        const cabe = ph > 21 && pw > p.nombre.length * 7.2 + 12;
        const parado = !cabe && pw > 21 && ph > p.nombre.length * 7.2 + 12;
        return `<i title="${esc(p.nombre)} ${p.w} × ${p.h} mm" style="left:${p.x / PLACA[0] * 100}%;top:${p.y / PLACA[1] * 100}%;width:${p.w / PLACA[0] * 100}%;height:${p.h / PLACA[1] * 100}%;background:${TONOS[t]};color:${CLAROS.has(t) ? "#111315" : "#fff"}${parado ? ";writing-mode:vertical-rl" : ""}">${cabe || parado ? esc(p.nombre) : ""}</i>`;
      }).join("")}</div><figcaption>Placa ${i + 1}, 2750 × 1830 mm</figcaption></figure>`).join("");
      q("#c-sum").innerHTML = [["Placas", mat], [`Tapacanto, ${num(canto)} m`, cc], ["Mano de obra", mano], ["Margen", margen]]
        .map(f => `<div><span>${f[0]}</span><span>${pesos(f[1])}</span></div>`).join("") + `<div class="tot"><span>Total</span><span>${pesos(total)}</span></div>`;
    };
    el.addEventListener("input", e => {
      const k = e.target.dataset.k;
      if (k) piezas[e.target.closest(".fila").dataset.i][k] = k === "nombre" ? e.target.value : +e.target.value || 0;
      calcular();
    });
    el.addEventListener("click", e => {
      if (e.target.matches(".x")) piezas.splice(e.target.closest(".fila").dataset.i, 1);
      else if (e.target.id === "c-mas") piezas.push({ nombre: "Pieza nueva", w: 600, h: 400, n: 1 });
      else return;
      filas(); calcular();
    });
    filas();
    alMedir(q("#c-placas"), calcular);
  },
};
}
