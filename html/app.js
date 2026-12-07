/* ============================================================
   Turismo SubRegional · Norte de Santander — lógica del mapa
   ============================================================ */

/* ---------- CONFIGURACIÓN ----------
   Cuando la Secretaría tenga su capa de lugares en ArcGIS Online
   (compartida como "Todos (público)"), pega aquí su dirección, por ejemplo:
   "https://services.arcgis.com/XXXX/arcgis/rest/services/LugaresTuristicos/FeatureServer/0"
   Mientras esté vacía no se muestran sitios turísticos (los de ejemplo del prototipo se quitaron de la vista). */
const ARCGIS_URL = "";
const MULTIMEDIA = "../multimedia/";

const SUBREGIONES = {
  metropolitana: { pose: "anteo_tomando_una_foto.webp", nombre: "Área Metropolitana", etiqueta: ["Área", "Metropolitana"], sede: "Cúcuta", sedeLatLon: [7.8939, -72.5078], foto: "metropolitana_cucuta.webp",
    saludo: "¡Bienvenido a la puerta de Colombia! Aquí empieza la historia de la Gran Colombia." },
  centro: { pose: "anteo_observando_una_hoja.webp", nombre: "Subregión Centro", etiqueta: ["Subregión", "Centro"], sede: "Salazar de las Palmas", sedeLatLon: [7.7746, -72.8125], foto: "centro_salazar.webp",
    saludo: "¡Hola! Estás en la cuna del café en Colombia. Huele a montaña, ¿verdad?" },
  norte: { pose: "anteo_caminando.webp", nombre: "Subregión Norte", etiqueta: ["Subregión", "Norte"], sede: "Sardinata", sedeLatLon: [8.0828, -72.8009], foto: "norte_sardinata.webp",
    saludo: "¡Llegaste a la puerta del Catatumbo! Ríos, selva y mucha gente amable." },
  occidente: { pose: "anteo_con_binoculares.webp", nombre: "Subregión Occidente (Provincia de Ocaña)", etiqueta: ["Subregión", "Occidente", "(Provincia de Ocaña)"], sede: "Ocaña", sedeLatLon: [8.2378, -73.3560], foto: "occidente_estoraques.webp",
    saludo: "¡Bienvenido a la Provincia de Ocaña! Prepárate para ver Los Estoraques." },
  suroriente: { pose: "anteo_descansando.webp", nombre: "Subregión Suroriente", etiqueta: ["Subregión", "Suroriente"], sede: "Bochalema", sedeLatLon: [7.6111, -72.6464], foto: "suroriente_bochalema.webp",
    saludo: "¡Qué rico clima! Por aquí hay termales, pueblos tranquilos y el Tamá." },
  pamplona: { pose: "anteo_pulgar_arriba.webp", nombre: "Provincia de Pamplona", etiqueta: ["Provincia de", "Pamplona"], sede: "Pamplona", sedeLatLon: [7.3758, -72.6480], foto: "pamplona.webp",
    saludo: "¡Abrígate! Estás en la ciudad fundadora, tierra de páramo y Semana Santa." }
};

const TIPOS = {
  "Turístico": "#e0532f",
  "Naturaleza": "#2e8b3d",
  "Gastronomía": "#d99a00",
  "Comercial": "#2f74c0",
  "Hospedaje": "#8a5cc2"
};
const colorSub = id => getComputedStyle(document.documentElement).getPropertyValue("--c-" + id).trim();
const colorTipo = t => TIPOS[t] || "#5d6b63";

/* ---------- Estado ---------- */
const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("mapa-svg");
const lienzo = document.getElementById("lienzo");
const ventanita = document.getElementById("ventanita");
const ficha = document.getElementById("ficha");
const panel = document.getElementById("panel");
const volver = document.getElementById("volver");
const VB_TOTAL = { x: 0, y: 0, w: MAPA.ancho, h: MAPA.alto };
let vb = { ...VB_TOTAL };
let modo = "general";       // "general" | id de subregión
let encendida = null;        // subregión bajo el cursor
let lugares = [];
let filtroTipo = null;
let modoQR = false;
let mpioActivo = null;       // municipio abierto (tercer nivel del mapa)
let filtroNeg = null;        // "Hotel" | "Restaurante" | null
const NEGOCIOS_DATOS = window.HOSPEDAJE_COMIDA || [];
let filtroCocina = null;     // tipo de comida elegido (solo restaurantes)
let ordenCerca = false;      // lista ordenada por distancia (cuando hay ubicación)

/* ---------- Límites exactos por municipio (v5: se descargan solo cuando se necesitan) ----------
   datos-limites-indice.js trae los vecinos de cada municipio y una forma simplificada de los
   vecinos externos. La forma exacta de cada uno está en datos/limites/<archivo>.json. */
const LIM = window.LIMITES_INDICE || { municipios: {}, externos: {} };
window.MPIOS_DETALLE = Object.fromEntries(Object.entries(LIM.municipios).map(([k, v]) => [k, { vecinos: v.vecinos }]));
window.VECINOS_EXTERNOS = Object.fromEntries(Object.entries(LIM.externos).map(([k, v]) => [k, { ...v }]));
const limitesPedidos = {};
function cargarLimite(k) {
  if (limitesPedidos[k]) return limitesPedidos[k];
  const info = LIM.municipios[k] || LIM.externos[k];
  if (!info) return Promise.resolve();
  return (limitesPedidos[k] = fetch("datos/limites/" + info.archivo + ".json")
    .then(r => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
    .then(j => { if (LIM.municipios[k]) MPIOS_DETALLE[k].d = j.d; else VECINOS_EXTERNOS[k].d = j.d; })
    .catch(e => { delete limitesPedidos[k]; console.warn("Límite de " + k + " no cargó (se usa el simplificado):", e.message); }));
}
/* Un municipio y sus vecinos; si tarda más de 6 s sigue con las formas simplificadas */
const cargarLimitesDe = nombre => Promise.race([
  Promise.all([nombre, ...(MPIOS_DETALLE[nombre]?.vecinos || [])].map(cargarLimite)),
  new Promise(r => setTimeout(r, 6000))
]);

/* ---------- Utilidades ---------- */
const el = (tag, attrs = {}, padre) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (padre) padre.appendChild(e);
  return e;
};
const proyectar = (lat, lon) => {
  const p = MAPA.proyeccion, r = Math.PI / 180;
  return [p.tx + p.escala * lon * r, p.ty - p.escala * Math.log(Math.tan(Math.PI / 4 + (lat * r) / 2))];
};
const px = (vista = vb) => { const r = svg.getBoundingClientRect(); return 1 / Math.min(r.width / vista.w, r.height / vista.h); };
/* En pantallas pequeñas el mapa se ve más chico: medallones y letras se reducen un poco */
const tamMapa = () => Math.min(1, Math.max(0.62, svg.getBoundingClientRect().width / 560));
const municipiosDe = id => MAPA.municipios.filter(m => m.sub === id);
const escapar = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fotoUrl = f => !f ? "" : /^https?:/.test(f) ? f : MULTIMEDIA + f;

/* ---------- Dibujo del mapa ---------- */
function dibujarMapa() {
  svg.setAttribute("viewBox", `0 0 ${MAPA.ancho} ${MAPA.alto}`);
  const defs = el("defs", {}, svg);
  defs.innerHTML = `<filter id="sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#083d24" flood-opacity=".35"/></filter>`;

  const capaSubs = el("g", { id: "capa-subs" }, svg);
  for (const s of MAPA.subregiones) {
    const g = el("g", { class: "sub", "data-id": s.id, tabindex: 0 }, capaSubs);
    el("path", { class: "sub-relleno", d: s.d, fill: colorSub(s.id) }, g);
    const mp = municipiosDe(s.id).map(m => m.d).join(" ");
    el("path", { class: "sub-mpios", d: mp }, g);
    g.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") encender(s.id, e); });
    g.addEventListener("pointermove", e => { if (e.pointerType !== "touch") moverVentanita(e); });
    g.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") apagar(); });
    g.addEventListener("click", e => tocarSub(s.id, e));
    g.addEventListener("keydown", e => { if (e.key === "Enter") entrar(s.id); });
  }
  el("path", { id: "contorno", d: MAPA.contorno }, svg);
  el("g", { id: "resalte" }, svg);
  el("g", { id: "capa-mpios" }, svg);
  el("g", { id: "capa-vecinos" }, svg);
  el("g", { id: "capa-foco" }, svg);
  const etq = el("g", { id: "capa-etiquetas" }, svg);
  for (const s of MAPA.subregiones) el("text", { class: "etq-sub", "data-id": s.id }, etq);
  ubicarEtiquetas();
  el("g", { id: "capa-anteos" }, svg);
  el("g", { id: "capa-lugares" }, svg);
  el("g", { id: "capa-negocios" }, svg);
  el("g", { id: "capa-yo" }, svg);
  dibujarAnteos();
  lienzo.insertAdjacentHTML("beforeend", `<div class="grupo-pop" id="grupo-pop" role="dialog" aria-label="Lugares en este punto"></div>`);
  lienzo.insertAdjacentHTML("beforeend", `<div class="leyenda-neg" id="leyenda-neg">
    <span>${insigniaNegocio("Hotel", 26)} Hoteles</span><span>${insigniaNegocio("Restaurante", 26)} Restaurantes</span></div>`);
}

/* Etiquetas: nombre completo en 2-3 líneas. Cada una busca sola el mejor sitio:
   dentro de su subregión, sin tapar el medallón de Anteo ni otra etiqueta, y lo más
   cerca posible del centro. */
