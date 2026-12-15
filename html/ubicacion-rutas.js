/* ============================================================
   v5 · Ubicación de la persona y ruta hasta un lugar
   - "Cerca de mí": pide permiso de ubicación (el aviso típico del navegador),
     pone el punto azul y ordena los lugares por distancia. Si ya se dio
     permiso en una visita anterior, se activa sola.
   - "Cómo llegar": dibuja el camino en nuestro mapa (carro o a pie) con
     tiempo y distancia, y ofrece "Iniciar viaje" en Google Maps o Waze.
   La ubicación nunca se guarda: vive solo en el navegador. Para calcular el
   camino se envían el punto de salida y el de llegada al servicio público de
   rutas de OpenStreetMap (FOSSGIS, routing.openstreetmap.de).
   Usa funciones de app.js y mapa-real.js solo cuando se llaman.
   ============================================================ */

/* Servicio de rutas. Es gratuito y para uso moderado: si la página llega a tener
   mucho tráfico, aquí se cambia por un servicio propio o con clave (misma respuesta OSRM). */
const SERVIDOR_RUTAS = "https://routing.openstreetmap.de";

const avisoMapa = (() => {
  let t = 0;
  return (texto, ms = 5200) => {
    const a = document.getElementById("aviso-mapa");
    if (!a) return;
    a.textContent = texto;
    a.classList.add("visible");
    clearTimeout(t);
    t = setTimeout(() => a.classList.remove("visible"), ms);
  };
})();

