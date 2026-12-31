// Dibujo propio de la portada: una esfera de líneas, órbitas y nodos que giran despacio
(() => {
  const lienzo = document.getElementById("arte");
  if (!lienzo) return;
  const g = lienzo.getContext("2d"), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lado = 0, visible = true;
  const medir = () => { lado = lienzo.clientWidth; const k = Math.min(2, devicePixelRatio || 1); lienzo.width = lienzo.height = lado * k; g.setTransform(k, 0, 0, k, 0, 0); };
  const linea = (puntos, color, ancho = 1) => { g.strokeStyle = color; g.lineWidth = ancho; g.beginPath(); puntos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const circulo = (x, y, r, color, lleno) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (lleno) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.lineWidth = 1; g.stroke(); } };
  const dibujar = t => {
    if (!lado) return;
    const c = lado / 2, R = lado * .32, giro = t / 6000;
    g.clearRect(0, 0, lado, lado);
    const punto = (lat, lon) => {
      let x = Math.cos(lat) * Math.sin(lon + giro), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon + giro);
      [y, z] = [y * .92 - z * .39, y * .39 + z * .92];
      return [c + x * R, c - y * R, z];
    };
    // Puntitos tipo trama: más grandes donde les da la luz
    for (let i = 0; i < 900; i++) {
      const lat = Math.asin(1 - 2 * (i + .5) / 900), [x, y, z] = punto(lat, i * 2.39996);
      const luz = Math.max(0, (z + (c - y) / R * .6 + (c - x) / R * .4) / 1.6);
      if (z > -.1) circulo(x, y, .4 + luz * lado / 190, `rgba(200,255,61,${.18 + luz * .75})`, true);
    }
    for (let m = 0; m < 12; m++) linea(Array.from({ length: 41 }, (_, i) => punto(-1.571 + i * .0785, m * .5236)), "#ffffff30");
    for (let p = -3; p <= 3; p++) linea(Array.from({ length: 65 }, (_, i) => punto(p * .39, i * .0982)), "#ffffff30");
    [.4, .455, .495].forEach((r, i) => circulo(c, c, lado * r, i ? "#ffffff1c" : "#3fd8a366"));
    [[.4, t / 4200, "#c8ff3d"], [.455, -t / 6100 + 2.4, "#ff6fb5"], [.495, t / 8300 + 4.3, "#3fd8a3"]].forEach(([r, a, color], i) => {
      const x = c + Math.cos(a) * lado * r, y = c + Math.sin(a) * lado * r;
      linea([[x, y], punto(.5 - i * .5, a)], color + "66");
      circulo(x, y, 6, color, true); circulo(x, y, 13, color + "88");
    });
    g.font = "11px ui-monospace,monospace"; g.fillStyle = "#ffffff8c";
    g.fillText("idea_001", lado * .05, lado * .09); g.fillText("+forja", lado * .83, lado * .95);
    linea([[lado * .05, lado * .11], [lado * .24, lado * .11], [c - R * .72, c - R * .72]], "#ffffff40");
  };
  const paso = t => { if (visible) dibujar(t); requestAnimationFrame(paso); };
  new ResizeObserver(() => { medir(); dibujar(performance.now()); }).observe(lienzo);
  if (quieto) return;
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(lienzo);
  requestAnimationFrame(paso);
})();