function buscarSitio(path, c, bbox, w, h, ocupados, u) {
  const punto = svg.createSVGPoint();
  const dentro = (x, y) => { if (!path) return true; punto.x = x; punto.y = y; return path.isPointInFill(punto); };
  const choca = a => ocupados.some(b => !(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0));
  const [bx0, by0, bx1, by1] = bbox, paso = 5 * u;
  let mejor = null, mejorD = Infinity;
  for (let cx = bx0 + w * 0.5; cx <= bx1 - w * 0.5; cx += paso) for (let cy = by0 + h * 0.5; cy <= by1 - h * 0.5; cy += paso) {
    const caja = { x0: cx - w, x1: cx + w, y0: cy - h, y1: cy + h };
    if (choca(caja) || !dentro(cx, cy)) continue;
    const fuera = [[caja.x0, caja.y0], [caja.x1, caja.y0], [caja.x0, caja.y1], [caja.x1, caja.y1], [cx, caja.y0], [cx, caja.y1], [caja.x0, cy], [caja.x1, cy]]
      .filter(([x, y]) => !dentro(x, y)).length;
    const d = fuera * 1000 * u + Math.hypot(cx - c[0], cy - c[1]);
    if (d < mejorD) { mejorD = d; mejor = [cx, cy, caja]; }
  }
  return mejor;
}
const cajaPin = (id, radioPx, u) => {
  const R = radioPx * u, H = R * 2.25, m = 5 * u, [x, y] = proyectar(...SUBREGIONES[id].sedeLatLon);
  return { x0: x - R - m, x1: x + R + m, y0: y - H - R * 1.3 - m, y1: y + m };
};
function ubicarEtiquetas() {
  const u0 = px(VB_TOTAL), f = tamMapa(), u = u0 * Math.max(f, 0.85), alto = 13 * u;
  const ocupados = Object.keys(SUBREGIONES).map(id => cajaPin(id, 17 * f, u0));
  document.querySelectorAll(".etq-sub").forEach((t, i) => {
    const id = t.dataset.id, s = MAPA.subregiones.find(x => x.id === id);
    const path = document.querySelector(`.sub[data-id="${id}"] .sub-relleno`);
    const lineas = SUBREGIONES[id].etiqueta;
    t.setAttribute("font-size", 12.5 * u);
    t.setAttribute("stroke-width", 4 * u);
    t.style.animationDelay = (0.5 + i * 0.12) + "s";
    const pintar = (cx, cy) => (t.innerHTML = lineas.map((l, j) =>
      `<tspan x="${cx}" y="${cy + (j - (lineas.length - 1) / 2) * alto + alto * 0.35}"${l.startsWith("(") ? ' class="etq-alias"' : ""}>${escapar(l)}</tspan>`).join(""));
    pintar(s.c[0], s.c[1]);
    const bb = t.getBBox();
    const sitio = buscarSitio(path, s.c, s.bbox, bb.width / 2 + 2 * u, bb.height / 2 + 2 * u, ocupados, u);
    if (sitio) { pintar(sitio[0], sitio[1]); ocupados.push(sitio[2]); }
  });
}

/* Marcador de sede: medallón con la cara de Anteo que flota sobre el punto */
function dibujarAnteos() {
  const capa = document.getElementById("capa-anteos");
  capa.innerHTML = "";
  const ids = modo === "general" ? Object.keys(SUBREGIONES) : [modo];
  ids.forEach((id, i) => {
    const g = crearPin(capa, id, (modo === "general" ? 17 : 30) * tamMapa(), modo === "general" ? 0.9 + i * 0.12 : 0.1);
    if (modo === "general") {
      g.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") encender(id, e); });
      g.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") apagar(); });
      g.addEventListener("click", e => tocarSub(id, e));
    }
  });
}
function crearPin(capa, id, radioPx, retraso) {
  const u = px(), R = radioPx * u, H = R * 2.25;
  const [x, y] = proyectar(...SUBREGIONES[id].sedeLatLon);
  const color = colorSub(id);
  const g = el("g", { class: "pin", "data-id": id, transform: `translate(${x} ${y})` }, capa);
  el("ellipse", { class: "pin-sombra", cx: 0, cy: 0, rx: R * 0.55, ry: R * 0.18 }, g);
  el("circle", { class: "pin-pulso", cx: 0, cy: 0, r: R * 0.5, fill: color }, g);
  el("circle", { class: "pin-pulso dos", cx: 0, cy: 0, r: R * 0.5, fill: color }, g);
  const escala = el("g", { class: "pin-escala" }, g);
  escala.style.animationDelay = retraso + "s";
  const flota = el("g", {}, escala);
  el("animateTransform", { attributeName: "transform", type: "translate", dur: "2.6s", begin: (retraso % 1.3) + "s",
    repeatCount: "indefinite", values: `0 0; 0 ${-R * 0.22}; 0 0`, keySplines: ".45 0 .55 1; .45 0 .55 1", calcMode: "spline" }, flota);
  el("path", { class: "pin-forma", fill: color,
    d: `M0 ${-R * 0.15} L${-R * 0.5} ${-H + R * 0.75} A${R} ${R} 0 1 1 ${R * 0.5} ${-H + R * 0.75} Z` }, flota);
  const cid = "cara-" + id + "-" + Math.round(radioPx);
  const clip = el("clipPath", { id: cid }, flota);
  el("circle", { cx: 0, cy: -H, r: R * 0.82 }, clip);
  el("circle", { cx: 0, cy: -H, r: R * 0.82, fill: "#f6e7c8" }, flota);
  el("image", { href: MULTIMEDIA + "anteo_cara.webp", x: -R * 0.95, y: -H - R * 0.9, width: R * 1.9, height: R * 1.9, "clip-path": `url(#${cid})` }, flota);
  return g;
}

/* ---------- Pasar el cursor: la subregión se levanta + ventanita ---------- */
function encender(id, e) {
  if (modo !== "general") return;
  encendida = id;
  svg.classList.add("atenuar");
  svg.querySelectorAll(".sub").forEach(g => g.classList.toggle("encendida", g.dataset.id === id));
  const s = MAPA.subregiones.find(x => x.id === id);
  const r = document.getElementById("resalte");
  r.innerHTML = "";
  el("path", { d: s.d, fill: colorSub(id) }, r);
  document.querySelectorAll("#capa-anteos .pin").forEach(p => p.classList.toggle("activo", p.dataset.id === id));
  const info = SUBREGIONES[id];
  const mpios = municipiosDe(id).map(m => m.nombre).sort((a, b) => (a === info.sede ? -1 : b === info.sede ? 1 : a.localeCompare(b, "es")));
  ventanita.style.setProperty("--color", colorSub(id));
  ventanita.innerHTML = `<div class="ventanita-cabeza"><img src="${MULTIMEDIA}anteo_cara.webp" alt=""><h4>${escapar(info.nombre)}</h4></div>
    <div class="sede">${""}Sede: <b>${escapar(info.sede)}</b> · ${mpios.length} municipios</div>
    <ul class="chips">${mpios.map(m => `<li class="${m === info.sede ? "es-sede" : ""}">${escapar(m)}</li>`).join("")}</ul>
    <div class="pista">${matchMedia("(hover: none)").matches ? "Toca otra vez para entrar" : "Haz clic para entrar"}</div>`;
  ventanita.classList.add("visible");
  if (e) moverVentanita(e);
  resaltarLeyenda(id);
}
function apagar() {
  encendida = null;
  svg.classList.remove("atenuar");
  svg.querySelectorAll(".sub").forEach(g => g.classList.remove("encendida"));
  document.getElementById("resalte").innerHTML = "";
  document.querySelectorAll("#capa-anteos .pin.activo").forEach(p => p.classList.remove("activo"));
  ventanita.classList.remove("visible");
  resaltarLeyenda(null);
}
function moverVentanita() { /* la ventanita queda fija arriba a la derecha del mapa */ }
/* En celular: primer toque muestra la ventanita, segundo toque entra */
function tocarSub(id, e) {
  if (modo !== "general") return;
  const tactil = e.pointerType === "touch" || matchMedia("(hover: none)").matches;
  if (tactil && encendida !== id) {
    encender(id);
    return;
  }
  entrar(id);
}

/* ---------- Clic: la subregión ocupa todo el mapa ---------- */
function animarVista(destino, ms = 900) {
  const ini = { ...vb }, t0 = performance.now();
  const suave = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  return new Promise(ok => {
    const paso = ahora => {
      const t = Math.min(1, (ahora - t0) / ms), q = suave(t);
      vb = { x: ini.x + (destino.x - ini.x) * q, y: ini.y + (destino.y - ini.y) * q, w: ini.w + (destino.w - ini.w) * q, h: ini.h + (destino.h - ini.h) * q };
      svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      t < 1 ? requestAnimationFrame(paso) : (dibujarYoCroquis(), ok());
    };
    requestAnimationFrame(paso);
  });
}
function vistaDe(id) {
  const [x0, y0, x1, y1] = MAPA.subregiones.find(s => s.id === id).bbox;
  const m = 0.1 * Math.max(x1 - x0, y1 - y0);
  return { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
}

/* Deja el mapa sin el tercer nivel (municipio) */
function cerrarMunicipio() {
  mpioActivo = null;
  filtroNeg = null;
  filtroCocina = null;
  window.Rutas?.quitar();
  svg.classList.remove("zoom-mpio");
  ["capa-negocios", "capa-foco", "capa-vecinos"].forEach(c => (document.getElementById(c).innerHTML = ""));
  document.getElementById("leyenda-neg").classList.remove("visible");
  cerrarGrupo();
  window.MapaReal?.ocultar();
  vistaMpio = null;
}

/* Forma exacta del municipio (límites del DANE a resolución completa) */
const dExacto = m => window.MPIOS_DETALLE?.[m.nombre]?.d || m.d;
/* Escala real: unidades del mapa que mide 1 km (proyección Mercator, igual en horizontal y vertical) */
const unidadesPorKm = () => (MAPA.proyeccion.escala * Math.PI / 180) / (111.32 * Math.cos(8 * Math.PI / 180));

let vistaMpio = null;
/* Croquis (si el mapa real no cargó): acercarse a un grupo de marcadores */
async function irAVista(vista) {
  const nombre = mpioActivo;
  cerrarGrupo();
  document.getElementById("capa-negocios").innerHTML = "";
  const etq = document.getElementById("vecinos-etq");
  if (etq) etq.innerHTML = "";
  await animarVista(vista, 900);
  if (mpioActivo === nombre) redibujarMunicipio();
}
/* Todo lo que depende del zoom: nombres de los vecinos y marcadores */
function redibujarMunicipio() {
  etiquetarVecinos();
  dibujarNegocios();
}

async function entrar(id, sinAnimacion = false) {
  apagar();
  cerrarMunicipio();
  modo = id;
  filtroTipo = null;
  svg.classList.add("zoom");
  svg.querySelectorAll(".sub").forEach(g => g.classList.toggle("activa", g.dataset.id === id));
  document.getElementById("capa-anteos").innerHTML = "";
  document.getElementById("capa-lugares").innerHTML = "";
  cerrarFicha();
  volver.classList.toggle("visible", true);
  volver.textContent = "← Todo Norte de Santander";
  if (!modoQR) history.replaceState(null, "", "?subregion=" + id + location.hash);
  pintarPanelSub(id);
  dibujarVecinos(vecinosDeSubregion(id));
  if (sinAnimacion) { vb = vistaDe(id); svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); }
  else await animarVista(vistaDe(id));
  if (modo !== id || mpioActivo) return;
  dibujarMunicipios(id);
  dibujarAnteos();
  dibujarLugares();
  etiquetarVecinos(rellenoSub(id));
}