/* Distancia en línea recta (metros) entre dos puntos { lat, lon } */
function metros(a, b) {
  const r = Math.PI / 180, R = 6371000;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

window.Ubicacion = (function () {
  let pos = null, vigia = null, esperando = null, ultimaLista = null, permiso = "prompt", avisoPrecision = false;
  const boton = () => document.getElementById("boton-ubicacion");
  const disponible = () => !!navigator.geolocation && window.isSecureContext;
  const ua = navigator.userAgent;
  const esIphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const esAndroid = /Android/.test(ua);

  function marcar(estado) {
    const b = boton();
    if (!b) return;
    b.classList.toggle("buscando", estado === "buscando");
    b.classList.toggle("activa", estado === "activa");
    b.querySelector("span").textContent = estado === "buscando" ? "Buscando…" : estado === "activa" ? "Mi ubicación" : "Cerca de mí";
  }

  /* Cómo desbloquear la ubicación, según el aparato */
  function comoActivar() {
    if (esIphone) return "En el iPhone: Ajustes › Privacidad y seguridad › Localización (encendida) › Sitios web de Safari › «Al usar la app». Luego recarga la página.";
    if (esAndroid) return "En Android: enciende la ubicación del teléfono, toca el ícono junto a la dirección de la página › Permisos › Ubicación › Permitir, y recarga.";
    return "En el computador: haz clic en el ícono junto a la dirección de la página › Ubicación › Permitir, y recarga. En Windows también debe estar encendida en Configuración › Privacidad y seguridad › Ubicación.";
  }
  /* Mensaje claro según lo que pasó: { titulo, ayuda } */
  function mensajeError(err) {
    if (!window.isSecureContext) return { titulo: "La ubicación solo funciona cuando la página está publicada (https).", ayuda: "" };
    if (!navigator.geolocation) return { titulo: "Este navegador no puede dar tu ubicación.", ayuda: "" };
    if (err?.code === 1) return { titulo: "Tu ubicación está bloqueada en este navegador.", ayuda: comoActivar() + " (Los navegadores que vienen dentro de otras aplicaciones a veces no la comparten.)" };
    if (err?.code === 3) return { titulo: "Tu ubicación está tardando mucho.", ayuda: "Revisa que la ubicación del aparato esté encendida e inténtalo otra vez." };
    return { titulo: "No pudimos encontrar tu ubicación.", ayuda: esIphone || esAndroid ? "Revisa que la ubicación del teléfono esté encendida." : "En Windows revisa que esté encendida en Configuración › Privacidad y seguridad › Ubicación." };
  }
  const errorCon = (err) => { const m = mensajeError(err); return Object.assign(new Error(m.titulo), m, { codigo: err?.code }); };

  /* Cada vez que llega una posición del aparato */
  function nueva(p) {
    const n = { lat: p.coords.latitude, lon: p.coords.longitude, precision: p.coords.accuracy || 0, hora: Date.now() };
    // Una lectura mucho menos precisa que la que ya tenemos (y reciente) no sirve: se ignora
    if (pos && !pos.manual && n.precision > pos.precision * 3 && n.hora - pos.hora < 60000) return;
    const primera = !pos || pos.manual;
    pos = n;
    marcar("activa");
    window.MapaReal?.ponerYo(pos);
    dibujarYoCroquis();
    // La lista se reordena si la persona se movió más de 40 m (no en cada actualización del GPS)
    if (primera || !ultimaLista || metros(ultimaLista, pos) > 40) {
      ultimaLista = { ...pos };
      if (mpioActivo) { pintarOrden(); pintarListaNegocios(); }
    }
    if (primera) refrescarSugerencia();
    // Si hay una ruta abierta: borra lo ya recorrido y recalcula si la persona se salió del camino
    window.Rutas?.seguir(pos);
    // Ubicación muy aproximada (pasa en computadores sin GPS): se avisa una vez, si a los 6 s el GPS no la ha afinado
    if (primera && !avisoPrecision) setTimeout(() => {
      if (avisoPrecision || !pos || pos.manual || pos.precision <= 800) return;
      avisoPrecision = true;
      avisoMapa("Tu ubicación es aproximada (±" + textoDistancia(pos.precision) + "). " + (esIphone || esAndroid ? "Con el GPS encendido es más exacta." : "En el celular es mucho más exacta."), 7000);
    }, 6000);
  }

  /* Pide la ubicación del aparato. Dos lecturas a la vez:
     1) una rápida (la última conocida o por red), para mostrar el punto en 1-2 s;
     2) seguimiento con GPS, que afina el punto y lo mueve mientras la persona camina. */
  function iniciar() {
    if (pos && !pos.manual) return Promise.resolve(pos);
    if (esperando) return esperando;
    if (!disponible()) return Promise.reject(errorCon());
    marcar("buscando");
    esperando = new Promise((ok, mal) => {
      let terminado = false, fallos = 0;
      const listo = () => { if (!terminado && pos && !pos.manual) { terminado = true; ok(pos); } };
      const fallo = err => {
        if (terminado) return;
        fallos++;
        if (err.code === 1 || fallos >= 2) {
          terminado = true;
          navigator.geolocation.clearWatch(vigia);
          esperando = null;
          if (err.code === 1) permiso = "denied";
          marcar(pos ? "activa" : "");
          refrescarSugerencia();
          mal(errorCon(err));
        }
      };
      navigator.geolocation.getCurrentPosition(p => { nueva(p); listo(); }, fallo, { enableHighAccuracy: false, maximumAge: 120000, timeout: 12000 });
      vigia = navigator.geolocation.watchPosition(p => { nueva(p); listo(); }, fallo, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    });
    return esperando;
  }

  /* ¿En qué municipio está? (con la forma que haya cargada) */
  function municipioEn(p) {
    const [x, y] = proyectar(p.lat, p.lon);
    for (const m of MAPA.municipios) {
      let dentro = false;
      for (const s of dExacto(m).split(/(?=M)/)) {
        const a = s.replace(/[MZ]/g, "").split("L").filter(Boolean).map(q => q.split(",").map(Number));
        for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
          const [xi, yi] = a[i], [xj, yj] = a[j];
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
        }
      }
      if (dentro) return m.nombre;
    }
    return null;
  }

  /* Botón "Cerca de mí": lleva al municipio donde está la persona, con lo más cercano primero */
  async function cercaDeMi() {
    try { await iniciar(); } catch (e) { avisoMapa(e.titulo + " " + (e.ayuda || ""), 9000); return; }
    document.getElementById("mapa").scrollIntoView({ behavior: "smooth", block: "start" });
    const mpio = municipioEn(pos);
    ordenCerca = true;
    if (!mpio) {
      avisoMapa("Estás fuera de Norte de Santander. Igual verás a qué distancia está cada lugar.", 7000);
      if (mpioActivo) { pintarOrden(); pintarListaNegocios(); }
      return;
    }
    if (mpioActivo !== mpio) await entrarMunicipio(mpio);
    else { pintarOrden(); pintarListaNegocios(); }
    if (mpioActivo !== mpio) return;
    window.MapaReal?.ponerYo(pos);
    window.MapaReal?.centrarEn(pos);
    avisoMapa("Estás en " + mpio + ". En la lista te muestro primero lo más cercano.");
  }

  /* En el municipio que se está viendo: solo ordena la lista por cercanía (no cambia de municipio) */
  async function ordenarPorCercania() {
    try { await iniciar(); } catch (e) { refrescarSugerencia(); avisoMapa(e.titulo + " " + (e.ayuda || ""), 9000); return; }
    ordenCerca = true;
    pintarOrden();
    pintarListaNegocios();
    const mpio = municipioEn(pos);
    avisoMapa(mpio === mpioActivo ? "Listo: primero lo más cercano a ti." : "Estás " + (mpio ? "en " + mpio : "fuera de Norte de Santander") + ". Te muestro a qué distancia queda cada lugar de " + mpioActivo + ".", 6000);
  }

  /* Invitación en el panel: solo si todavía no hay ubicación del aparato */
  function refrescarSugerencia() {
    const caja = document.getElementById("sugerir-ubicacion");
    if (!caja) return;
    if ((pos && !pos.manual) || !disponible()) { caja.innerHTML = ""; return; }
    if (permiso === "denied") {
      caja.innerHTML = '<div class="sugerencia sugerencia--bloqueada"><b>Tu ubicación está bloqueada en este navegador.</b><span>' + escapar(comoActivar()) + "</span></div>";
      return;
    }
    const enMpio = !!mpioActivo;
    caja.innerHTML = '<div class="sugerencia"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9.5" r="2.6"/></svg><span>' +
      (enMpio ? "¿Estás por aquí? Activa tu ubicación y te muestro primero lo más cercano." : "¿Ya estás de paseo por Norte de Santander? Te muestro lo que tienes cerca.") +
      '</span><button type="button" class="boton">' + (enMpio ? "Usar mi ubicación" : "Ver lo que tengo cerca") + "</button></div>";
    caja.querySelector("button").addEventListener("click", () => (enMpio ? ordenarPorCercania() : cercaDeMi()));
  }

  /* Punto de salida marcado a mano en el mapa (cuando el navegador no da la ubicación o se quiere salir de otro sitio) */
  function fijarManual(p) {
    pos = { lat: p.lat, lon: p.lon, precision: 0, manual: true, hora: Date.now() };
    ultimaLista = { ...pos };
    marcar("activa");
    window.MapaReal?.ponerYo(pos);
    dibujarYoCroquis();
    if (mpioActivo) { pintarOrden(); pintarListaNegocios(); }
  }

  /* Si la persona ya dio permiso en una visita anterior, la ubicación se activa sola, sin preguntar */
  (async function revisarPermiso() {
    if (!disponible() || !navigator.permissions?.query) return;
    try {
      const st = await navigator.permissions.query({ name: "geolocation" });
      const aplicar = () => {
        permiso = st.state;
        if (st.state === "granted" && !(pos && !pos.manual)) iniciar().catch(() => {});
        refrescarSugerencia();
      };
      st.onchange = aplicar;
      aplicar();
    } catch (e) {}
  })();

  /* Espera (máx. "ms") a que el GPS dé una lectura con error menor a "limite" metros.
     La primera lectura suele venir de la red (o de hace un rato) y puede estar a cuadras. */
  function precisa(ms = 8000, limite = 40) {
    return new Promise(ok => {
      const fin = Date.now() + ms;
      const revisar = () => {
        if ((pos && !pos.manual && pos.precision <= limite) || Date.now() > fin) return ok(pos);
        setTimeout(revisar, 300);
      };
      revisar();
    });
  }

  return {
    get pos() { return pos; },
    iniciar,
    precisa,
    fijarManual,
    refrescarSugerencia,
    distancia: n => (pos && n && n.lat != null ? metros(pos, n) : null),
    /* Botón ◎ del mapa: si ya hay ubicación, centra el mapa en el punto azul */
    async centrar() {
      if (!pos) { await cercaDeMi(); return; }
      if (!window.MapaReal?.centrarEn(pos)) cercaDeMi();
    },
    cercaDeMi
  };
})();

window.Rutas = (function () {
  let actual = null;   // { n, carro, pie, modo }
  const tarjeta = () => document.getElementById("tarjeta-ruta");
  const ICONO_CARRO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 11l1.6-4.4A2.2 2.2 0 0 1 8.7 5h6.6a2.2 2.2 0 0 1 2.1 1.6L19 11a2 2 0 0 1 1.5 1.9V17a1 1 0 0 1-1 1h-.8a2.2 2.2 0 0 1-4.3 0H9.6a2.2 2.2 0 0 1-4.3 0h-.8a1 1 0 0 1-1-1v-4.1A2 2 0 0 1 5 11zm2.2-.2h9.6l-1.2-3.4a.8.8 0 0 0-.8-.5H9.2a.8.8 0 0 0-.8.5zM7 15.4a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zm10 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z"/></svg>';
  const ICONO_PIE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4" r="2.1" fill="currentColor"/><path d="M10 21l2-6.5 2.6 2.5V21M8.3 11.6l1.6-4 3.4.6 2.2 3.6 2.7.9M10 7.8L7 9.4l-1 3.2M12 14.5l-.9-4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const tiempo = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : ""); };
  const enlaceGoogle = (n, modo, desde) => `https://www.google.com/maps/dir/?api=1${desde ? `&origin=${desde.lat},${desde.lon}` : ""}&destination=${n.lat},${n.lon}&travelmode=${modo === "pie" ? "walking" : "driving"}`;
  const enlaceWaze = n => `https://www.waze.com/ul?ll=${n.lat},${n.lon}&navigate=yes`;

  async function pedir(perfil, a, b) {
    const r = await fetch(`${SERVIDOR_RUTAS}/routed-${perfil}/route/v1/driving/${a.lon.toFixed(6)},${a.lat.toFixed(6)};${b.lon.toFixed(6)},${b.lat.toFixed(6)}?overview=full&geometries=geojson`);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    if (j.code !== "Ok" || !j.routes?.length) throw new Error(j.message || "sin ruta");
    return j.routes[0];
  }

  function mostrarTarjeta(html) {
    const t = tarjeta();
    t.innerHTML = `<button class="cerrar" type="button" aria-label="Quitar la ruta">×</button>${html}`;
    t.querySelector(".cerrar").addEventListener("click", e => { e.stopPropagation(); quitar(); });
    t.classList.add("visible");
    ajustar();
  }

  /* Si se abre la ficha de otro lugar (o la lista de un grupo) mientras hay ruta, la tarjeta se recoge
     en una franja pequeña arriba para que nada quede encima de nada. Al cerrar la ficha, vuelve a abrirse. */
  function ajustar() {
    const t = tarjeta();
    if (!t) return;
    const tapada = !!actual && (ficha.classList.contains("visible") || document.getElementById("grupo-pop")?.classList.contains("visible"));
    t.classList.toggle("compacta", tapada);
  }
  new MutationObserver(ajustar).observe(ficha, { attributes: true, attributeFilter: ["class"] });
  const pop = document.getElementById("grupo-pop");
  if (pop) new MutationObserver(ajustar).observe(pop, { attributes: true, attributeFilter: ["class"] });
  // Tocar la franja recogida: se cierra la ficha y la ruta vuelve a verse completa
  tarjeta()?.addEventListener("click", e => {
    if (!tarjeta().classList.contains("compacta") || e.target.closest(".cerrar")) return;
    cerrarFicha();
    cerrarGrupo();
  });
  const cabeza = n => `<div class="ruta-destino">${insigniaNegocio(n.tipo, 38)}<div><small>Cómo llegar a</small><b>${escapar(n.nombre)}</b></div></div>`;

  /* Marcar en el mapa el punto de salida */
  async function marcarSalida(n) {
    actual = { n, cargando: true };
    mostrarTarjeta(cabeza(n) + `<p class="ruta-espera"><span class="punto-guia"></span>Toca el mapa en el sitio desde donde sales.</p>
      <div class="ruta-acciones"><button type="button" class="enlace-boton" data-a="cancelar">Cancelar</button></div>`);
    tarjeta().querySelector('[data-a="cancelar"]').addEventListener("click", quitar);
    const p = await window.MapaReal?.elegirPunto();
    if (!p || actual?.n !== n) return;
    Ubicacion.fijarManual(p);
    trazar(n);
  }

  async function trazar(n) {
    if (n.aprox || n.lat == null) return;
    actual = { n, cargando: true };
    cerrarFicha();
    mostrarTarjeta(cabeza(n) + `<p class="ruta-espera"><span class="girando"></span>Buscando dónde estás…</p>`);
    let desde;
    try { desde = Ubicacion.pos?.manual ? Ubicacion.pos : await Ubicacion.iniciar(); } catch (e) {
      if (actual?.n !== n) return;
      const puedeMarcar = window.MapaReal?.estaVisible();
      mostrarTarjeta(cabeza(n) + `<p class="ruta-error">${escapar(e.titulo || e.message)}</p>${e.ayuda ? `<p class="ruta-ayuda">${escapar(e.ayuda)}</p>` : ""}
        ${puedeMarcar ? `<p class="ruta-alterna">También puedes marcar en el mapa desde dónde sales:</p>` : ""}
        <div class="ruta-viaje">
          ${puedeMarcar ? `<button type="button" class="boton" data-a="marcar">Marcar mi salida en el mapa</button>` : ""}
          <a class="boton ${puedeMarcar ? "boton--claro" : ""}" target="_blank" rel="noopener" href="${enlaceGoogle(n, "carro")}">${puedeMarcar ? "Google Maps" : "Abrir en Google Maps"}</a>
        </div>
        <div class="ruta-acciones"><button type="button" class="enlace-boton" data-a="otra">Intentar otra vez con mi ubicación</button></div>`);
      tarjeta().querySelector('[data-a="marcar"]')?.addEventListener("click", () => marcarSalida(n));
      tarjeta().querySelector('[data-a="otra"]').addEventListener("click", () => trazar(n));
      return;
    }
    if (actual?.n !== n) return;
    // La primera lectura puede ser la de la red (a cuadras): se esperan unos segundos a que el GPS la afine
    if (!desde.manual && desde.precision > 40) {
      mostrarTarjeta(cabeza(n) + `<p class="ruta-espera"><span class="girando"></span>Afinando tu ubicación…</p>`);
      desde = (await Ubicacion.precisa(8000, 40)) || desde;
      if (actual?.n !== n) return;
    }
    mostrarTarjeta(cabeza(n) + `<p class="ruta-espera"><span class="girando"></span>Calculando el camino…</p>`);
    const caminos = await calcular(desde, n);
    if (actual?.n !== n) return;
    if (!caminos) {
      mostrarTarjeta(cabeza(n) + `<p class="ruta-error">No pudimos calcular el camino en este momento.</p>
        <div class="ruta-viaje"><a class="boton" target="_blank" rel="noopener" href="${enlaceGoogle(n, "carro", desde)}">Abrir en Google Maps</a></div>`);
      return;
    }
    actual = { n, desde: { ...desde }, ...caminos, modo: caminos.pie.distance < 1200 ? "pie" : "carro", manual: !!desde.manual, idx: 0, fuera: 0, recalculado: Date.now() };
    pintar(true);
  }

  /* Pide el camino en carro y a pie. Devuelve { carro, pie } o null si no hay ninguno */
  async function calcular(desde, n) {
    const [rc, rp] = await Promise.allSettled([pedir("car", desde, n), pedir("foot", desde, n)]);
    let carro = rc.status === "fulfilled" ? rc.value : null, pie = rp.status === "fulfilled" ? rp.value : null;
    if (!carro && !pie) return null;
    // A pie: si el servicio da una vuelta absurda (pasa en vías sin datos peatonales), se usa el camino en carro a paso de caminante
    if (carro && (!pie || pie.distance > carro.distance * 1.8)) pie = { ...carro, duration: carro.distance / 1.25, porVia: true };
    if (!carro) carro = { ...pie, duration: pie.duration / 6 };
    return { carro, pie };
  }

  /* ---------- Seguimiento mientras la persona avanza ----------
     Con cada posición nueva del GPS:
     - busca el punto del camino más cercano y borra lo que ya quedó atrás;
     - si la persona está lejos del camino en dos lecturas seguidas (se pasó una cuadra,
       tomó otra calle), pide un camino nuevo desde donde está (máx. uno cada 10 s);
     - al llegar, avisa y quita la línea. */
  const aXY = (o, c) => [(c[0] - o.lon) * 111320 * Math.cos(o.lat * Math.PI / 180), (c[1] - o.lat) * 110540];
  function masCercano(coords, p, desde) {
    let mejor = { d: Infinity, i: desde, punto: coords[desde] };
    for (let i = Math.max(0, desde); i < coords.length - 1; i++) {
      const [ax, ay] = aXY(p, coords[i]), [bx, by] = aXY(p, coords[i + 1]);
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
      const d = Math.hypot(ax + dx * t, ay + dy * t);
      if (d < mejor.d) mejor = { d, i, punto: [coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t, coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t] };
    }
    return mejor;
  }
  const largo = cs => { let s = 0; for (let i = 1; i < cs.length; i++) s += metros({ lon: cs[i - 1][0], lat: cs[i - 1][1] }, { lon: cs[i][0], lat: cs[i][1] }); return s; };
  const caminoDe = a => [...(a.modo === "pie" ? a.pie : a.carro).geometry.coordinates, [a.n.lon, a.n.lat]];

  function seguir(p) {
    const a = actual;
    if (!a || !a.carro || a.manual || a.llego || a.recalculando || p.manual || !window.MapaReal?.estaVisible()) return;
    const n = a.n, r = a.modo === "pie" ? a.pie : a.carro;
    // ¿Llegó?
    if (metros(p, n) <= Math.max(25, Math.min(p.precision, 45))) {
      a.llego = true;
      window.MapaReal.actualizarRuta(null);
      const res = tarjeta().querySelector(".ruta-resumen");
      if (res) res.innerHTML = "<b>¡Llegaste!</b>";
      avisoMapa("¡Llegaste a " + n.nombre + "!", 6000);
      return;
    }
    const coords = caminoDe(a);
    // Se busca desde un poco antes del último punto alcanzado: así no "salta" a otra parte del camino que pase cerca
    const c = masCercano(coords, p, Math.max(0, a.idx - 3));
    const tolerancia = Math.max(40, Math.min(p.precision * 1.5, 90));
    if (c.d > tolerancia && p.precision <= 120) {
      a.fuera++;
      if (a.fuera >= 2 && Date.now() - a.recalculado > 10000) { recalcular(p); return; }
    } else {
      a.fuera = 0;
      a.idx = c.i;
    }
    // Lo que falta: desde el punto azul, pasando por el punto del camino más cercano, hasta el lugar
    const falta = [c.punto, ...coords.slice(c.i + 1)];
    window.MapaReal.actualizarRuta([[p.lon, p.lat], ...falta], a.modo);
    // Tiempo y distancia que quedan
    const m = largo(falta), seg = r.duration * Math.min(1, m / Math.max(1, r.distance));
    const res = tarjeta().querySelector(".ruta-resumen");
    if (res) { res.querySelector("b").textContent = tiempo(seg); res.querySelector("span").textContent = "· " + textoDistancia(m); }
    const btn = tarjeta().querySelector(`.ruta-modos button[data-m="${a.modo}"]`);
    if (btn) { btn.querySelector("b").textContent = tiempo(seg); btn.querySelector("small").textContent = (a.modo === "pie" ? "A pie · " : "En carro · ") + "faltan " + textoDistancia(m); }
  }

  async function recalcular(p) {
    const a = actual;
    a.recalculando = true;
    a.recalculado = Date.now();
    avisoMapa("Tomaste otro camino: buscando la ruta desde donde estás…", 3500);
    const caminos = await calcular(p, a.n);
    a.recalculando = false;
    a.recalculado = Date.now();
    a.fuera = 0;
    if (actual !== a || !caminos) return;   // si falla, se queda el camino anterior y se vuelve a intentar luego
    Object.assign(a, caminos, { desde: { ...p }, idx: 0 });
    pintar(false);
  }

  function pintar(encuadrar) {
    const { n, carro, pie, modo, desde } = actual, r = modo === "pie" ? pie : carro;
    actual.idx = 0;
    mostrarTarjeta(cabeza(n) + `
      <div class="ruta-resumen">${modo === "pie" ? ICONO_PIE : ICONO_CARRO}<b>${tiempo(r.duration)}</b><span>· ${textoDistancia(r.distance)}</span><em>Ver ruta</em></div>
      <div class="ruta-modos" role="tablist">
        <button type="button" role="tab" data-m="carro" class="${modo === "carro" ? "activo" : ""}" aria-selected="${modo === "carro"}">${ICONO_CARRO}<span><b>${tiempo(carro.duration)}</b><small>En carro · ${textoDistancia(carro.distance)}</small></span></button>
        <button type="button" role="tab" data-m="pie" class="${modo === "pie" ? "activo" : ""}" aria-selected="${modo === "pie"}">${ICONO_PIE}<span><b>${tiempo(pie.duration)}</b><small>A pie · ${textoDistancia(pie.distance)}</small></span></button>
      </div>
      <div class="ruta-viaje">
        <a class="boton" target="_blank" rel="noopener" href="${enlaceGoogle(n, modo, desde)}">Iniciar viaje en Google Maps</a>
        ${modo === "carro" ? `<a class="boton boton--waze" target="_blank" rel="noopener" href="${enlaceWaze(n)}">Waze</a>` : ""}
      </div>
      <div class="ruta-acciones">${Ubicacion.pos?.manual ? "<span>Salida marcada por ti en el mapa ·</span>" : ""}${window.MapaReal?.estaVisible() ? `<button type="button" class="enlace-boton" data-a="salida">Cambiar el punto de salida</button>` : ""}</div>
      <p class="ruta-nota">${pie.porVia && modo === "pie" ? "Camino a pie aproximado, por la vía. " : ""}Tu ubicación no se guarda: solo se usa para calcular este camino.</p>`);
    tarjeta().querySelector('[data-a="salida"]')?.addEventListener("click", () => { window.MapaReal?.quitarRuta(); marcarSalida(n); });
    tarjeta().querySelectorAll(".ruta-modos button").forEach(b => b.addEventListener("click", () => {
      if (actual.modo === b.dataset.m) return;
      actual.modo = b.dataset.m;
      pintar(true);
    }));
    if (encuadrar) window.MapaReal?.mostrarRuta(r.geometry, modo, [desde.lon, desde.lat], [n.lon, n.lat], tarjeta().offsetHeight);
    else window.MapaReal?.actualizarRuta([[desde.lon, desde.lat], ...r.geometry.coordinates, [n.lon, n.lat]], modo);
    // Si la persona ya avanzó (p. ej. cambió de carro a pie a mitad de camino), se recorta de una vez
    const yo = Ubicacion.pos;
    if (yo && !yo.manual && !actual.manual && metros(yo, desde) > 15) seguir(yo);
  }

  function quitar() {
    window.MapaReal?.cancelarEleccion();
    if (!actual) return;
    actual = null;
    tarjeta()?.classList.remove("visible", "compacta");
    window.MapaReal?.quitarRuta();
  }

  return { trazar, quitar, seguir, get activa() { return !!actual; } };
})();

document.getElementById("boton-ubicacion")?.addEventListener("click", () => Ubicacion.cercaDeMi());
