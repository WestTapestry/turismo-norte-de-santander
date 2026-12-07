/* ============================================================
   v5 · Buscador: subregiones, municipios, hoteles y restaurantes.
   No distingue tildes ni mayúsculas ("cucuta" encuentra "Cúcuta") y
   acepta varias palabras ("hotel pamplona", "pizza ocaña").
   ============================================================ */
(function () {
  const caja = document.getElementById("buscador"), input = document.getElementById("buscar"), lista = document.getElementById("resultados");
  if (!caja || !input || !lista) return;
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  // Palabras que la gente escribe y no aparecen tal cual en los datos
  const SINONIMOS = { "Pizzería": "pizza pizzas", "Hamburguesas": "hamburguesa burger", "Comida típica": "tipica regional criolla", "Carnes y parrilla": "carne carnes asado asados parrilla",
    "Pollo": "pollo asado broaster", "Café": "cafe cafeteria", "Pescados": "pescado mariscos", "Comida china": "china chino", "Sándwiches": "sandwich", "Desayunos": "desayuno" };
  const extra = n => (n.cocina || "").split(" · ").map(c => SINONIMOS[c] || "").join(" ");
  const indice = [
    ...Object.entries(SUBREGIONES).map(([id, s]) => ({ tipo: "sub", orden: 0, id, titulo: s.nombre, detalle: `Subregión · ${municipiosDe(id).length} municipios · sede ${s.sede}`, color: colorSub(id), texto: norm(s.nombre + " subregion") })),
    ...MAPA.municipios.map(m => ({ tipo: "mpio", orden: 1, nombre: m.nombre, titulo: m.nombre, detalle: `Municipio · ${SUBREGIONES[m.sub].nombre}`, color: colorSub(m.sub), texto: norm(m.nombre + " municipio") })),
    ...NEGOCIOS_DATOS.map(n => ({ tipo: "lugar", orden: 2, n, titulo: n.nombre, detalle: `${n.tipo} · ${n.municipio}`,
      texto: norm([n.nombre, n.municipio, n.tipo, n.cocina, extra(n), n.clase, n.tipo === "Hotel" ? "hospedaje alojamiento dormir hostal" : "comida comer"].join(" ")) }))
  ];

  let resultados = [], marcado = -1;

  function buscar(q) {
    const palabras = norm(q).split(/\s+/).filter(Boolean);
    if (!palabras.length) return [];
    const frase = palabras.join(" ");
    return indice
      .filter(r => palabras.every(p => r.texto.includes(p) || (p.length >= 5 && r.texto.includes(p.slice(0, -1)))))
      .map(r => {
        const t = norm(r.titulo);
        return { r, puntos: (t.startsWith(frase) ? 0 : t.split(/\s+/).some(w => w.startsWith(palabras[0])) ? 1 : 2) * 3 + r.orden };
      })
      .sort((a, b) => a.puntos - b.puntos || a.r.titulo.localeCompare(b.r.titulo, "es"))
      .slice(0, 8)
      .map(x => x.r);
  }

  /* Resalta en negrita lo que coincide con lo escrito */
  function resaltar(texto, q) {
    const palabras = norm(q).split(/\s+/).filter(Boolean), base = norm(texto);
    const marcas = new Array(texto.length).fill(false);
    for (const p of palabras) { let i = base.indexOf(p); while (i >= 0) { for (let k = i; k < i + p.length; k++) marcas[k] = true; i = base.indexOf(p, i + 1); } }
    let html = "", dentro = false;
    [...texto].forEach((c, i) => {
      if (marcas[i] !== dentro) { html += marcas[i] ? "<b>" : "</b>"; dentro = marcas[i]; }
      html += escapar(c);
    });
    return html + (dentro ? "</b>" : "");
  }

  function pintar() {
    const q = input.value.trim();
    resultados = buscar(q);
    marcado = resultados.length ? 0 : -1;
    if (!q) { cerrar(); return; }
    lista.innerHTML = resultados.length
      ? resultados.map((r, i) => `<li role="option" id="res-${i}" data-i="${i}" class="${i === marcado ? "marcado" : ""}" aria-selected="${i === marcado}">
          ${r.tipo === "lugar" ? insigniaNegocio(r.n.tipo, 32) : `<span class="res-punto${r.tipo === "sub" ? " res-punto--sub" : ""}" style="--color:${r.color}"></span>`}
          <span><span class="res-titulo">${resaltar(r.titulo, q)}</span><small>${escapar(r.detalle)}</small></span></li>`).join("")
      : `<li class="res-vacio">No encontré nada con «${escapar(q)}». Prueba con el nombre de un municipio.</li>`;
    lista.querySelectorAll("li[data-i]").forEach(li => {
      li.addEventListener("pointerdown", e => e.preventDefault());   // que el campo no pierda el foco antes del clic
      li.addEventListener("click", () => elegir(+li.dataset.i));
    });
    caja.classList.add("abierto");
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("aria-activedescendant", marcado >= 0 ? "res-" + marcado : "");
  }
  function cerrar() {
    caja.classList.remove("abierto");
    input.setAttribute("aria-expanded", "false");
    lista.innerHTML = "";
  }
  function mover(d) {
    if (!resultados.length) return;
    marcado = (marcado + d + resultados.length) % resultados.length;
    lista.querySelectorAll("li[data-i]").forEach(li => { const si = +li.dataset.i === marcado; li.classList.toggle("marcado", si); li.setAttribute("aria-selected", si); });
    input.setAttribute("aria-activedescendant", "res-" + marcado);
  }

  async function elegir(i) {
    const r = resultados[i];
    if (!r) return;
    input.value = "";
    cerrar();
    input.blur();
    const mapa = document.getElementById("mapa").getBoundingClientRect();
    if (mapa.top < -80 || mapa.top > innerHeight * 0.4) document.getElementById("mapa").scrollIntoView({ behavior: "smooth", block: "start" });
    if (r.tipo === "sub") entrar(r.id);
    else if (r.tipo === "mpio") entrarMunicipio(r.nombre);
    else irALugar(r.n);
  }

  input.addEventListener("input", pintar);
  input.addEventListener("focus", () => { if (input.value.trim()) pintar(); });
  input.addEventListener("blur", () => setTimeout(cerrar, 120));
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); mover(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); mover(-1); }
    else if (e.key === "Enter") { e.preventDefault(); if (marcado >= 0) elegir(marcado); }
    else if (e.key === "Escape") { input.value = ""; cerrar(); }
  });
})();