async function salir() {
  if (modo === "general") return;
  cerrarMunicipio();
  modo = "general";
  svg.classList.remove("zoom");
  svg.querySelectorAll(".sub").forEach(g => g.classList.remove("activa"));
  ["capa-mpios", "capa-lugares", "capa-anteos"].forEach(c => (document.getElementById(c).innerHTML = ""));
  cerrarFicha();
  volver.classList.remove("visible");
  history.replaceState(null, "", location.pathname + location.hash);
  pintarPanelGeneral();
  await animarVista(VB_TOTAL);
  if (modo === "general") dibujarAnteos();
}
volver.addEventListener("click", () => {
  if (mpioActivo) { entrar(modo); return; }
  if (modoQR) { location.href = "index.html"; return; }
  salir();
});

function dibujarMunicipios(id) {
  const capa = document.getElementById("capa-mpios");
  capa.innerHTML = "";
  const sede = SUBREGIONES[id].sede;
  for (const m of municipiosDe(id)) {
    const p = el("path", { class: "mpio", d: m.d, "data-nombre": m.nombre }, capa);
    p.addEventListener("click", () => entrarMunicipio(m.nombre));
    p.addEventListener("pointerenter", () => cargarLimite(m.nombre), { once: true });
  }
  const u = px(), ocupados = [cajaPin(id, 30 * tamMapa(), u)];
  lugares.filter(l => l.subregion === id).forEach(l => {
    const [x, y] = proyectar(l.lat, l.lon);
    ocupados.push({ x0: x - 13 * u, x1: x + 13 * u, y0: y - 13 * u, y1: y + 13 * u });
  });
  const mpios = municipiosDe(id);
  for (const m of mpios) {
    const t = el("text", { class: "etq-mpio" + (m.nombre === sede ? " sede" : ""), x: m.c[0], y: m.c[1], "font-size": 13 * u, "stroke-width": 4 * u }, capa);
    t.textContent = m.nombre;
    const bb = t.getBBox();
    const path = capa.querySelector(`.mpio[data-nombre="${CSS.escape(m.nombre)}"]`);
    const b = path.getBBox();
    const w = bb.width / 2 + u, h = bb.height / 2, e = 70 * u;
    const sitio = buscarSitio(path, m.c, [b.x, b.y, b.x + b.width, b.y + b.height], w, h, ocupados, u)
      || buscarSitio(null, m.c, [m.c[0] - e, m.c[1] - e, m.c[0] + e, m.c[1] + e], w, h, ocupados, u);
    if (sitio) { t.setAttribute("x", sitio[0]); t.setAttribute("y", sitio[1] + bb.height * 0.3); ocupados.push(sitio[2]); }
    else ocupados.push({ x0: bb.x, x1: bb.x + bb.width, y0: bb.y, y1: bb.y + bb.height });
  }
}
/* ---------- Tercer nivel: clic en un municipio → solo se ve ese municipio (forma exacta) con sus vecinos alrededor ---------- */
async function entrarMunicipio(nombre, sinAnimacion = false) {
  const m = MAPA.municipios.find(x => x.nombre === nombre);
  if (!m) return;
  if (window.MapaReal?.estaVisible()) sinAnimacion = true;
  apagar();
  if (modo !== m.sub) {
    modo = m.sub;
    svg.classList.add("zoom");
    svg.querySelectorAll(".sub").forEach(g => g.classList.toggle("activa", g.dataset.id === m.sub));
  }
  const cambia = mpioActivo !== nombre;
  mpioActivo = nombre;
  filtroNeg = null;
  if (cambia) { filtroCocina = null; window.Rutas?.quitar(); }
  cerrarFicha();
  cerrarGrupo();
  await cargarLimitesDe(nombre);
  if (mpioActivo !== nombre) return;
  svg.classList.add("zoom-mpio");
  document.getElementById("capa-negocios").innerHTML = "";
  const foco = document.getElementById("capa-foco");
  foco.innerHTML = "";
  const isla = el("path", { class: "mpio-foco", d: dExacto(m), fill: colorSub(m.sub), stroke: colorSub(m.sub), filter: "url(#sombra-isla)" }, foco);
  dibujarVecinos(window.MPIOS_DETALLE?.[nombre]?.vecinos);
  volver.classList.add("visible");
  volver.textContent = "← " + SUBREGIONES[m.sub].nombre;
  if (!modoQR) history.replaceState(null, "", `?subregion=${m.sub}&municipio=${encodeURIComponent(nombre)}${location.hash}`);
  pintarPanelMunicipio(nombre);
  // Margen amplio para que se vean los municipios vecinos
  const b = isla.getBBox(), mg = 0.22 * Math.max(b.width, b.height);
  const destino = { x: b.x - mg, y: b.y - mg * 1.3, w: b.width + 2 * mg, h: b.height + mg * 2.3 };
  const uf = px(destino);   // sombra de la isla medida en píxeles de la vista final
  el("defs", {}, foco).innerHTML = `<filter id="sombra-isla" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="0" dy="${6 * uf}" stdDeviation="${8 * uf}" flood-color="#083d24" flood-opacity=".3"/></filter>`;
  if (sinAnimacion) { vb = destino; svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); }
  else await animarVista(destino, 1000);
  if (mpioActivo !== nombre) return;
  vistaMpio = destino;
  document.getElementById("leyenda-neg").classList.add("visible");
  if (window.MapaReal?.disponible() && await MapaReal.mostrar(nombre)) { if (window.Ubicacion?.pos) MapaReal.ponerYo(Ubicacion.pos); return; }
  if (mpioActivo === nombre) redibujarMunicipio();
}

/* ---------- Municipios vecinos: tenues, con su nombre; los de Norte de Santander se pueden tocar ---------- */
/* Vecinos de una subregión: los municipios que la tocan por fuera (de otras subregiones, otros departamentos o Venezuela) */
function vecinosDeSubregion(id) {
  const propios = new Set(municipiosDe(id).map(m => m.nombre)), lista = new Set();
  for (const m of propios) for (const k of window.MPIOS_DETALLE?.[m]?.vecinos || []) if (!propios.has(k)) lista.add(k);
  return [...lista];
}
const rellenoSub = id => document.querySelector(`.sub[data-id="${id}"] .sub-relleno`);

function dibujarVecinos(lista) {
  const capa = document.getElementById("capa-vecinos");
  capa.innerHTML = "";
  for (const k of lista || []) {
    const interno = MAPA.municipios.find(m => m.nombre === k);
    const ext = window.VECINOS_EXTERNOS?.[k];
    const d = interno ? dExacto(interno) : ext?.d;
    if (!d) continue;
    const venezuela = ext?.depto === "Venezuela";
    const g = el("g", { class: "vecino " + (interno ? "vecino--nds" : venezuela ? "vecino--venezuela" : "vecino--externo") }, capa);
    el("path", { class: "vecino-relleno", d, fill: interno ? colorSub(interno.sub) : venezuela ? "#c9a96a" : "#8f9b94" }, g);
    g.dataset.linea1 = interno ? k : venezuela ? "Venezuela" : ext.nombre;
    g.dataset.linea2 = interno ? "" : venezuela ? "Estado " + ext.estado : ext.depto;
    if (interno) {
      g.setAttribute("tabindex", 0);
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", "Ir a " + k);
      g.dataset.nombre = k;
      g.addEventListener("click", () => entrarMunicipio(k));
      g.addEventListener("keydown", e => { if (e.key === "Enter") entrarMunicipio(k); });
    }
  }
  el("g", { id: "vecinos-etq" }, capa);
}

/* Rectángulo del mapa que se ve de verdad (el SVG muestra un poco más que el viewBox si la forma no coincide) */
function vistaVisible() {
  const r = svg.getBoundingClientRect(), esc = Math.min(r.width / vb.w, r.height / vb.h);
  const w = r.width / esc, h = r.height / esc;
  return { x0: vb.x - (w - vb.w) / 2, y0: vb.y - (h - vb.h) / 2, x1: vb.x + vb.w + (w - vb.w) / 2, y1: vb.y + vb.h + (h - vb.h) / 2, esc, r };
}
/* Caja de un elemento HTML sobre el mapa, en unidades del mapa (para que los nombres no queden debajo de los botones) */
function cajaHtmlEnMapa(elemento, v) {
  if (!elemento || !elemento.classList.contains("visible")) return null;
  const c = elemento.getBoundingClientRect(), m = 6 / v.esc;
  return { x0: v.x0 + (c.left - v.r.left) / v.esc - m, x1: v.x0 + (c.right - v.r.left) / v.esc + m, y0: v.y0 + (c.top - v.r.top) / v.esc - m, y1: v.y0 + (c.bottom - v.r.top) / v.esc + m };
}

