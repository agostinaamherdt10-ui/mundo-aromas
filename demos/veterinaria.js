// Veterinaria: historia clínica, evolución del peso y plan sanitario
{
const { esc, num, dia, fecha, alMedir, copiar } = U;
// Vacunas: [nombre, días desde la última aplicación, intervalo en días]
const P = (nombre, tipo, dueno, pesos, vacunas, historia) => ({ nombre, tipo, dueno, pesos, vacunas, historia });
const pacientes = [
  P("Luna", "Perra mestiza, 6 años", "Marina", [[-420, 18.2], [-300, 18.6], [-180, 18.4], [-75, 17.9], [-6, 16.1]], [["Antirrábica", 371, 365], ["Séxtuple", 340, 365], ["Antiparasitario interno", 40, 90]], [[-6, "Control por falta de apetito. Se pide análisis de sangre."], [-75, "Control anual. Buen estado general."]]),
  P("Simón", "Gato siamés, 3 años", "Diego", [[-380, 3.9], [-210, 4.2], [-90, 4.4], [-12, 4.5]], [["Triple felina", 120, 365], ["Antirrábica", 120, 365], ["Antiparasitario interno", 84, 90]], [[-12, "Limpieza dental sin complicaciones."]]),
  P("Rocco", "Bulldog francés, 2 años", "Carolina", [[-300, 9.8], [-200, 11.4], [-100, 12.3], [-20, 13.6]], [["Séxtuple", 20, 365], ["Antirrábica", 20, 365], ["Tos de las perreras", 352, 365]], [[-20, "Vacunación. Se conversa plan de alimentación."]]),
  P("Greta", "Ovejera alemana, 9 años", "Julián", [[-400, 31.0], [-250, 31.4], [-130, 31.1], [-30, 30.8]], [["Séxtuple", 200, 365], ["Antirrábica", 210, 365], ["Antiparasitario interno", 101, 90]], [[-30, "Control articular. Continúa tratamiento indicado."]]),
];
const estado = v => {
  const faltan = v[2] - v[1];
  return faltan < 0 ? [`Vencida hace ${-faltan} días`, "mal"] : faltan <= 30 ? [`Vence en ${faltan} días`, "mal"] : [`Al día hasta el ${fecha(dia(faltan))}`, ""];
};
const pendientes = p => p.vacunas.filter(v => v[2] - v[1] <= 30);

DEMOS.veterinaria = {
  titulo: "Veterinaria",
  app: "Historia clínica",
  detras: "Cargá una consulta con otro peso o aplicá una vacuna. La curva, las alertas, los vencimientos y el recordatorio para la familia se recalculan solos.",
  iniciar(el) {
    let i = 0, filtro = "";
    el.innerHTML = `<div class="lado"><label for="v-buscar">Buscar paciente o responsable</label><input id="v-buscar" type="search" autocomplete="off"><div id="v-lista"></div></div>
      <div><div class="nombre" id="v-nombre"></div><div id="v-alerta"></div><h3>Evolución del peso</h3><svg id="v-graf" height="200" role="img"></svg><h3 class="grupo">Historia</h3><ul class="hist" id="v-hist"></ul></div>
      <div class="lado"><h3>Plan sanitario</h3><div id="v-vac"></div>
        <div class="grupo"><button class="btn linea" type="button" id="v-rec">Copiar recordatorio</button><p id="v-msg" role="status"></p></div>
        <form class="grupo" id="v-form" style="background:none;padding:0;gap:8px"><h3>Nueva consulta</h3><div><label for="v-peso">Peso en kg</label><input id="v-peso" type="number" step="0.1" min="0.1" required></div><div><label for="v-nota">Observaciones</label><input id="v-nota" required></div><button class="btn">Guardar consulta</button></form></div>`;
    const q = s => el.querySelector(s);
    const grafico = () => {
      const p = pacientes[i], W = q("#v-graf").clientWidth, H = 200;
      if (!W) return;
      const ks = p.pesos.map(x => x[1]), min = Math.min(...ks) * .96, max = Math.max(...ks) * 1.03, t0 = p.pesos[0][0], t1 = Math.max(p.pesos.at(-1)[0], t0 + 1);
      const X = t => 24 + (t - t0) / (t1 - t0) * (W - 62), Y = k => 168 - (k - min) / (max - min) * 140;
      const pts = p.pesos.map(([t, k]) => `${X(t)},${Y(k)}`).join(" ");
      let previo = -99;
      q("#v-graf").setAttribute("aria-label", "Peso: " + ks.map(k => num(k, 1) + " kg").join(", "));
      q("#v-graf").innerHTML = `<path d="M0 172H${W}" stroke="#b9bec3"/><polygon points="24,172 ${pts} ${X(t1)},172" fill="var(--s)"/><polyline points="${pts}" fill="none" stroke="var(--c)" stroke-width="3"/>` +
        p.pesos.map(([t, k], j) => {
          const x = X(t), ultimo = j === p.pesos.length - 1, ver = ultimo || (x - previo > 48 && X(t1) - x > 48);
          if (ver) previo = x;
          return `<circle cx="${x}" cy="${Y(k)}" r="5" fill="var(--c)"/>` + (ver ? `<text x="${x}" y="${Y(k) - 12}" text-anchor="middle" font-weight="600">${num(k, 1)}</text><text x="${x}" y="191" text-anchor="middle">${dia(t).toLocaleDateString("es-AR", { month: "short" })}</text>` : "");
        }).join("");
    };
    const lista = () => {
      const f = filtro.toLowerCase();
      q("#v-lista").innerHTML = pacientes.map((p, j) => (p.nombre + p.dueno).toLowerCase().includes(f) ? `<button type="button" class="pac" data-p="${j}" aria-pressed="${j === i}"><b>${p.nombre}</b><span>${p.dueno}${pendientes(p).length ? `, ${pendientes(p).length} pendiente${pendientes(p).length > 1 ? "s" : ""}` : ", al día"}</span></button>` : "").join("") || "<p style='padding:14px 0'>Sin resultados.</p>";
    };
    const pintar = () => {
      const p = pacientes[i], [a, b] = p.pesos.slice(-2).map(x => x[1]), var_ = b === undefined ? 0 : (b / a - 1) * 100;
      lista();
      q("#v-nombre").innerHTML = `<b>${p.nombre}</b><span>${p.tipo}. Responsable: ${p.dueno}</span>`;
      q("#v-alerta").innerHTML = Math.abs(var_) >= 8 ? `<p class="aviso"><strong>${var_ < 0 ? "Bajó" : "Subió"} ${num(Math.abs(var_))} % de peso</strong> desde el control anterior. Se marca para revisión profesional.</p>` : "";
      q("#v-vac").innerHTML = p.vacunas.map((v, j) => { const [t, c] = estado(v); return `<div class="vac"><div>${v[0]}<small class="${c}">${t}</small></div>${v[1] ? `<button class="btn linea" type="button" data-v="${j}" aria-label="Aplicar hoy: ${v[0]}">Aplicar</button>` : "<span>Aplicada hoy</span>"}</div>`; }).join("");
      q("#v-hist").innerHTML = p.historia.map(h => `<li><time>${h[0] ? fecha(dia(h[0])) : "Hoy"}</time>${esc(h[1])}</li>`).join("");
      q("#v-rec").disabled = !pendientes(p).length;
      grafico();
    };
    q("#v-buscar").addEventListener("input", e => { filtro = e.target.value; lista(); });
    el.addEventListener("click", e => {
      const b = e.target.closest("button"), p = pacientes[i];
      if (!b) return;
      if (b.dataset.p) { i = +b.dataset.p; q("#v-msg").textContent = ""; pintar(); }
      else if (b.dataset.v) { const v = p.vacunas[b.dataset.v]; v[1] = 0; p.historia.unshift([0, `Aplicación: ${v[0]}.`]); q("#v-msg").textContent = ""; pintar(); }
      else if (b.id === "v-rec") copiar(`Hola ${p.dueno}, te escribimos de la veterinaria. ${p.nombre} tiene pendiente: ${pendientes(p).map(v => v[0].toLowerCase()).join(", ")}. ¿Coordinamos un turno?`, q("#v-msg"));
    });
    q("#v-form").addEventListener("submit", e => {
      e.preventDefault();
      const p = pacientes[i], k = +q("#v-peso").value;
      if (p.pesos.at(-1)[0] === 0) p.pesos.at(-1)[1] = k; else p.pesos.push([0, k]);
      p.historia.unshift([0, `${num(k, 1)} kg. ${q("#v-nota").value.trim()}`]);
      e.target.reset(); pintar();
    });
    pintar();
    alMedir(q("#v-graf").parentElement, grafico);
  },
};
}
