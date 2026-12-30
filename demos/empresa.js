// Gran empresa: plan de distribución de costo mínimo, con simulación, aprobación por rol y auditoría
{
const { num, alMedir } = U;
const CENTROS = [["Pilar", 520], ["Córdoba", 380], ["Rosario", 300]];
const DESTINOS = [["AMBA", 380], ["Centro", 190], ["Litoral", 150], ["Cuyo", 120], ["NOA", 110], ["Patagonia", 90]];
// Costo por pallet, en miles de pesos
const COSTO = [[14, 46, 40, 62, 84, 78], [44, 12, 38, 34, 46, 88], [26, 30, 18, 52, 66, 92]];
const COLOR = ["#1536c4", "#7f97f5", "#0a1a5c"];

// Flujo de costo mínimo por caminos sucesivos: el resultado es el óptimo, no una aproximación
function planificar(cap, dem) {
  const n = cap.length, m = dem.length, F = n + m, T = F + 1, N = T + 1;
  const c = Array.from({ length: N }, () => Array(N).fill(0)), w = Array.from({ length: N }, () => Array(N).fill(0));
  cap.forEach((v, i) => { c[F][i] = v; dem.forEach((_, j) => { c[i][n + j] = Infinity; w[i][n + j] = COSTO[i][j]; w[n + j][i] = -COSTO[i][j]; }); });
  dem.forEach((v, j) => (c[n + j][T] = v));
  for (;;) {
    const d = Array(N).fill(Infinity), prev = [];
    d[F] = 0;
    for (let k = 0; k < N; k++) for (let u = 0; u < N; u++) for (let v = 0; v < N; v++)
      if (c[u][v] > 0 && d[u] + w[u][v] < d[v]) { d[v] = d[u] + w[u][v]; prev[v] = u; }
    if (d[T] === Infinity) break;
    let paso = Infinity;
    for (let v = T; v !== F; v = prev[v]) paso = Math.min(paso, c[prev[v]][v]);
    for (let v = T; v !== F; v = prev[v]) { c[prev[v]][v] -= paso; c[v][prev[v]] += paso; }
  }
  const x = cap.map((_, i) => dem.map((_, j) => c[n + j][i]));
  const enviado = x.flat().reduce((a, b) => a + b, 0), pedido = dem.reduce((a, b) => a + b, 0);
  return { x, enviado, pedido, costo: x.reduce((s, f, i) => s + f.reduce((a, v, j) => a + v * COSTO[i][j], 0), 0) };
}
const base = planificar(CENTROS.map(c => c[1]), DESTINOS.map(d => d[1]));

DEMOS.empresa = {
  titulo: "Gran empresa",
  app: "Red de distribución",
  detras: "Cerrá un centro o subí la demanda. El sistema calcula el plan de menor costo entre todas las combinaciones posibles, define quién puede aprobarlo y registra la decisión.",
  iniciar(el) {
    let plan, cap, dem, log = [];
    el.innerHTML = `<div><div class="kpis" id="e-kpis"></div><div id="e-aviso"></div><svg id="e-red" height="440" role="img" aria-label="Flujo de pallets de cada centro a cada región"></svg></div>
      <div class="lado"><h3>Simular un escenario</h3><label for="e-dem">Demanda: <strong id="e-demv"></strong></label><input type="range" id="e-dem" min="-30" max="40" step="5" value="0">
      <div>${CENTROS.map((c, i) => `<label class="sw"><input type="checkbox" id="e-c${i}" checked>${c[0]} operativo</label>`).join("")}</div>
      <div class="grupo"><h3>Aprobación</h3><label for="e-rol">Entrar como</label><select id="e-rol"><option>Analista</option><option selected>Operaciones</option><option>Dirección</option></select><button class="btn" type="button" id="e-ok">Aprobar plan</button><p id="e-regla" style="margin-top:8px"></p></div>
      <div class="grupo"><h3>Auditoría</h3><ul class="hist" id="e-log"></ul></div></div>`;
    const q = s => el.querySelector(s);
    const dibujar = () => {
      const svg = q("#e-red"), W = svg.clientWidth, H = 440;
      if (!W) return;
      const xa = W < 500 ? 84 : 120, xb = W - (W < 500 ? 92 : 130), gA = 44, gB = 24;
      const k = Math.min((H - 20 - gA * 2) / Math.max(1, cap.reduce((a, b) => a + b, 0)), (H - 20 - gB * 5) / plan.pedido);
      const alto = (l, g) => l.reduce((a, b) => a + b, 0) * k + g * (l.length - 1);
      let y = (H - alto(cap, gA)) / 2;
      const ya = cap.map(v => { const r = y; y += v * k + gA; return r; });
      y = (H - alto(dem, gB)) / 2;
      const yb = dem.map(v => { const r = y; y += v * k + gB; return r; });
      const oa = [...ya], ob = [...yb], xm = (xa + xb) / 2;
      let s = "";
      plan.x.forEach((f, i) => f.forEach((v, j) => {
        if (!v) return;
        const h = v * k, a = oa[i], b = ob[j];
        oa[i] += h; ob[j] += h;
        s += `<path d="M${xa + 8} ${a}C${xm} ${a} ${xm} ${b} ${xb} ${b}V${b + h}C${xm} ${b + h} ${xm} ${a + h} ${xa + 8} ${a + h}Z" fill="${COLOR[i]}" opacity=".78"><title>${CENTROS[i][0]} a ${DESTINOS[j][0]}: ${num(v)} pallets</title></path>`;
      }));
      CENTROS.forEach(([n], i) => {
        const usa = plan.x[i].reduce((a, b) => a + b, 0), m = ya[i] + cap[i] * k / 2;
        s += `<rect x="${xa}" y="${ya[i]}" width="8" height="${Math.max(2, cap[i] * k)}" fill="${COLOR[i]}"/><text x="${xa - 10}" y="${m - 2}" text-anchor="end" font-weight="600">${n}</text><text x="${xa - 10}" y="${m + 15}" text-anchor="end">${cap[i] ? `${num(usa)} de ${cap[i]}` : "Cerrado"}</text>`;
      });
      DESTINOS.forEach(([n], j) => {
        const rec = plan.x.reduce((a, f) => a + f[j], 0), m = yb[j] + dem[j] * k / 2, falta = dem[j] - rec;
        s += `<rect x="${xb}" y="${yb[j]}" width="8" height="${dem[j] * k}" fill="#111315"/>` + (falta ? `<rect x="${xb}" y="${yb[j] + rec * k}" width="8" height="${falta * k}" fill="#d0112b"/>` : "") +
          `<text x="${xb + 17}" y="${m - 2}" font-weight="600">${n}</text><text x="${xb + 17}" y="${m + 15}"${falta ? ' style="fill:#b0102c"' : ""}>${falta ? `Faltan ${num(falta)}` : num(rec)}</text>`;
      });
      svg.innerHTML = s;
    };
    const regla = () => {
      const completo = plan.enviado === plan.pedido, rol = q("#e-rol").value;
      const puede = plan.enviado > 0 && (rol === "Dirección" || (rol === "Operaciones" && completo));
      q("#e-ok").disabled = !puede;
      q("#e-regla").textContent = !plan.enviado ? "No hay centros operativos." : completo ? "Con toda la demanda cubierta, aprueba Operaciones o Dirección." : "Hay demanda sin cubrir: solo aprueba Dirección.";
    };
    const calcular = () => {
      const v = +q("#e-dem").value;
      cap = CENTROS.map((c, i) => (q("#e-c" + i).checked ? c[1] : 0));
      dem = DESTINOS.map(d => Math.round(d[1] * (1 + v / 100)));
      plan = planificar(cap, dem);
      const uso = cap.some(Boolean) ? plan.enviado / cap.reduce((a, b) => a + b, 0) * 100 : 0;
      const cob = plan.enviado / plan.pedido * 100, medio = plan.enviado ? plan.costo / plan.enviado : 0;
      const dif = plan.enviado ? (medio / (base.costo / base.enviado) - 1) * 100 : 0;
      q("#e-demv").textContent = v ? `${v > 0 ? "+" : "−"}${Math.abs(v)} %` : "actual";
      q("#e-kpis").innerHTML = [["Demanda cubierta", num(Math.floor(cob)) + " %", cob < 100], ["Costo del plan", `$ ${num(plan.costo / 1000, 1)} M`], ["Costo por pallet", `$ ${num(medio, 1)} mil`], ["Capacidad en uso", num(uso) + " %"]].map(k => `<div class="${k[2] ? "mal" : ""}">${k[0]}<b>${k[1]}</b></div>`).join("");
      q("#e-aviso").innerHTML = Math.abs(dif) >= .5 ? `<p class="aviso">El costo por pallet ${dif > 0 ? "sube" : "baja"} ${num(Math.abs(dif), 1)} % frente al plan actual.</p>` : "";
      regla(); dibujar();
    };
    const auditoria = () => (q("#e-log").innerHTML = log.map(l => `<li><time>${l[0]}</time>${l[1]}</li>`).join("") || "<li>Todavía no hay decisiones registradas.</li>");
    el.addEventListener("input", e => (e.target.id === "e-rol" ? regla() : calcular()));
    q("#e-ok").addEventListener("click", () => {
      const cerrados = CENTROS.filter((_, i) => !cap[i]).map(c => c[0]);
      log.unshift([new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }), `${q("#e-rol").value} aprobó ${num(plan.enviado)} pallets por $ ${num(plan.costo / 1000, 1)} M${cerrados.length ? `, sin ${cerrados.join(" ni ")}` : ""}.`]);
      log = log.slice(0, 4); auditoria();
    });
    calcular(); auditoria();
    alMedir(q("#e-red").parentElement, dibujar);
  },
};
}