function etiquetarVecinos(isla = document.querySelector(".mpio-foco")) {
  const grupo = document.getElementById("vecinos-etq");
  if (!grupo || !isla) return;
  grupo.innerHTML = "";
  const u = px(), v = vistaVisible(), borde = 8 * u;
  const lim = { x0: v.x0 + borde, y0: v.y0 + borde, x1: v.x1 - borde, y1: v.y1 - borde };
  const fb = isla.getBBox(), fc = [fb.x + fb.width / 2, fb.y + fb.height / 2];
  const ocupados = [volver, document.getElementById("leyenda-neg"), document.getElementById("tarjeta-ruta")].map(e => cajaHtmlEnMapa(e, v)).filter(Boolean);
  // El casco urbano del municipio elegido (con su nombre y sus marcadores) queda libre
  const cab = window.CABECERAS?.[mpioActivo];
  if (cab) { const [cx, cy] = proyectar(...cab); ocupados.push({ x0: cx - 55 * u, x1: cx + 55 * u, y0: cy - 45 * u, y1: cy + 35 * u }); }
  const punto = svg.createSVGPoint();
  const enIsla = (x, y) => { punto.x = x; punto.y = y; return isla.isPointInFill(punto); };
  const choca = c => ocupados.some(o => !(c.x1 < o.x0 || o.x1 < c.x0 || c.y1 < o.y0 || o.y1 < c.y0));
  document.querySelectorAll("#capa-vecinos .vecino").forEach(g => {
    const path = g.querySelector("path"), b = path.getBBox();
    const x0 = Math.max(b.x, lim.x0), y0 = Math.max(b.y, lim.y0), x1 = Math.min(b.x + b.width, lim.x1), y1 = Math.min(b.y + b.height, lim.y1);
    if (x1 <= x0 || y1 <= y0) return;
    const t = el("text", { class: "etq-vecino", "font-size": 12 * u, "stroke-width": 4 * u }, grupo);
    const l1 = el("tspan", { x: 0, dy: 0 }, t); l1.textContent = g.dataset.linea1;
    let l2 = null;
    if (g.dataset.linea2) { l2 = el("tspan", { class: "linea2", x: 0, dy: 12.5 * u }, t); l2.textContent = g.dataset.linea2; }
    const bb = t.getBBox(), w = bb.width / 2 + 3 * u, h = bb.height / 2 + 2 * u;
    const dentro = (x, y) => { punto.x = x; punto.y = y; return path.isPointInFill(punto); };
    let mejor = null;
    const N = 22;
    // 1.ª pasada: el nombre cabe completo dentro del vecino. 2.ª pasada (vecinos pequeños): basta con que su centro caiga dentro
    for (const estricto of [true, false]) {
      let mejorD = Infinity;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const cx = x0 + ((x1 - x0) * (i + 0.5)) / N, cy = y0 + ((y1 - y0) * (j + 0.5)) / N;
        const caja = { x0: cx - w, x1: cx + w, y0: cy - h, y1: cy + h };
        if (caja.x0 < lim.x0 || caja.x1 > lim.x1 || caja.y0 < lim.y0 || caja.y1 > lim.y1 || choca(caja)) continue;
        const esquinas = [[caja.x0, caja.y0], [caja.x1, caja.y0], [caja.x0, caja.y1], [caja.x1, caja.y1], [cx, caja.y0], [cx, caja.y1]];
        const puntos = estricto ? [[cx, cy], ...esquinas] : [[cx, cy]];
        if (!puntos.every(p => dentro(...p))) continue;
        if (!estricto && esquinas.some(p => enIsla(...p))) continue;   // nunca encima del municipio elegido
        const d = Math.hypot(cx - fc[0], cy - fc[1]);   // cerca del municipio elegido: se lee como "el de al lado"
        if (d < mejorD) { mejorD = d; mejor = [cx, cy, caja]; }
      }
      if (mejor) break;
    }
    if (!mejor) { t.remove(); return; }
    const arriba = mejor[1] - bb.height / 2 - bb.y;   // desplazamiento para centrar el bloque de texto
    t.setAttribute("transform", `translate(${mejor[0]} ${arriba})`);
    ocupados.push(mejor[2]);
  });
}

const negociosDe = nombre => NEGOCIOS_DATOS.filter(n => n.municipio === nombre);
/* Tipos de comida de un restaurante ("Parrilla" se junta con "Carnes y parrilla") */
const cocinasDe = n => n.tipo !== "Restaurante" || !n.cocina ? [] : [...new Set(n.cocina.split(" · ").map(c => (c === "Parrilla" ? "Carnes y parrilla" : c)))];
const negociosVisibles = () => negociosDe(mpioActivo).filter(n => (!filtroNeg || n.tipo === filtroNeg) && (!filtroCocina || cocinasDe(n).includes(filtroCocina)));
const slugNeg = tipo => NEGOCIOS[tipo].id.slice(4);

/* ---------- Marcadores: cada uno en su coordenada exacta. Los que se tapan se agrupan en un círculo con el número ---------- */
function dibujarNegocios() {
  const capa = document.getElementById("capa-negocios");
  capa.innerHTML = "";
  if (!mpioActivo) return;
  const u = px(), R = 15 * tamMapa() * u, H = R * 2.3;
  // Sombra medida en píxeles de pantalla (si se mide en unidades del mapa, al acercarse se vuelve un recuadro gris)
  el("defs", {}, capa).innerHTML = `<filter id="sombra-neg" x="-60%" y="-60%" width="220%" height="220%">
    <feDropShadow dx="0" dy="${2.5 * u}" stdDeviation="${2.6 * u}" flood-color="#0b1f3a" flood-opacity=".35"/></filter>`;

  // Casco urbano: punto de referencia con el nombre del municipio
  const cab = window.CABECERAS?.[mpioActivo];
  if (cab) {
    const [cx, cy] = proyectar(...cab);
    const g = el("g", { class: "casco" }, capa);
    el("circle", { cx, cy, r: 5.5 * u }, g);
    const t = el("text", { x: cx, y: cy + 24 * u, "font-size": 15 * u, "stroke-width": 5 * u }, g);
    t.textContent = mpioActivo;
  }

  // Agrupar los que en pantalla quedarían a menos de un marcador de distancia
  const nodos = negociosVisibles().filter(n => !n.aprox).map(n => { const [x, y] = proyectar(n.lat, n.lon); return { n, x, y }; });
  const D = R * 2.1;
  let grupos = nodos.map(o => ({ x: o.x, y: o.y, m: [o] }));
  for (let unido = true; unido;) {
    unido = false;
    for (let i = 0; i < grupos.length && !unido; i++) for (let j = i + 1; j < grupos.length; j++) {
      if (Math.hypot(grupos[i].x - grupos[j].x, grupos[i].y - grupos[j].y) >= D) continue;
      const m = grupos[i].m.concat(grupos[j].m);
      grupos[i] = { m, x: m.reduce((s, o) => s + o.x, 0) / m.length, y: m.reduce((s, o) => s + o.y, 0) / m.length };
      grupos.splice(j, 1);
      unido = true;
      break;
    }
  }

  grupos.sort((a, b) => a.y - b.y).forEach((gr, i) => {
    if (gr.m.length === 1) dibujarMarcador(capa, gr.m[0], R, H, u, i);
    else dibujarGrupo(capa, gr, R, u, i);
  });
}

function dibujarMarcador(capa, o, R, H, u, i) {
  const info = NEGOCIOS[o.n.tipo], slug = slugNeg(o.n.tipo);
  const g = el("g", { class: `negocio negocio--${slug}`, "data-i": NEGOCIOS_DATOS.indexOf(o.n), transform: `translate(${o.x} ${o.y})`, tabindex: 0, role: "button", "aria-label": `${o.n.tipo}: ${o.n.nombre}` }, capa);
  el("ellipse", { class: "neg-sombra", cx: 0, cy: 0, rx: R * 0.5, ry: R * 0.16 }, g);
  const esc = el("g", { class: "neg-escala" }, g);
  esc.style.animationDelay = Math.min(i * 45, 900) + "ms";
  esc.addEventListener("animationend", () => esc.classList.add("listo"), { once: true });
  el("path", { class: "neg-cuerpo", fill: `url(#g-${slug})`, d: `M0 ${-R * 0.1} L${-R * 0.52} ${-H + R * 0.78} A${R} ${R} 0 1 1 ${R * 0.52} ${-H + R * 0.78} Z` }, esc);
  el("ellipse", { class: "neg-brillo", cx: -R * 0.28, cy: -H - R * 0.55, rx: R * 0.42, ry: R * 0.22, transform: `rotate(-28 ${-R * 0.28} ${-H - R * 0.55})` }, esc);
  el("circle", { class: "neg-disco", cx: 0, cy: -H, r: R * 0.74 }, esc);
  const s = R * 1.14;
  const use = el("use", { href: "#" + info.id, x: -s / 2, y: -H - s / 2 - R * 0.03, width: s, height: s }, esc);
  use.style.color = info.color;
  etiquetaFlotante(g, o.n.nombre + (o.n.aprox ? " · ubicación aproximada" : ""), -H - R * 1.45, u);
  g.addEventListener("pointerenter", () => capa.appendChild(g));
  g.addEventListener("click", e => { e.stopPropagation(); abrirFichaNegocio(o.n); });
  g.addEventListener("keydown", e => { if (e.key === "Enter") abrirFichaNegocio(o.n); });
}

function etiquetaFlotante(g, texto, y, u) {
  const etq = el("g", { class: "neg-etq", transform: `translate(0 ${y})` }, g);
  const caja = el("rect", {}, etq);
  const t = el("text", { "font-size": 12.5 * u, y: 4.3 * u }, etq);
  t.textContent = texto;
  const bb = t.getBBox();
  Object.entries({ x: bb.x - 8 * u, y: bb.y - 4 * u, width: bb.width + 16 * u, height: bb.height + 8 * u, rx: (bb.height + 8 * u) / 2 }).forEach(([a, v]) => caja.setAttribute(a, v));
}

