// Utilidades compartidas por los sistemas de muestra
window.DEMOS = {};
window.U = {
  esc: s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"),
  num: (n, d = 0) => n.toLocaleString("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d }),
  pesos: n => "$ " + Math.round(n).toLocaleString("es-AR"),
  dia: n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; },
  fecha: d => d.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" }),
  copiar: async (texto, salida) => {
    try { await navigator.clipboard.writeText(texto); salida.textContent = "Texto copiado."; }
    catch { salida.textContent = texto; }
  },
  // Vuelve a dibujar cuando cambia el ancho (también al mostrarse por primera vez)
  alMedir: (el, fn) => { let w = 0; const ro = new ResizeObserver(() => { if (el.clientWidth && el.clientWidth !== w) { w = el.clientWidth; fn(); } }); ro.observe(el); },
};
