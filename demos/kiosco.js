// Kiosco: punto de venta, control de stock y pedido sugerido
{
const { num, pesos } = U;
// [nombre, precio, stock, venta promedio por día]
const prods = [
  ["Alfajor triple", 1800, 34, 14], ["Gaseosa 500 ml", 2200, 26, 12], ["Agua 500 ml", 1400, 9, 11], ["Café con leche", 2500, 40, 9],
  ["Papas fritas", 2900, 7, 5], ["Chocolate", 3400, 18, 4], ["Chicles", 900, 45, 8], ["Yerba 500 g", 4200, 6, 3],
  ["Galletitas", 2100, 21, 6], ["Encendedor", 1600, 13, 2], ["Pilas AA", 3800, 4, 1], ["Helado palito", 2400, 11, 7],
].map(([n, p, s, d]) => ({ n, p, s, d }));

DEMOS.kiosco = {
  titulo: "Kiosco",
  app: "Caja y reposición",
  detras: "Hacé una venta. Se calcula el vuelto, baja el stock y, según lo que se vende por día, se rearma el pedido al proveedor para cubrir una semana.",
  iniciar(el) {
    const carro = new Map([[0, 2], [1, 1]]);
    let pago = "Efectivo", filtro = "", ventas = 0, caja = 0;
    el.innerHTML = `<div><div class="kpis" id="k-kpis"></div><label for="k-buscar">Buscar producto</label><input id="k-buscar" type="search" autocomplete="off"><div class="prods" id="k-prods"></div><h3>Pedido sugerido para 7 días</h3><ul class="rep" id="k-rep"></ul></div>
      <div class="lado"><h3>Venta actual</h3><div id="k-items"></div><div class="sum" id="k-total"></div><div class="pagos" id="k-pagos"></div>
      <div id="k-efectivo"><label for="k-recibe">Paga con</label><input id="k-recibe" type="number" min="0" value="10000"><div class="sum" id="k-vuelto"></div></div>
      <button class="btn" type="button" id="k-cobrar" style="width:100%">Cobrar</button><p id="k-msg" role="status" style="margin-top:10px"></p></div>`;
    const q = s => el.querySelector(s);
    const total = () => [...carro].reduce((s, [i, c]) => s + prods[i].p * c, 0);
    const pie = () => {
      const t = total(), v = (+q("#k-recibe").value || 0) - t, efe = pago === "Efectivo";
      q("#k-efectivo").hidden = !efe;
      q("#k-total").innerHTML = `<div class="tot" style="border:0"><span>Total</span><span>${pesos(t)}</span></div>`;
      q("#k-vuelto").innerHTML = `<div><span>${v < 0 ? "Falta" : "Vuelto"}</span><strong>${pesos(Math.abs(v))}</strong></div>`;
      q("#k-cobrar").disabled = !t || (efe && v < 0);
    };
    const grilla = () => {
      q("#k-prods").innerHTML = prods.map((p, i) => {
        const queda = p.s - (carro.get(i) || 0);
        return p.n.toLowerCase().includes(filtro) ? `<button type="button" data-i="${i}" class="${queda / p.d < 2 ? "poco" : ""}" ${queda ? "" : "disabled"}><span>${p.n}</span><b>${pesos(p.p)}</b><small>${queda ? `Quedan ${queda}` : "Sin stock"}</small></button>` : "";
      }).join("") || "<p>No hay productos con ese nombre.</p>";
    };
    const pintar = () => {
      const pedido = prods.map(p => ({ ...p, dias: p.s / p.d, pedir: Math.ceil(p.d * 7 - p.s) })).filter(p => p.dias < 3).sort((a, b) => a.dias - b.dias);
      q("#k-kpis").innerHTML = [["Ventas de hoy", ventas], ["Caja", pesos(caja)], ["Ticket promedio", pesos(ventas ? caja / ventas : 0)], ["Por reponer", pedido.length]].map(k => `<div>${k[0]}<b>${k[1]}</b></div>`).join("");
      grilla();
      q("#k-rep").innerHTML = pedido.map(p => `<li><span>${p.n}, alcanza para ${num(p.dias, 1)} días</span><strong>Pedir ${p.pedir}</strong></li>`).join("");
      q("#k-items").innerHTML = [...carro].map(([i, c]) => `<div class="item"><span>${prods[i].n}</span><span><button class="x" type="button" data-menos="${i}" aria-label="Quitar uno: ${prods[i].n}">−</button>${c}<button class="x" type="button" data-i="${i}" aria-label="Agregar uno: ${prods[i].n}" ${c >= prods[i].s ? "disabled" : ""}>+</button></span><span>${pesos(prods[i].p * c)}</span></div>`).join("") || "<p>Tocá un producto para empezar.</p>";
      q("#k-pagos").innerHTML = ["Efectivo", "Tarjeta", "QR"].map(m => `<button type="button" data-m="${m}" aria-pressed="${m === pago}">${m}</button>`).join("");
      pie();
    };
    el.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (d.i) { const i = +d.i, c = carro.get(i) || 0; if (c < prods[i].s) carro.set(i, c + 1); q("#k-msg").textContent = ""; }
      else if (d.menos) { const i = +d.menos, c = carro.get(i) - 1; c ? carro.set(i, c) : carro.delete(i); }
      else if (d.m) pago = d.m;
      else if (b.id === "k-cobrar") {
        const t = total();
        carro.forEach((c, i) => (prods[i].s -= c));
        ventas++; caja += t; carro.clear();
        q("#k-msg").textContent = `Venta registrada: ${pesos(t)}, ${pago}.`;
      } else return;
      pintar();
    });
    q("#k-buscar").addEventListener("input", e => { filtro = e.target.value.toLowerCase(); grilla(); });
    q("#k-recibe").addEventListener("input", pie);
    pintar();
  },
};
}