/* Grupo: círculo con el número; el anillo muestra cuántos son hoteles (azul) y cuántos restaurantes (coral) */
function dibujarGrupo(capa, gr, R, u, i) {
  const n = gr.m.length, nH = gr.m.filter(o => o.n.tipo === "Hotel").length;
  const todosAprox = gr.m.every(o => o.n.aprox);
  const r = R * (0.95 + Math.min(0.45, Math.log10(n) * 0.4));
  const g = el("g", { class: "grupo-neg" + (todosAprox ? " grupo-neg--aprox" : ""), transform: `translate(${gr.x} ${gr.y})`, tabindex: 0, role: "button",
    "aria-label": `${n} lugares: ${nH} hoteles y ${n - nH} restaurantes` }, capa);
  const esc = el("g", { class: "neg-escala grupo-escala" }, g);
  esc.style.animationDelay = Math.min(i * 45, 900) + "ms";
  esc.addEventListener("animationend", () => esc.classList.add("listo"), { once: true });
  el("circle", { class: "grupo-halo", r: r * 1.38 }, esc);
  el("circle", { class: "grupo-fondo", r }, esc);
  const ra = r * 0.84, C = 2 * Math.PI * ra, ancho = r * 0.26;
  el("circle", { r: ra, fill: "none", stroke: "url(#g-restaurante)", "stroke-width": ancho }, esc);
  if (nH) el("circle", { r: ra, fill: "none", stroke: "url(#g-hotel)", "stroke-width": ancho, "stroke-dasharray": `${(nH / n) * C} ${C}`, transform: "rotate(-90)" }, esc);
  const t = el("text", { class: "grupo-num", y: r * 0.34, "font-size": r * 0.95 }, esc);
  t.textContent = n;
  etiquetaFlotante(g, todosAprox ? `${n} lugares sin ubicación exacta` : `${n} lugares · toca para ver`, -r * 1.75, u);
  g.addEventListener("pointerenter", () => capa.appendChild(g));
  g.addEventListener("click", e => { e.stopPropagation(); tocarGrupo(gr); });
  g.addEventListener("keydown", e => { if (e.key === "Enter") tocarGrupo(gr); });
}

/* Tocar un grupo: si sus lugares están en sitios distintos, el mapa se acerca hasta separarlos; si no, se abre la lista */
function tocarGrupo(gr) {
  const xs = gr.m.map(o => o.x), ys = gr.m.map(o => o.y);
  const dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
  const minimo = 0.6 * unidadesPorKm();          // no acercarse a menos de ~600 m de ancho
  const separables = Math.max(dx, dy) > 0.004 * unidadesPorKm() && vb.w > minimo * 1.1;
  if (!separables) { abrirGrupo(gr); return; }
  const lado = Math.max(dx, dy) * 2.4 + minimo * 0.15, lado2 = Math.max(lado, minimo);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  irAVista({ x: cx - lado2 / 2, y: cy - lado2 * 0.62, w: lado2, h: lado2 * 1.1 });
}

function abrirGrupo(gr) {
  const pop = document.getElementById("grupo-pop");
  const todosAprox = gr.m.every(o => o.n.aprox);
  const lista = gr.m.map(o => o.n).sort((a, b) => a.tipo.localeCompare(b.tipo) || a.nombre.localeCompare(b.nombre, "es"));
  pop.innerHTML = `
    <button class="cerrar" aria-label="Cerrar">×</button>
    <h4>${lista.length} lugares aquí</h4>
    <p>${todosAprox ? "No tienen ubicación exacta: se muestran en el casco urbano." : "Están en el mismo punto del mapa."}</p>
    <ul>${lista.map(n => `<li><button data-i="${NEGOCIOS_DATOS.indexOf(n)}">${insigniaNegocio(n.tipo, 30)}<span>${escapar(n.nombre)}<small>${escapar(n.tipo === "Hotel" ? n.clase || "Hotel" : n.cocina || "Restaurante")}</small></span></button></li>`).join("")}</ul>`;
  pop.querySelector(".cerrar").addEventListener("click", cerrarGrupo);
  pop.querySelectorAll("ul button").forEach(b => b.addEventListener("click", () => { cerrarGrupo(); abrirFichaNegocio(NEGOCIOS_DATOS[+b.dataset.i]); }));
  cerrarFicha();
  pop.classList.add("visible");
}
function cerrarGrupo() {
  document.getElementById("grupo-pop")?.classList.remove("visible");
}

const DIAS = { Mo: "Lun", Tu: "Mar", We: "Mié", Th: "Jue", Fr: "Vie", Sa: "Sáb", Su: "Dom", PH: "festivos", off: "cerrado" };
const horarioEs = h => String(h).replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off)\b/g, d => DIAS[d]).replace(/;\s*/g, " · ").replace(/24\/7/, "Abierto 24 horas");

/* ---------- ¿Abierto ahora? (horario en formato de OpenStreetMap, hora de Colombia) ----------
   Entiende lo más común: "24/7", "Mo-Sa 07:00-18:00", "Fr 06:00-23:00; Sa-Su 11:00-23:00",
   "Mo-Fr 08:00-12:00,14:00-18:00", "Su off". Si no lo entiende, no dice nada. */
const ORDEN_DIAS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const NOMBRE_DIA = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
function leerHorario(h) {
  if (!h) return null;
  if (/^\s*24\/7\s*$/.test(h)) return Array.from({ length: 7 }, () => [[0, 1440]]);
  const semana = Array.from({ length: 7 }, () => null);
  for (const regla of h.split(";").map(x => x.trim()).filter(Boolean)) {
    const m = /^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)(?:\s*,\s*(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*)\s+(off|closed|(?:\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:\s*,\s*)?)+)$/.exec(regla);
    if (!m) return null;
    const dias = [];
    for (const parte of m[1].split(/\s*,\s*/)) {
      const [a, b] = parte.split("-").map(d => ORDEN_DIAS.indexOf(d));
      for (let i = a; ; i = (i + 1) % 7) { dias.push(i); if (b === undefined || i === b) break; }
    }
    const tramos = /off|closed/.test(m[2]) ? [] : m[2].split(/\s*,\s*/).filter(Boolean).map(t => {
      const [x, y] = t.split("-").map(v => { const [hh, mm] = v.split(":").map(Number); return hh * 60 + mm; });
      return [x, y <= x ? y + 1440 : y];   // pasa de medianoche
    });
    dias.forEach(d => (semana[d] = tramos));
  }
  return semana.some(Boolean) ? semana : null;
}
const horaTexto = min => { const h = Math.floor(min / 60) % 24, m = min % 60; return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " a. m." : " p. m."); };
function estadoHorario(h) {
  const semana = leerHorario(h);
  if (!semana) return null;
  const partes = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Bogota", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const hoy = ORDEN_DIAS.indexOf(partes.weekday.slice(0, 2)), ahora = (+partes.hour % 24) * 60 + +partes.minute;
  if (semana.every(t => t && t.length === 1 && t[0][0] === 0 && t[0][1] >= 1440)) return { abierto: true, texto: "Abierto las 24 horas" };
  const ayer = (hoy + 6) % 7;
  for (const [a, b] of semana[ayer] || []) if (b > 1440 && ahora < b - 1440) return { abierto: true, texto: "Abierto ahora · cierra a las " + horaTexto(b - 1440) };
  for (const [a, b] of semana[hoy] || []) if (ahora >= a && ahora < b) return { abierto: true, texto: "Abierto ahora · cierra a las " + horaTexto(b) };
  for (let k = 0; k < 7; k++) {
    const d = (hoy + k) % 7;
    const prox = (semana[d] || []).map(t => t[0]).filter(a => k > 0 || a > ahora).sort((x, y) => x - y)[0];
    if (prox !== undefined) return { abierto: false, texto: "Cerrado ahora · abre " + (k === 0 ? "hoy" : k === 1 ? "mañana" : "el " + NOMBRE_DIA[d]) + " a las " + horaTexto(prox) };
  }
  return { abierto: false, texto: "Cerrado ahora" };
}

/* ---------- Contacto ---------- */
/* WhatsApp: el que diga OpenStreetMap o, si no, el primer celular colombiano (empieza por 3, 10 dígitos) */
function numeroWhatsApp(n) {
  const candidatos = [n.whatsapp, ...(String(n.telefono || "").split(/[;\/]/))].filter(Boolean);
  for (const c of candidatos) {
    let d = String(c).replace(/\D/g, "");
    if (d.startsWith("57") && d.length === 12) d = d.slice(2);
    if (/^3\d{9}$/.test(d)) return "57" + d;
  }
  return null;
}
const ICONOS = {
  whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.6-.2z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21.5v-7.7h2.6l.4-3h-3V8.9c0-.9.3-1.5 1.5-1.5h1.6V4.7c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6v7.7h3.1z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>',
  correo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  telefono: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>',
  compartir: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5.5" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="18.5" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.3 10.8l7.4-4M8.3 13.2l7.4 4" stroke="currentColor" stroke-width="2"/></svg>',
  ruta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19.5c0-4 12-3 12-8.5 0-3-3-4-6-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="0.1 3.6"/><circle cx="6" cy="19.5" r="2.2" fill="currentColor"/><path fill="currentColor" d="M12 1.8a3.6 3.6 0 0 0-3.6 3.6c0 2.6 3.6 6 3.6 6s3.6-3.4 3.6-6A3.6 3.6 0 0 0 12 1.8zm0 4.9a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z"/></svg>'
};
const urlWeb = w => (!w ? null : /^https?:/.test(w) ? w : "https://" + w);
const textoDistancia = m => (m < 950 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toLocaleString("es-CO", { maximumFractionDigits: m < 9500 ? 1 : 0 }) + " km");

/* Enlace para compartir un lugar: abre la página justo en esa ficha */
const enlaceLugar = n => location.origin + location.pathname + "?subregion=" + n.subregion + "&municipio=" + encodeURIComponent(n.municipio) + "&lugar=" + encodeURIComponent(n.id);
async function compartirLugar(n, boton) {
  const url = enlaceLugar(n), texto = n.nombre + " · " + n.tipo + " en " + n.municipio + ", Norte de Santander";
  if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: n.nombre, text: texto, url }); } catch (e) {} return; }
  try { await navigator.clipboard.writeText(url); } catch (e) {
    const t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
  }
  const antes = boton.innerHTML;
  boton.classList.add("hecho");
  boton.innerHTML = "✓ ¡Enlace copiado!";
  setTimeout(() => { boton.classList.remove("hecho"); boton.innerHTML = antes; }, 2200);
}

