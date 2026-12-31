// Entrada: aparece la F, el puntito rebota al lado y se escribe Forja. Una vez por visita.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { if (sessionStorage.getItem("forja-entrada")) return; sessionStorage.setItem("forja-entrada", "1"); } catch {}
  const capa = document.createElement("div");
  capa.id = "entrada"; capa.setAttribute("aria-hidden", "true");
  capa.innerHTML = `<p><span>F</span><i></i></p>`;
  document.body.prepend(capa);
  const letras = capa.querySelector("span");
  let cerrada = false;
  const abrir = () => { if (cerrada) return; cerrada = true; capa.classList.add("fuera"); setTimeout(() => capa.remove(), 650); };
  [..."orja"].forEach((l, i) => setTimeout(() => (letras.textContent += l), 1100 + i * 220));
  setTimeout(abrir, 2600);
  capa.onclick = abrir;
})();
