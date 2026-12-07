/* ============================================================
   Estilo del mapa real (nivel municipio), con la paleta de la página.
   Datos: OpenStreetMap, esquema OpenMapTiles. Las teselas de Norte de Santander y las letras
   (Noto Sans) vienen dentro de la página (carpeta mapa-base/, sacadas de OpenFreeMap): así no
   depende de otro sitio y carga más rápido. Si esa carpeta no está, usa OpenFreeMap en línea.
   ============================================================ */
window.estiloMapaReal = function (enLinea = false) {
  const nombre = ["coalesce", ["get", "name:es"], ["get", "name:latin"], ["get", "name"]];
  const ancho = (pares) => ["interpolate", ["exponential", 1.5], ["zoom"], ...pares];
  const clases = (...c) => ["match", ["get", "class"], c, true, false];

  const P = {
    fondo: "#f5f0e3", bosque: "#d5e4c3", pasto: "#e2eacd", parque: "#cbe1b8", parqueBorde: "#b3d29c",
    agua: "#b5d5e6", rio: "#9cc6dd", edificio: "#e7ddcb", edificioBorde: "#d8cab0",
    residencial: "#efe7d4", comercio: "#f1e2cf", via: "#ffffff", viaBorde: "#e1d5bb",
    media: "#fff4d4", mediaBorde: "#e2c788", principal: "#ffe2a0", principalBorde: "#d6ab55",
    autopista: "#f8c86f", autopistaBorde: "#c48a35", texto: "#1e2b24", textoSuave: "#5b5648", halo: "#ffffff"
  };

  const vias = [
    // [id, clases, colorBorde, colorRelleno, minzoom, anchos (zoom, px)...]
    ["vias-menores", ["minor", "service"], P.viaBorde, P.via, 12, [12, 0.6, 14, 2.5, 16, 7, 18, 16]],
    ["vias-medias", ["secondary", "tertiary"], P.mediaBorde, P.media, 9, [9, 0.6, 12, 2, 14, 4.5, 16, 10, 18, 20]],
    ["vias-principales", ["primary", "trunk"], P.principalBorde, P.principal, 6, [6, 0.6, 9, 1.6, 12, 3.2, 14, 6, 16, 12, 18, 24]],
    ["vias-autopista", ["motorway"], P.autopistaBorde, P.autopista, 5, [5, 0.8, 9, 2, 12, 4, 14, 7, 16, 14, 18, 26]]
  ];

  const capas = [
    { id: "fondo", type: "background", paint: { "background-color": P.fondo } },
    { id: "bosque", type: "fill", source: "omt", "source-layer": "landcover", filter: clases("wood", "forest"), paint: { "fill-color": P.bosque, "fill-opacity": 0.75 } },
    { id: "pasto", type: "fill", source: "omt", "source-layer": "landcover", filter: clases("grass", "scrub", "farmland", "wetland"), paint: { "fill-color": P.pasto, "fill-opacity": 0.6 } },
    { id: "residencial", type: "fill", source: "omt", "source-layer": "landuse", minzoom: 10, filter: clases("residential", "suburb", "neighbourhood"), paint: { "fill-color": P.residencial, "fill-opacity": 0.7 } },
    { id: "comercio", type: "fill", source: "omt", "source-layer": "landuse", minzoom: 12, filter: clases("commercial", "retail", "industrial"), paint: { "fill-color": P.comercio, "fill-opacity": 0.7 } },
    { id: "parques", type: "fill", source: "omt", "source-layer": "park", paint: { "fill-color": P.parque, "fill-outline-color": P.parqueBorde, "fill-opacity": 0.85 } },
    { id: "parques-landuse", type: "fill", source: "omt", "source-layer": "landuse", minzoom: 12, filter: clases("park", "pitch", "playground", "garden", "cemetery", "stadium"), paint: { "fill-color": P.parque, "fill-opacity": 0.8 } },
    { id: "agua", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": P.agua } },
    { id: "rios", type: "line", source: "omt", "source-layer": "waterway", paint: { "line-color": P.rio, "line-width": ["interpolate", ["linear"], ["zoom"], 8, ["match", ["get", "class"], "river", 1.2, 0.4], 14, ["match", ["get", "class"], "river", 4, 1.2], 18, ["match", ["get", "class"], "river", 10, 3]] } },
    { id: "pistas", type: "fill", source: "omt", "source-layer": "aeroway", minzoom: 11, paint: { "fill-color": "#e6dfd0" } },
    { id: "edificios", type: "fill", source: "omt", "source-layer": "building", minzoom: 14, paint: { "fill-color": P.edificio, "fill-outline-color": P.edificioBorde, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 0.85] } },
    { id: "senderos", type: "line", source: "omt", "source-layer": "transportation", minzoom: 14, filter: clases("path", "track"), paint: { "line-color": "#c4b38c", "line-width": 1, "line-dasharray": [2, 1.5] } },
    { id: "ferrocarril", type: "line", source: "omt", "source-layer": "transportation", filter: clases("rail"), paint: { "line-color": "#b1a998", "line-width": 1.2, "line-dasharray": [3, 2] } },
    // Bordes de todas las vías primero, luego los rellenos: así los cruces se ven limpios
    ...vias.map(([id, cs, borde, , minzoom, a]) => ({ id: id + "-borde", type: "line", source: "omt", "source-layer": "transportation", minzoom, filter: ["all", clases(...cs), ["!=", ["get", "brunnel"], "tunnel"]],
      layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": borde, "line-width": ancho(a.map((v, i) => (i % 2 ? v * 1.35 + 1 : v))) } })),
    ...vias.map(([id, cs, , relleno, minzoom, a]) => ({ id, type: "line", source: "omt", "source-layer": "transportation", minzoom, filter: ["all", clases(...cs), ["!=", ["get", "brunnel"], "tunnel"]],
      layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": relleno, "line-width": ancho(a) } })),
    { id: "limite-pais", type: "line", source: "omt", "source-layer": "boundary", filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]], paint: { "line-color": "#9c7a4a", "line-width": 1.6, "line-dasharray": [4, 2] } },
    // ----- Nombres -----
    { id: "nombres-agua", type: "symbol", source: "omt", "source-layer": "water_name", layout: { "text-field": nombre, "text-font": ["Noto Sans Italic"], "text-size": 12 }, paint: { "text-color": "#4b84a2", "text-halo-color": P.halo, "text-halo-width": 1.2 } },
    { id: "nombres-rios", type: "symbol", source: "omt", "source-layer": "waterway", minzoom: 12, layout: { "symbol-placement": "line", "text-field": nombre, "text-font": ["Noto Sans Italic"], "text-size": 11 }, paint: { "text-color": "#4b84a2", "text-halo-color": P.halo, "text-halo-width": 1.2 } },
    { id: "nombres-parques", type: "symbol", source: "omt", "source-layer": "poi", minzoom: 15, filter: clases("park", "garden"), layout: { "text-field": nombre, "text-font": ["Noto Sans Italic"], "text-size": 11, "text-max-width": 8 }, paint: { "text-color": "#4f7d3d", "text-halo-color": P.halo, "text-halo-width": 1.2 } },
    { id: "nombres-calles", type: "symbol", source: "omt", "source-layer": "transportation_name", minzoom: 13, layout: { "symbol-placement": "line", "text-field": nombre, "text-font": ["Noto Sans Regular"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 13, 10, 17, 13], "symbol-spacing": 320 }, paint: { "text-color": P.textoSuave, "text-halo-color": P.halo, "text-halo-width": 1.5 } },
    { id: "nombres-barrios", type: "symbol", source: "omt", "source-layer": "place", minzoom: 12, filter: clases("suburb", "neighbourhood", "quarter"), layout: { "text-field": nombre, "text-font": ["Noto Sans Regular"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 12, 10, 16, 13], "text-transform": "uppercase", "text-letter-spacing": 0.08, "text-max-width": 7 }, paint: { "text-color": "#8a826f", "text-halo-color": P.halo, "text-halo-width": 1.4 } },
    { id: "nombres-veredas", type: "symbol", source: "omt", "source-layer": "place", minzoom: 10, filter: clases("village", "hamlet", "isolated_dwelling"), layout: { "text-field": nombre, "text-font": ["Noto Sans Bold"], "text-size": 12 }, paint: { "text-color": "#3d4a42", "text-halo-color": P.halo, "text-halo-width": 1.6 } },
    { id: "nombres-pueblos", type: "symbol", source: "omt", "source-layer": "place", filter: clases("city", "town"), layout: { "text-field": nombre, "text-font": ["Noto Sans Bold"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 8, 12, 14, 17] }, paint: { "text-color": P.texto, "text-halo-color": P.halo, "text-halo-width": 2 } }
  ];

  // Dirección completa de la carpeta html/ (MapLibre necesita direcciones completas)
  const aqui = location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, "");
  const creditos = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · Datos <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
  return {
    version: 8,
    glyphs: enLinea ? "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf" : aqui + "mapa-base/fuentes/{fontstack}/{range}.pbf",
    sources: { omt: enLinea
      ? { type: "vector", url: "https://tiles.openfreemap.org/planet", attribution: creditos }
      // Copia local: zooms 5-11 en toda la región; 12-14 (calles y edificios) solo dentro de Norte de Santander y un margen
      : { type: "vector", tiles: [aqui + "mapa-base/teselas/{z}/{x}/{y}.pbf"], minzoom: 5, maxzoom: 14, bounds: [-74.94, 5.57, -70.74, 10.6], attribution: creditos } },
    layers: capas
  };
};