function abrirFichaNegocio(n) {
  // Tocar otra vez el mismo lugar cierra la ficha
  const idx0 = String(NEGOCIOS_DATOS.indexOf(n));
  if (ficha.classList.contains("visible") && ficha.dataset.negocio === idx0) { cerrarFicha(); return; }
  ficha.dataset.negocio = idx0;
  const info = NEGOCIOS[n.tipo], slug = slugNeg(n.tipo);
  ficha.style.setProperty("--tipo", info.color);
  const detalle = n.tipo === "Hotel"
    ? [n.clase && n.clase !== "Hotel" ? n.clase : null, +n.estrellas ? "★".repeat(+n.estrellas) : null].filter(Boolean).join(" · ")
    : cocinasDe(n).join(" · ");
  const web = urlWeb(n.web), wa = numeroWhatsApp(n), estado = estadoHorario(n.horario);
  const dist = window.Ubicacion?.distancia(n);
  const telefonos = String(n.telefono || "").split(/\s*;\s*/).filter(Boolean);
  const redes = [
    wa && ["whatsapp", "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hola, los encontré en el mapa turístico de Norte de Santander. Quisiera información."), "WhatsApp"],
    n.facebook && ["facebook", urlWeb(n.facebook), "Facebook"],
    n.instagram && ["instagram", urlWeb(n.instagram), "Instagram"],
    n.correo && ["correo", "mailto:" + n.correo, "Correo"]
  ].filter(Boolean);
  ficha.innerHTML = `
    <button class="cerrar" aria-label="Cerrar">×</button>
    ${n.foto
      ? `<div class="ficha-foto"><img src="${escapar(n.foto)}" alt="${escapar(n.nombre)}" loading="lazy">${insigniaNegocio(n.tipo, 46)}</div>`
      : `<div class="ficha-cabeza ficha-cabeza--${slug}">${insigniaNegocio(n.tipo, 68)}</div>`}
    <div class="cuerpo">
      <div class="tipo">${escapar(n.tipo)} · ${escapar(n.municipio)}</div>
      <h4>${escapar(n.nombre)}</h4>
      ${detalle ? `<div class="ficha-sub">${escapar(detalle)}</div>` : ""}
      <div class="ficha-estados">
        ${estado ? `<span class="estado-hora ${estado.abierto ? "abierto" : "cerrado"}">${escapar(estado.texto)}</span>` : ""}
        ${dist != null && !n.aprox ? `<span class="estado-dist">A ${textoDistancia(dist)} de ti</span>` : ""}
      </div>
      ${n.nota ? `<p>${escapar(n.nota)}</p>` : ""}
      <ul class="ficha-datos">
        ${n.direccion ? `<li><span>Dirección</span>${escapar(n.direccion)}</li>` : ""}
        ${telefonos.length ? `<li><span>Teléfono</span><span class="tels">${telefonos.map(t => `<a href="tel:${escapar(t.replace(/[^\d+]/g, ""))}">${escapar(t)}</a>`).join("")}</span></li>` : ""}
        ${n.horario ? `<li><span>Horario</span>${escapar(horarioEs(n.horario))}</li>` : ""}
        ${web ? `<li><span>Sitio web</span><a href="${escapar(web)}" target="_blank" rel="noopener">${escapar(web.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a></li>` : ""}
      </ul>
      ${redes.length ? `<div class="ficha-redes">${redes.map(([k, url, txt]) => `<a class="red red--${k}" href="${escapar(url)}" ${k === "correo" ? "" : 'target="_blank" rel="noopener"'} title="${txt}" aria-label="${txt}">${ICONOS[k]}<span>${txt}</span></a>`).join("")}</div>` : ""}
      ${n.aprox ? `<div class="ficha-aprox">No tiene ubicación exacta en el mapa: está en el casco urbano.</div>` : ""}
      <div class="ficha-acciones">
        ${n.aprox
          ? `<a class="boton" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(n.nombre + ", " + n.municipio + ", Norte de Santander")}">${ICONOS.ruta} Buscar en Google Maps</a>`
          : `<button class="boton boton-ruta" type="button">${ICONOS.ruta} Cómo llegar</button>`}
        <button class="boton boton--claro boton-compartir" type="button" aria-label="Compartir este lugar">${ICONOS.compartir} Compartir</button>
      </div>
      <div class="ficha-fuente">Fuente: <a href="${escapar(n.fuente)}" target="_blank" rel="noopener">${escapar(n.fuenteNombre)}</a></div>
    </div>`;
  ficha.querySelector(".cerrar").addEventListener("click", cerrarFicha);
  ficha.querySelector(".boton-compartir").addEventListener("click", e => compartirLugar(n, e.currentTarget));
  ficha.querySelector(".boton-ruta")?.addEventListener("click", () => window.Rutas?.trazar(n));
  ficha.querySelector(".ficha-foto img")?.addEventListener("error", e => e.target.closest(".ficha-foto").replaceWith(Object.assign(document.createElement("div"), { className: "ficha-cabeza ficha-cabeza--" + slug, innerHTML: insigniaNegocio(n.tipo, 68) })));
  ficha.classList.add("visible");
  const idx = NEGOCIOS_DATOS.indexOf(n);
  document.querySelectorAll(".negocio, .pin-real, .lista-negocios button").forEach(x => x.classList.toggle("activo", +x.dataset.i === idx));
  const pin = document.querySelector(`.negocio[data-i="${idx}"]`);
  if (pin) pin.parentNode.appendChild(pin);
}

function pintarPanelMunicipio(nombre) {
  const m = MAPA.municipios.find(x => x.nombre === nombre), s = SUBREGIONES[m.sub];
  const todos = negociosDe(nombre);
  const nH = todos.filter(n => n.tipo === "Hotel").length, nR = todos.length - nH;
  const hayAprox = todos.some(n => n.aprox);
  panel.innerHTML = `
    <div class="saludo-anteo">
      <img class="pose" src="${MULTIMEDIA}${todos.length ? "anteo_indicando_el_camino.webp" : "anteo_pensando.webp"}" alt="Anteo">
      <p>${todos.length
        ? `¡Bienvenido a <b>${escapar(nombre)}</b>! Mira dónde dormir y dónde comer por aquí.`
        : `Todavía no tengo hoteles ni restaurantes registrados en <b>${escapar(nombre)}</b>. ¡Pronto los agregamos!`}</p>
    </div>
    <span class="etiqueta-mpio" style="--color:${colorSub(m.sub)}">${escapar(s.nombre)}${nombre === s.sede ? " · Sede" : ""}</span>
    <h3 style="color:${colorSub(m.sub)}">${escapar(nombre)}</h3>
    <div class="contadores">
      <button data-tipo="Hotel" style="--tipo:${NEGOCIOS.Hotel.color}">${insigniaNegocio("Hotel", 44)}<span><b>${nH}</b>${nH === 1 ? "hotel" : "hoteles"}</span></button>
      <button data-tipo="Restaurante" style="--tipo:${NEGOCIOS.Restaurante.color}">${insigniaNegocio("Restaurante", 44)}<span><b>${nR}</b>${nR === 1 ? "restaurante" : "restaurantes"}</span></button>
    </div>
    <div id="sugerir-ubicacion"></div>
    <div class="filtro-cocina" id="filtro-cocina"></div>
    <div class="orden-lista" id="orden-lista"></div>
    <ul class="lista-lugares lista-negocios" id="lista-negocios"></ul>
    <div class="aviso">Datos de OpenStreetMap y fuentes públicas (diciembre de 2026)${hayAprox ? '. Los que dicen "ubicación aproximada" no salen en el mapa porque no tienen dirección exacta' : ""}. Horarios y teléfonos pueden cambiar: confírmalos antes de ir.</div>`;
  panel.querySelectorAll(".contadores button").forEach(b => b.addEventListener("click", () => {
    filtroNeg = filtroNeg === b.dataset.tipo ? null : b.dataset.tipo;
    if (filtroNeg === "Hotel") filtroCocina = null;
    refrescarNegocios();
  }));
  refrescarNegocios(false);
  window.Ubicacion?.refrescarSugerencia();
}
/* Vuelve a pintar contadores, tipos de comida, lista y marcadores según los filtros */
function refrescarNegocios(mapaTambien = true) {
  panel.querySelectorAll(".contadores button").forEach(x => x.classList.toggle("activo", x.dataset.tipo === filtroNeg));
  pintarFiltroCocina();
  pintarOrden();
  pintarListaNegocios();
  if (!mapaTambien) return;
  cerrarFicha();
  cerrarGrupo();
  if (window.MapaReal?.estaVisible()) MapaReal.actualizar(); else dibujarNegocios();
}
function pintarFiltroCocina() {
  const caja = document.getElementById("filtro-cocina");
  if (!caja) return;
  const cuenta = {};
  negociosDe(mpioActivo).forEach(n => cocinasDe(n).forEach(c => (cuenta[c] = (cuenta[c] || 0) + 1)));
  const tipos = Object.entries(cuenta).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"));
  if (filtroNeg === "Hotel" || !tipos.length) { caja.innerHTML = ""; return; }
  caja.innerHTML = `<span class="filtro-titulo">Tipo de comida</span><div class="filtros">
    <button type="button" class="${!filtroCocina ? "activo" : ""}" data-c="">Todas</button>
    ${tipos.map(([c, k]) => `<button type="button" style="--tipo:${NEGOCIOS.Restaurante.color}" class="${filtroCocina === c ? "activo" : ""}" data-c="${escapar(c)}">${escapar(c)} <small>${k}</small></button>`).join("")}</div>`;
  caja.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    filtroCocina = b.dataset.c || null;
    if (filtroCocina) filtroNeg = "Restaurante";
    else if (filtroNeg === "Restaurante") filtroNeg = null;
    refrescarNegocios();
  }));
}
function pintarOrden() {
  const caja = document.getElementById("orden-lista");
  if (!caja) return;
  if (!window.Ubicacion?.pos || !negociosVisibles().length) { caja.innerHTML = ""; return; }
  caja.innerHTML = `<span class="filtro-titulo">Ordenar</span><div class="filtros">
    <button type="button" class="${!ordenCerca ? "activo" : ""}" data-o="az">De la A a la Z</button>
    <button type="button" class="${ordenCerca ? "activo" : ""}" data-o="cerca">Más cerca de mí</button></div>`;
  caja.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { ordenCerca = b.dataset.o === "cerca"; pintarOrden(); pintarListaNegocios(); }));
}
function pintarListaNegocios() {
  const ul = document.getElementById("lista-negocios");
  if (!ul) return;
  const U = window.Ubicacion;
  let vis = negociosVisibles().sort((a, b) => a.tipo.localeCompare(b.tipo) || a.nombre.localeCompare(b.nombre, "es"));
  if (ordenCerca && U?.pos) vis = vis.sort((a, b) => (a.aprox - b.aprox) || (U.distancia(a) - U.distancia(b)));
  ul.innerHTML = vis.length ? vis.map(n => {
    const det = (n.tipo === "Hotel" ? n.clase || "Hotel" : cocinasDe(n).join(" · ") || "Restaurante") + (n.aprox ? " · ubicación aproximada" : "");
    const d = U?.pos && !n.aprox ? U.distancia(n) : null;
    const est = estadoHorario(n.horario);
    return `<li><button data-i="${NEGOCIOS_DATOS.indexOf(n)}" style="--tipo:${NEGOCIOS[n.tipo].color}">
      ${insigniaNegocio(n.tipo, 36)}<span>${escapar(n.nombre)}</span><small>${escapar(det)}${est ? ` · <i class="${est.abierto ? "abierto" : "cerrado"}">${est.abierto ? "Abierto" : "Cerrado"}</i>` : ""}</small>${d != null ? `<em class="dist">${textoDistancia(d)}</em>` : ""}</button></li>`;
  }).join("") : `<li class="vacio"><img src="${MULTIMEDIA}anteo_pensando.webp" alt=""><span>Mmm… aún no hay ${filtroCocina ? "restaurantes de ese tipo" : filtroNeg === "Hotel" ? "hoteles" : filtroNeg === "Restaurante" ? "restaurantes" : "lugares"} registrados aquí.</span></li>`;
  ul.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { const n = NEGOCIOS_DATOS[+b.dataset.i]; abrirFichaNegocio(n); if (ficha.classList.contains("visible")) window.MapaReal?.enfocar(n); }));
  actualizarIrLista();
  const activo = ficha.classList.contains("visible") && ficha.dataset.negocio;
  if (activo) ul.querySelector(`button[data-i="${activo}"]`)?.classList.add("activo");
}

/* Abre un lugar desde el buscador o desde un enlace compartido */
async function irALugar(n) {
  if (mpioActivo !== n.municipio) await entrarMunicipio(n.municipio);
  if (mpioActivo !== n.municipio) return;
  if (!(ficha.classList.contains("visible") && ficha.dataset.negocio === String(NEGOCIOS_DATOS.indexOf(n)))) abrirFichaNegocio(n);
  window.MapaReal?.enfocar(n);
}

/* ---------- Punto azul en el croquis (cuando el mapa real no está a la vista) ---------- */
function dibujarYoCroquis() {
  const capa = document.getElementById("capa-yo");
  if (!capa) return;
  capa.innerHTML = "";
  const p = window.Ubicacion?.pos;
  if (!p) return;
  const [x, y] = proyectar(p.lat, p.lon), u = px();
  const g = el("g", { class: "yo-croquis", transform: `translate(${x} ${y})` }, capa);
  el("circle", { class: "yo-halo", r: 16 * u }, g);
  el("circle", { class: "yo-centro", r: 7 * u, "stroke-width": 3 * u }, g);
}

/* ---------- Lugares (desde ArcGIS Online o la copia de respaldo) ---------- */
async function cargarLugares() {
  if (ARCGIS_URL) {
    try {
      const url = ARCGIS_URL.replace(/\/$/, "") + "/query?where=1%3D1&outFields=*&f=geojson";
      const r = await fetch(url);
      const j = await r.json();
      if (!j.features) throw new Error("respuesta sin datos");
      return j.features.map(f => ({
        ...f.properties,
        lon: f.geometry.coordinates[0],
        lat: f.geometry.coordinates[1],
        subregion: f.properties.subregion || MAPA.municipios.find(m => m.nombre === f.properties.municipio)?.sub
      }));
    } catch (err) {
      console.warn("ArcGIS no respondió, uso la copia de respaldo:", err);
    }
  }
  return [];
}

function lugaresVisibles() {
  return lugares.filter(l => l.subregion === modo && (!filtroTipo || l.tipo === filtroTipo));
}
function dibujarLugares() {
  const capa = document.getElementById("capa-lugares");
  capa.innerHTML = "";
  lugaresVisibles().forEach((l, i) => {
    const [x, y] = proyectar(l.lat, l.lon);
    const g = el("g", { class: "lugar", "data-i": lugares.indexOf(l) }, capa);
    g.style.animationDelay = i * 70 + "ms";
    el("circle", { class: "halo", cx: x, cy: y, r: 20 * px(), fill: colorTipo(l.tipo) }, g);
    el("circle", { cx: x, cy: y, r: 11 * px(), fill: colorTipo(l.tipo) }, g);
    el("circle", { class: "centro", cx: x, cy: y, r: 3.5 * px(), fill: "#fff" }, g);
    g.addEventListener("click", e => { e.stopPropagation(); abrirFicha(l); });
  });
}

function abrirFicha(l) {
  delete ficha.dataset.negocio;
  const c = colorTipo(l.tipo);
  ficha.style.setProperty("--tipo", c);
  ficha.innerHTML = `
    <button class="cerrar" aria-label="Cerrar">×</button>
    ${l.foto ? `<img src="${escapar(fotoUrl(l.foto))}" alt="${escapar(l.nombre)}">` : `<div class="sin-foto">Foto pendiente</div>`}
    <div class="cuerpo">
      <div class="tipo">${escapar(l.tipo)} · ${escapar(l.municipio)}</div>
      <h4>${escapar(l.nombre)}</h4>
      <p>${escapar(l.descripcion)}</p>
      <a class="boton" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lon}">Cómo llegar</a>
    </div>`;
  ficha.querySelector(".cerrar").addEventListener("click", cerrarFicha);
  ficha.classList.add("visible");
  const idx = lugares.indexOf(l);
  document.querySelectorAll(".lugar, .lista-lugares button").forEach(x => x.classList.toggle("activo", +x.dataset.i === idx));
}
function cerrarFicha() {
  ficha.classList.remove("visible");
  delete ficha.dataset.negocio;
  document.querySelectorAll(".lugar.activo, .lista-lugares button.activo, .negocio.activo, .pin-real.activo").forEach(x => x.classList.remove("activo"));
}
/* Otras formas de cerrar la ficha: tecla Esc, tocar el croquis en un sitio vacío o el panel fuera de los botones
   (el mapa real la cierra al tocarlo, en mapa-real.js) */
addEventListener("keydown", e => { if (e.key === "Escape") { cerrarFicha(); cerrarGrupo(); } });
svg.addEventListener("click", e => { if (!e.target.closest(".negocio, .grupo-neg, .lugar")) cerrarFicha(); });
panel.addEventListener("click", e => { if (!e.target.closest("button, a")) cerrarFicha(); });

/* ---------- Aviso de privacidad (ventana) ---------- */
(function privacidad() {
  const d = document.getElementById("privacidad"), abrir = document.getElementById("abrir-privacidad");
  if (!d || !abrir) return;
  const mostrar = () => (d.showModal ? d.showModal() : d.setAttribute("open", ""));
  abrir.addEventListener("click", e => { e.preventDefault(); mostrar(); });
  d.querySelector(".cerrar").addEventListener("click", () => d.close());
  d.addEventListener("click", e => { if (e.target === d) d.close(); });   // tocar fuera de la ventana la cierra
  if (location.hash === "#privacidad") mostrar();
})();

/* ---------- Botón "Ver la lista ↓" (solo en celular, debajo del mapa) ---------- */
function actualizarIrLista() {
  const t = document.getElementById("ir-lista-texto");
  if (!t) return;
  if (mpioActivo) { const n = negociosVisibles().length; t.textContent = n ? `Ver la lista: ${n} ${n === 1 ? "lugar" : "lugares"}` : `Ver información de ${mpioActivo}`; }
  else if (modo !== "general") t.textContent = `Ver los ${municipiosDe(modo).length} municipios`;
  else t.textContent = "Ver las 6 subregiones";
}
document.getElementById("ir-lista")?.addEventListener("click", () => panel.scrollIntoView({ behavior: "smooth", block: "start" }));

/* ---------- Panel lateral ---------- */
function pintarPanelGeneral() {
  panel.innerHTML = `
    <div class="saludo-anteo">
      <img class="pose" src="${MULTIMEDIA}anteo_leyendo_el_mapa.webp" alt="Anteo leyendo el mapa">
      <p>¡Hola, soy <b>Anteo</b>! Pasa el cursor por el mapa y elige la subregión que quieres explorar.</p>
    </div>
    <div id="sugerir-ubicacion"></div>
    <h3>Subregiones</h3>
    <p class="sub-sede">Norte de Santander tiene 40 municipios agrupados en 6 subregiones.</p>
    <ul class="leyenda">${Object.entries(SUBREGIONES).map(([id, s]) => `
      <li><button data-id="${id}" style="--color:${colorSub(id)}">
        <span class="punto"></span>
        <span>${escapar(s.nombre)}<small>Sede: ${escapar(s.sede)} · ${municipiosDe(id).length} municipios</small></span>
      </button></li>`).join("")}
    </ul>`;
  panel.querySelectorAll(".leyenda button").forEach(b => {
    b.addEventListener("mouseenter", () => encender(b.dataset.id));
    b.addEventListener("mouseleave", apagar);
    b.addEventListener("click", () => { entrar(b.dataset.id); lienzo.scrollIntoView({ behavior: "smooth", block: "nearest" }); });
  });
  window.Ubicacion?.refrescarSugerencia();
  actualizarIrLista();
}
function resaltarLeyenda(id) {
  panel.querySelectorAll(".leyenda button").forEach(b => (b.style.borderColor = b.dataset.id === id ? "var(--color)" : ""));
}

function pintarPanelSub(id) {
  const s = SUBREGIONES[id];
  const mpios = municipiosDe(id).map(m => m.nombre).sort((a, b) => (a === s.sede ? -1 : b === s.sede ? 1 : a.localeCompare(b, "es")));
  const tiposAqui = [...new Set(lugares.filter(l => l.subregion === id).map(l => l.tipo))];
  panel.innerHTML = `
    <div class="saludo-anteo">
      <img class="pose" src="${MULTIMEDIA}${modoQR ? "anteo_celebrando.webp" : s.pose}" alt="Anteo">
      <p>${modoQR ? "¡Llegaste! Escaneaste mi código en " + escapar(s.sede) + ". " : ""}${escapar(s.saludo)}</p>
    </div>
    <img class="panel-foto" src="${MULTIMEDIA + s.foto}" alt="${escapar(s.nombre)}">
    <h3 style="color:${colorSub(id)}">${escapar(s.nombre)}</h3>
    <p class="sub-sede">${""}Sede: <b>${escapar(s.sede)}</b></p>
    <ul class="chips">${mpios.map(m => `<li style="padding:0;border:0;background:none"><button data-nombre="${escapar(m)}" class="${m === s.sede ? "es-sede" : ""}">${escapar(m)}</button></li>`).join("")}</ul>
    <div id="sugerir-ubicacion"></div>
    <p class="pista-mpio">${insigniaNegocio("Hotel", 22)}${insigniaNegocio("Restaurante", 22)} Toca un municipio, en el mapa o aquí, para ver sus hoteles y restaurantes.</p>
    ${tiposAqui.length ? `<div class="filtros">
      <button class="${!filtroTipo ? "activo" : ""}" data-tipo="">Todos</button>
      ${tiposAqui.map(t => `<button style="--tipo:${colorTipo(t)}" class="${filtroTipo === t ? "activo" : ""}" data-tipo="${escapar(t)}">${escapar(t)}</button>`).join("")}
    </div>
    <ul class="lista-lugares" id="lista-lugares"></ul>` : ""}`;
  panel.querySelectorAll(".chips button").forEach(b => b.addEventListener("click", () => entrarMunicipio(b.dataset.nombre)));
  panel.querySelectorAll(".filtros button").forEach(b => b.addEventListener("click", () => {
    filtroTipo = b.dataset.tipo || null;
    panel.querySelectorAll(".filtros button").forEach(x => x.classList.toggle("activo", x === b));
    pintarListaLugares();
    cerrarFicha();
    if (svg.classList.contains("zoom")) dibujarLugares();
  }));
  pintarListaLugares();
  window.Ubicacion?.refrescarSugerencia();
  actualizarIrLista();
}
function pintarListaLugares() {
  const ul = document.getElementById("lista-lugares");
  if (!ul) return;
  const vis = lugaresVisibles();
  ul.innerHTML = vis.length ? vis.map(l => `
    <li><button data-i="${lugares.indexOf(l)}" style="--tipo:${colorTipo(l.tipo)}">
      <span class="bolita"></span><span>${escapar(l.nombre)}</span><small>${escapar(l.tipo)} · ${escapar(l.municipio)}</small>
    </button></li>`).join("") : `<li class="vacio"><img src="${MULTIMEDIA}anteo_pensando.webp" alt=""><span>Mmm… aún no hay lugares de este tipo aquí.</span></li>`;
  ul.querySelectorAll("button").forEach(b => b.addEventListener("click", () => abrirFicha(lugares[+b.dataset.i])));
}

/* ---------- Tarjetas de subregión (sección de abajo) ---------- */
function pintarTarjetas(idQR) {
  document.getElementById("tarjetas").innerHTML = Object.entries(SUBREGIONES).map(([id, s]) => {
    const mpios = municipiosDe(id).map(m => m.nombre).sort((a, b) => (a === s.sede ? -1 : b === s.sede ? 1 : a.localeCompare(b, "es")));
    return `<article class="tarjeta-sub revelar${id === idQR ? " de-qr" : ""}" style="--color:${colorSub(id)};--retraso:${(Object.keys(SUBREGIONES).indexOf(id) % 3) * 0.12}s">
      <div class="foto"><img src="${MULTIMEDIA + s.foto}" alt="${escapar(s.nombre)}" loading="lazy"><img class="asoma" src="${MULTIMEDIA}anteo_asomandose.webp" alt=""></div>
      <div class="cuerpo">
        <h3>${escapar(s.nombre)}</h3>
        <p class="sede">${""}Sede: ${escapar(s.sede)}</p>
        <ul class="chips">${mpios.map(m => `<li class="${m === s.sede ? "es-sede" : ""}">${escapar(m)}</li>`).join("")}</ul>
        <a class="boton" href="?subregion=${id}#mapa" data-id="${id}">Ver en el mapa</a>
      </div>
    </article>`;
  }).join("");
  document.querySelectorAll(".tarjeta-sub .boton").forEach(a => a.addEventListener("click", e => {
    if (modoQR) return;
    e.preventDefault();
    document.getElementById("mapa").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => entrar(a.dataset.id), 450);
  }));
}

/* ---------- Anteo en video: Safari/iPhone no muestra la transparencia del WebM, así que ahí se usa el WebP animado ---------- */
(function anteoVideo() {
  const video = document.querySelector(".anteo-video");
  if (!video) return;
  const esSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
  const usarImagen = () => {
    const img = document.createElement("img");
    img.src = MULTIMEDIA + "anteo_saludando_sin_fondo.webp";
    img.alt = "Anteo, el oso de anteojos explorador, saludando";
    img.className = "anteo-video-img";
    video.replaceWith(img);
  };
  if (esSafari || !video.canPlayType('video/webm; codecs="vp9"')) return usarImagen();
  video.addEventListener("error", usarImagen, true);
  video.play().catch(() => {});
})();

/* ---------- Inicio ---------- */
(async function iniciar() {
  dibujarMapa();
  lugares = await cargarLugares();
  const pedida = new URLSearchParams(location.search).get("subregion");
  const qr = new URLSearchParams(location.search).get("qr");
  if (pedida && SUBREGIONES[pedida]) {
    // Llegó desde un código QR (?subregion=...&qr=1): solo ve su subregión
    modoQR = qr === "1";
    if (modoQR) {
      document.body.classList.add("modo-qr");
      document.getElementById("banner-qr-texto").textContent = `📍 Estás en la ${SUBREGIONES[pedida].nombre} · sede ${SUBREGIONES[pedida].sede}`;
      const t = document.querySelector("#mapa .seccion__titulo");
      t.querySelector("h2").textContent = "Bienvenido a la " + SUBREGIONES[pedida].nombre;
      t.querySelector("p").textContent = "Escaneaste el código de Anteo en " + SUBREGIONES[pedida].sede + ". Estos son los municipios y lugares que tienes cerca.";
      t.querySelector(".etiqueta").textContent = "Código QR · " + SUBREGIONES[pedida].sede;
    }
    pintarTarjetas(pedida);
    // ?subregion=...&municipio=... abre directo el municipio (se lee antes de que entrar() reescriba la dirección)
    const mpio = new URLSearchParams(location.search).get("municipio");
    const lugarPedido = new URLSearchParams(location.search).get("lugar");
    await entrar(pedida, true);
    if (mpio && MAPA.municipios.some(m => m.nombre === mpio && m.sub === pedida)) {
      await entrarMunicipio(mpio, true);
      const n = lugarPedido && NEGOCIOS_DATOS.find(x => x.id === lugarPedido && x.municipio === mpio);
      if (n) { irALugar(n); document.getElementById("mapa").scrollIntoView({ block: "start" }); }
    }
  } else {
    pintarTarjetas();
    pintarPanelGeneral();
  }
})();

/* ---------- Rueda del mouse sobre el croquis: siempre es zoom, nunca mueve la página ----------
   Hacia adelante: entra al nivel de abajo (departamento → subregión → municipio) donde está el cursor.
   Hacia atrás: sale al nivel de arriba. En el mapa real la rueda acerca y aleja el mapa (mapa-real.js). */
let ruedaAcum = 0, ruedaReinicio = 0, ruedaPausa = 0;
svg.addEventListener("wheel", e => {
  e.preventDefault();
  if (performance.now() < ruedaPausa) return;
  ruedaAcum += e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
  clearTimeout(ruedaReinicio);
  ruedaReinicio = setTimeout(() => (ruedaAcum = 0), 350);
  if (Math.abs(ruedaAcum) < 140) return;
  const acercar = ruedaAcum < 0;
  ruedaAcum = 0;
  const bajo = document.elementsFromPoint(e.clientX, e.clientY);
  const buscar = sel => bajo.map(x => x.closest?.(sel)).find(Boolean);
  let accion = null;
  if (acercar) {
    if (modo === "general") { const id = buscar(".sub, .pin")?.dataset.id; if (id) accion = () => entrar(id); }
    else if (!mpioActivo) { const m = buscar(".mpio, .vecino--nds"); if (m) accion = () => entrarMunicipio(m.dataset.nombre); }
  } else {
    if (mpioActivo) accion = () => entrar(modo);
    else if (modo !== "general" && !modoQR) accion = () => salir();
  }
  if (accion) { ruedaPausa = performance.now() + 1300; accion(); }
}, { passive: false });

/* Si cambia el tamaño de la ventana, se recalculan letras, puntos y Anteos */
let esperaResize;
addEventListener("resize", () => {
  clearTimeout(esperaResize);
  esperaResize = setTimeout(() => {
    ubicarEtiquetas();
    dibujarAnteos();
    dibujarYoCroquis();
    if (mpioActivo) { if (!window.MapaReal?.estaVisible()) redibujarMunicipio(); }
    else if (modo !== "general") { dibujarMunicipios(modo); dibujarLugares(); etiquetarVecinos(rellenoSub(modo)); }
  }, 200);
});

/* Aparición suave de las secciones al bajar (solo en la web; en Hub se ven fijas) */
const vigia = new IntersectionObserver(ents => ents.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("visible"); vigia.unobserve(e.target); }
}), { threshold: 0.15 });
setTimeout(() => document.querySelectorAll(".revelar").forEach(x => vigia.observe(x)), 0);

/* Sección "Hola, soy Anteo": cambia de pose cada pocos segundos */
(function carruselAnteo() {
  const poses = [...document.querySelectorAll(".poses-anteo img")];
  const texto = document.getElementById("burbuja-poses");
  if (poses.length < 2) return;
  let i = 0;
  setInterval(() => {
    poses[i].classList.remove("activa");
    i = (i + 1) % poses.length;
    poses[i].classList.add("activa");
    if (texto) { texto.textContent = poses[i].dataset.dice; texto.style.animation = "none"; void texto.offsetWidth; texto.style.animation = ""; }
  }, 3200);
})();
