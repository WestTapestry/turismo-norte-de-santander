/* ============================================================
   Idioma: español (original) / inglés.
   La página se escribe en español; si se elige inglés, este archivo
   traduce lo que aparece en pantalla (textos fijos y los que se van
   pintando) con el diccionario de abajo. Los nombres propios (lugares,
   municipios, subregiones) y los datos de cada sitio no se traducen.
   Se carga en <head>, antes que todo, para que no se vea el español
   ni un instante. Al cambiar con el botón NO se recarga la página:
   se traduce en vivo (o se devuelven los textos originales).
   Elegir idioma: botón ES | EN del encabezado, o ?lang=en / ?lang=es.
   Lo elegido se recuerda en este navegador (localStorage).
   ============================================================ */
(function () {
  const CLAVE = "turismo-idioma";
  const pedido = new URLSearchParams(location.search).get("lang");
  let guardado = null;
  try { guardado = localStorage.getItem(CLAVE); } catch (e) {}
  // Sin preferencia guardada: español si el navegador usa español; si no, inglés (turistas extranjeros)
  const delNavegador = (navigator.languages || [navigator.language || "es"]).some(l => /^es\b/i.test(l)) ? "es" : "en";
  let idioma = pedido === "en" || pedido === "es" ? pedido : guardado === "en" || guardado === "es" ? guardado : delNavegador;
  window.IDIOMA = idioma;
  document.documentElement.lang = idioma;


  /* ---------- Diccionario (texto exacto en español → inglés) ---------- */
  const EN = {
    // Encabezado, portada y secciones
    "Norte de Santander · Turismo por subregiones": "Norte de Santander · Tourism by subregion",
    "Turismo por subregiones": "Tourism by subregion",
    "Mapa": "Map", "Subregiones": "Subregions", "Códigos QR": "QR codes",
    "Estás explorando una subregión": "You are exploring a subregion",
    "Ver todo Norte de Santander": "See all of Norte de Santander",
    "6 subregiones · 40 municipios": "6 subregions · 40 municipalities",
    "Descubre Norte de Santander,": "Discover Norte de Santander,",
    "subregión por subregión": "one subregion at a time",
    "Elige una subregión y un municipio: encuentra dónde dormir y dónde comer, mira qué tienes cerca y cómo llegar.": "Pick a subregion and a town: find where to stay and where to eat, see what's near you and how to get there.",
    "Explorar el mapa": "Explore the map",
    "¡Hola! Soy Anteo.": "Hi! I'm Anteo.", "¿Exploramos juntos?": "Shall we explore together?",
    "Mapa interactivo": "Interactive map",
    "¿Por dónde quieres empezar?": "Where would you like to start?",
    "Cada color es una subregión. Pasa el cursor para ver sus municipios y haz clic para entrar.": "Each color is a subregion. Hover to see its towns and click to go in.",
    "Las subregiones": "The subregions",
    "Seis regiones, un mismo departamento": "Six regions, one department",
    "Cada subregión tiene un municipio sede donde Anteo te espera con un código QR.": "Each subregion has a main town where Anteo waits for you with a QR code.",
    "Ver en el mapa": "See on the map",
    "¡Hola! ¡Búscame en las sedes!": "Hi! Look for me in the main towns!",
    "Siempre buscando lugares nuevos…": "Always looking for new places…",
    "¡Sonríe! Esta va para el recuerdo.": "Smile! This one's for the memories.",
    "Según el mapa, falta poquito…": "According to the map, we're almost there…",
    "¡Llegamos! ¡Qué belleza!": "We made it! How beautiful!",
    "Tu guía": "Your guide", "Hola, soy Anteo": "Hi, I'm Anteo",
    "Soy un oso de anteojos explorador, como los que viven en los bosques de niebla de Norte de Santander. Me vas a encontrar en cada municipio sede de las subregiones, con mi morral listo para la aventura.": "I'm an explorer spectacled bear, like the ones living in the cloud forests of Norte de Santander. You'll find me in the main town of every subregion, with my backpack ready for adventure.",
    "Donde me veas, hay un código QR: escanéalo y te llevo directo a los lugares de esa subregión.": "Wherever you see me there's a QR code: scan it and I'll take you straight to the places in that subregion.",
    "¿Cómo funciona?": "How does it work?",
    "Códigos QR en las sedes": "QR codes in the main towns",
    "Escanea y explora donde estás": "Scan and explore where you are",
    "Encuentra a Anteo": "Find Anteo",
    "En Cúcuta, Salazar de las Palmas, Sardinata, Ocaña, Bochalema y Pamplona hay un Anteo con su código QR.": "In Cúcuta, Salazar de las Palmas, Sardinata, Ocaña, Bochalema and Pamplona there's an Anteo with his QR code.",
    "Escanea el código": "Scan the code",
    "Usa la cámara de tu celular. No necesitas descargar ninguna aplicación.": "Use your phone's camera. You don't need to download any app.",
    "Explora tu subregión": "Explore your subregion",
    "Se abre el mapa directo en la subregión donde estás, con sus municipios y lugares para visitar.": "The map opens right on the subregion you're in, with its towns and places to visit.",
    // Pie de página y privacidad
    "Proyecto desarrollado por": "Project developed by",
    "de la Universidad Simón Bolívar para la Secretaría de Turismo de Norte de Santander.": "of Universidad Simón Bolívar for the Tourism Office of Norte de Santander.",
    "Diseño y desarrollo web:": "Web design and development:",
    "Límites municipales: Marco Geoestadístico Nacional, DANE (2020), vía geoBoundaries.": "Municipal boundaries: National Geostatistical Framework, DANE (2020), via geoBoundaries.",
    "Mapa de calles: © OpenStreetMap · OpenMapTiles · OpenFreeMap. Rutas: servicio de OpenStreetMap (FOSSGIS).": "Street map: © OpenStreetMap · OpenMapTiles · OpenFreeMap. Routes: OpenStreetMap routing service (FOSSGIS).",
    "Aviso de privacidad": "Privacy notice",
    "Esta página no pide registro, no usa cookies de seguimiento ni guarda datos personales.": "This site asks for no sign-up, uses no tracking cookies and stores no personal data.",
    "Tu ubicación": "Your location",
    "Solo se usa si tú lo permites (botón «Cerca de mí» o «Cómo llegar») y únicamente dentro de tu navegador, para mostrarte el punto azul, la distancia a cada lugar y el camino. No se guarda ni se envía a la Gobernación.": "It's only used if you allow it («Near me» or «Directions» buttons) and only inside your browser, to show the blue dot, the distance to each place and the way there. It isn't stored or sent to the Government.",
    "Al pedir una ruta, el punto de salida y el de llegada se envían al servicio público de rutas de OpenStreetMap (FOSSGIS, Alemania) solo para calcular el camino. Si eliges «Iniciar viaje», se abre Google Maps o Waze, que tienen sus propias políticas.": "When you ask for directions, the start and end points are sent to OpenStreetMap's public routing service (FOSSGIS, Germany) only to calculate the route. If you choose «Start trip», Google Maps or Waze opens, with their own policies.",
    "Lo que se guarda en tu equipo": "What is stored on your device",
    "Solo el idioma que elijas (español o inglés), para recordarlo en tu próxima visita. Puedes borrarlo limpiando los datos del sitio en tu navegador.": "Only the language you pick (Spanish or English), to remember it on your next visit. You can delete it by clearing this site's data in your browser.",
    "Responsable": "Data controller",
    "Secretaría de Turismo de Norte de Santander. Tratamiento de datos conforme a la Ley 1581 de 2012 de protección de datos personales.": "Tourism Office of Norte de Santander. Data handled under Colombian Law 1581 of 2012 on personal data protection.",
    // Buscador y ubicación
    "Busca un municipio, un hotel o un restaurante…": "Search for a town, a hotel or a restaurant…",
    "Buscar en el mapa": "Search the map", "Resultados": "Results",
    "Usar mi ubicación para ver lo que está cerca": "Use my location to see what's nearby",
    "Cerca de mí": "Near me", "Mi ubicación": "My location", "Buscando…": "Locating…", "Mostrar mi ubicación": "Show my location",
    "Subregión": "Subregion", "Municipio": "Town",
    // Mapa
    "← Todo Norte de Santander": "← All of Norte de Santander",
    "Mapa de las subregiones de Norte de Santander": "Map of the subregions of Norte de Santander",
    "Mapa del municipio con calles": "Town map with streets",
    "Lugares en este punto": "Places at this spot",
    "Hoteles": "Hotels", "Restaurantes": "Restaurants",
    "Haz clic para entrar": "Click to go in", "Toca otra vez para entrar": "Tap again to go in",
    "Sede:": "Main town:", "Sede": "Main town",
    "toca para ver": "tap to see",
    "Acercar": "Zoom in", "Alejar": "Zoom out", "Créditos del mapa": "Map credits", "Orientar al norte": "Reset north",
    "Datos": "Data", "Cerrar": "Close", "Map": "Map",
    "No tienen ubicación exacta: se muestran en el casco urbano.": "No exact location: shown in the town center.",
    "Están en el mismo punto del mapa.": "They're at the same spot on the map.",
    "Usa dos dedos para mover el mapa": "Use two fingers to move the map",
    // Paneles
    "¡Hola, soy": "Hi, I'm", "! Pasa el cursor por el mapa y elige la subregión que quieres explorar.": "! Hover over the map and pick the subregion you want to explore.",
    "Norte de Santander tiene 40 municipios agrupados en 6 subregiones.": "Norte de Santander has 40 towns grouped into 6 subregions.",
    "Toca un municipio, en el mapa o aquí, para ver sus hoteles y restaurantes.": "Tap a town, on the map or here, to see its hotels and restaurants.",
    "¡Bienvenido a": "Welcome to", "! Mira dónde dormir y dónde comer por aquí.": "! See where to stay and where to eat around here.",
    "Todavía no tengo hoteles ni restaurantes registrados en": "I don't have hotels or restaurants listed yet in", ". ¡Pronto los agregamos!": ". We'll add them soon!",
    "hoteles": "hotels", "restaurantes": "restaurants", "hotel": "hotel", "restaurante": "restaurant",
    "Tipo de comida": "Type of food", "Todas": "All", "Todos": "All", "Ordenar": "Sort", "De la A a la Z": "A to Z", "Más cerca de mí": "Closest to me",
    "Abierto": "Open", "Cerrado": "Closed",
    "Mmm… aún no hay lugares de este tipo aquí.": "Hmm… no places of this type here yet.",
    "Datos de OpenStreetMap y fuentes públicas (diciembre de 2026). Horarios y teléfonos pueden cambiar: confírmalos antes de ir.": "Data from OpenStreetMap and public sources (December 2026). Hours and phone numbers may change: check before you go.",
    "Datos de OpenStreetMap y fuentes públicas (diciembre de 2026). Los que dicen \"ubicación aproximada\" no salen en el mapa porque no tienen dirección exacta. Horarios y teléfonos pueden cambiar: confírmalos antes de ir.": "Data from OpenStreetMap and public sources (December 2026). Places marked \"approximate location\" aren't on the map because they have no exact address. Hours and phone numbers may change: check before you go.",
    "¿Estás por aquí? Activa tu ubicación y te muestro primero lo más cercano.": "Are you around here? Turn on your location and I'll show you the closest places first.",
    "¿Ya estás de paseo por Norte de Santander? Te muestro lo que tienes cerca.": "Already traveling around Norte de Santander? I'll show you what's near you.",
    "Usar mi ubicación": "Use my location", "Ver lo que tengo cerca": "See what's near me",
    "Ver las 6 subregiones": "See the 6 subregions",
    // Tipos de lugar y de comida
    "Hotel": "Hotel", "Restaurante": "Restaurant", "Hospedaje": "Lodging", "Hostal": "Hostel", "Cabaña": "Cabin",
    "Comida típica": "Local food", "Carnes y parrilla": "Grill & steaks", "Parrilla": "Grill", "Hamburguesas": "Burgers", "Pizzería": "Pizza",
    "Pollo": "Chicken", "Comida italiana": "Italian", "Comida francesa": "French", "Comida española": "Spanish", "Comida china": "Chinese",
    "Crepes": "Crêpes", "Café": "Café", "Pescados": "Fish & seafood", "Sándwiches": "Sandwiches", "Desayunos": "Breakfast", "Pastas": "Pasta",
    "ubicación aproximada": "approximate location",
    // Ficha
    "Dirección": "Address", "Teléfono": "Phone", "Horario": "Hours", "Sitio web": "Website", "Correo": "Email",
    "Fuente:": "Source:", "Cómo llegar": "Directions", "Compartir": "Share", "Compartir este lugar": "Share this place",
    "Buscar en Google Maps": "Search on Google Maps",
    "No tiene ubicación exacta en el mapa: está en el casco urbano.": "No exact location on the map: it's in the town center.",
    "✓ ¡Enlace copiado!": "✓ Link copied!",
    "Abierto ahora": "Open now", "Cerrado ahora": "Closed now", "Abierto las 24 horas": "Open 24 hours", "Abierto 24 horas": "Open 24 hours",
    // Ruta
    "Cómo llegar a": "Directions to", "Quitar la ruta": "Remove route", "Ver ruta": "See route", "Estás aquí": "You are here",
    "Buscando dónde estás…": "Finding where you are…", "Calculando el camino…": "Calculating the route…",
    "Afinando tu ubicación…": "Pinpointing your location…", "¡Llegaste!": "You're here!",
    "Tomaste otro camino: buscando la ruta desde donde estás…": "You took another way: finding the route from where you are…",
    "En carro": "By car", "A pie": "On foot", "Iniciar viaje en Google Maps": "Start trip in Google Maps",
    "Cambiar el punto de salida": "Change starting point", "Salida marcada por ti en el mapa ·": "Start point set by you on the map ·",
    "Tu ubicación no se guarda: solo se usa para calcular este camino.": "Your location isn't stored: it's only used to calculate this route.",
    "Camino a pie aproximado, por la vía.": "Approximate walking route, along the road.",
    "No pudimos calcular el camino en este momento.": "We couldn't calculate the route right now.",
    "Abrir en Google Maps": "Open in Google Maps", "Google Maps": "Google Maps",
    "También puedes marcar en el mapa desde dónde sales:": "You can also mark on the map where you're starting from:",
    "Marcar mi salida en el mapa": "Mark my starting point on the map",
    "Intentar otra vez con mi ubicación": "Try again with my location",
    "Toca el mapa en el sitio desde donde sales.": "Tap the map where you're starting from.",
    "Cancelar": "Cancel",
    // Mensajes de ubicación
    "Tu ubicación está bloqueada en este navegador.": "Location is blocked in this browser.",
    "Tu ubicación está tardando mucho.": "Your location is taking too long.",
    "No pudimos encontrar tu ubicación.": "We couldn't find your location.",
    "Este navegador no puede dar tu ubicación.": "This browser can't share your location.",
    "La ubicación solo funciona cuando la página está publicada (https).": "Location only works when the site is published (https).",
    "Revisa que la ubicación del aparato esté encendida e inténtalo otra vez.": "Check that location is turned on and try again.",
    "Revisa que la ubicación del teléfono esté encendida.": "Check that your phone's location is turned on.",
    "En Windows revisa que esté encendida en Configuración › Privacidad y seguridad › Ubicación.": "On Windows, check it's on in Settings › Privacy & security › Location.",
    "En el iPhone: Ajustes › Privacidad y seguridad › Localización (encendida) › Sitios web de Safari › «Al usar la app». Luego recarga la página.": "On iPhone: Settings › Privacy & Security › Location Services (on) › Safari Websites › «While Using the App». Then reload the page.",
    "En Android: enciende la ubicación del teléfono, toca el ícono junto a la dirección de la página › Permisos › Ubicación › Permitir, y recarga.": "On Android: turn on your phone's location, tap the icon next to the page address › Permissions › Location › Allow, and reload.",
    "En el computador: haz clic en el ícono junto a la dirección de la página › Ubicación › Permitir, y recarga. En Windows también debe estar encendida en Configuración › Privacidad y seguridad › Ubicación.": "On a computer: click the icon next to the page address › Location › Allow, and reload. On Windows it must also be on in Settings › Privacy & security › Location.",
    "(Los navegadores que vienen dentro de otras aplicaciones a veces no la comparten.)": "(Browsers built into other apps sometimes don't share it.)",
    "Estás fuera de Norte de Santander. Igual verás a qué distancia está cada lugar.": "You're outside Norte de Santander. You'll still see how far each place is.",
    "Listo: primero lo más cercano a ti.": "Done: closest places first.",
    "En el celular es mucho más exacta.": "On a phone it's much more accurate.",
    "Con el GPS encendido es más exacta.": "With GPS on it's more accurate.",
    "Intentar otra vez": "Try again", "Abrir la ruta en Google Maps": "Open the route in Google Maps",
    // Saludos de Anteo por subregión
    "¡Bienvenido a la puerta de Colombia! Aquí empieza la historia de la Gran Colombia.": "Welcome to Colombia's gateway! This is where the story of Gran Colombia begins.",
    "¡Hola! Estás en la cuna del café en Colombia. Huele a montaña, ¿verdad?": "Hi! You're in the birthplace of coffee in Colombia. Smells like the mountains, right?",
    "¡Llegaste a la puerta del Catatumbo! Ríos, selva y mucha gente amable.": "You've reached the gateway to Catatumbo! Rivers, jungle and lots of friendly people.",
    "¡Bienvenido a la Provincia de Ocaña! Prepárate para ver Los Estoraques.": "Welcome to the Province of Ocaña! Get ready to see Los Estoraques.",
    "¡Qué rico clima! Por aquí hay termales, pueblos tranquilos y el Tamá.": "What lovely weather! Around here there are hot springs, quiet towns and the Tamá.",
    "¡Abrígate! Estás en la ciudad fundadora, tierra de páramo y Semana Santa.": "Bundle up! You're in the founding city, land of páramo and Holy Week.",
    // Textos alternativos de Anteo
    "Anteo, el oso de anteojos explorador, saludando": "Anteo, the explorer spectacled bear, waving",
    "Anteo leyendo el mapa": "Anteo reading the map", "Anteo saludando": "Anteo waving", "Anteo con binoculares": "Anteo with binoculars",
    "Anteo tomando una foto": "Anteo taking a photo", "Anteo celebrando": "Anteo celebrating"
  };

  const DIA = { Lun: "Mon", Mar: "Tue", "Mié": "Wed", Jue: "Thu", Vie: "Fri", "Sáb": "Sat", Dom: "Sun", festivos: "holidays", cerrado: "closed" };
  const DIA_LARGO = { lunes: "Monday", martes: "Tuesday", "miércoles": "Wednesday", jueves: "Thursday", viernes: "Friday", "sábado": "Saturday", domingo: "Sunday" };
  const hora = s => s.replace(/(\d+(?::\d\d)?) ([ap])\. m\./g, "$1 $2.m.");
  const num = s => s.replace(/(\d),(\d)/g, "$1.$2");
  const plural = (n, uno, varios) => n + " " + (+n === 1 ? uno : varios);

  /* Textos que llevan números o nombres adentro */
  const REGLAS = [
    [/^Sede: (.+?) · (\d+) municipios$/, (m, s, n) => `Main town: ${s} · ${n} towns`],
    [/^Sede: (.+)$/, (m, s) => `Main town: ${s}`],
    [/^sede (.+)$/, (m, s) => `main town ${s}`],
    [/^(\d+) municipios$/, (m, n) => plural(n, "town", "towns")],
    [/^(\d+) (lugar|lugares)$/, (m, n) => plural(n, "place", "places")],
    [/^Ver la lista: (\d+) (lugar|lugares)$/, (m, n) => `See the list: ${plural(n, "place", "places")}`],
    [/^Ver los (\d+) municipios$/, (m, n) => `See the ${n} towns`],
    [/^Ver información de (.+)$/, (m, s) => `See info about ${s}`],
    [/^(\d+) lugares sin ubicación exacta$/, (m, n) => `${n} places without exact location`],
    [/^(\d+) sin ubicación exacta$/, (m, n) => `${n} without exact location`],
    [/^(\d+) lugares aquí$/, (m, n) => `${n} places here`],
    [/^(\d+) lugares: (\d+) hoteles y (\d+) restaurantes$/, (m, n, h, r) => `${n} places: ${h} hotels and ${r} restaurants`],
    [/^Ir a (.+)$/, (m, s) => `Go to ${s}`],
    [/^(Hotel|Restaurante): (.+)$/, (m, t, s) => `${t === "Hotel" ? "Hotel" : "Restaurant"}: ${s}`],
    [/^A (\d[\d,]*) (km|m) de ti$/, (m, d, u) => `${num(d)} ${u} from you`],
    [/^\d[\d,]* (km|m)$/, m => num(m)],
    [/^faltan (\d[\d,]* (?:km|m))$/, (m, d) => `${num(d)} to go`],
    [/^¡Llegaste a (.+)!$/, (m, s) => `You've arrived at ${s}!`],
    [/^cierra a las (.+)$/, (m, h) => `closes at ${hora(h)}`],
    [/^abre (hoy|mañana|el (\S+)) a las (.+)$/, (m, c, d, h) => `opens ${c === "hoy" ? "today" : c === "mañana" ? "tomorrow" : DIA_LARGO[d] || d} at ${hora(h)}`],
    // Horarios: "Lun-Sáb 06:00-17:00", "Sáb, Dom 11:00-17:00", "Sáb-Dom", "Dom cerrado"
    [/^(?:(?:Lun|Mar|Mié|Jue|Vie|Sáb|Dom|festivos)(?:-(?:Lun|Mar|Mié|Jue|Vie|Sáb|Dom))?(?:,\s*)?)+(?:\s+(?:\d|cerrado)[\s\S]*)?$/, m => m.replace(/Lun|Mar|Mié|Jue|Vie|Sáb|Dom|festivos|cerrado/g, d => DIA[d])],
    [/^· (.+)$/, (m, s) => "· " + (traducir(s) ?? s)],
    [/^Mmm… aún no hay (.+) registrados aquí\.$/, (m, x) => `Hmm… no ${({ hoteles: "hotels", restaurantes: "restaurants", lugares: "places", "restaurantes de ese tipo": "restaurants of that type" })[x] || x} listed here yet.`],
    [/^No encontré nada con «(.+)»\. Prueba con el nombre de un municipio\.$/, (m, q) => `Nothing found for «${q}». Try a town name.`],
    [/^Estás en (.+?)\. En la lista te muestro primero lo más cercano\.$/, (m, s) => `You're in ${s}. The list now shows the closest places first.`],
    [/^Estás (?:en (.+?)|fuera de Norte de Santander)\. Te muestro a qué distancia queda cada lugar de (.+)\.$/, (m, a, b) => `You're ${a ? "in " + a : "outside Norte de Santander"}. Showing how far each place in ${b} is.`],
    [/^Tu ubicación es aproximada \(±(.+?)\)\.$/, (m, d) => `Your location is approximate (±${num(d)}).`],
    [/^← (.+)$/, (m, s) => "← " + (EN[s] || s)],
    [/^¡Llegaste! Escaneaste mi código en (.+?)\. (.+)$/, (m, s, resto) => `You made it! You scanned my code in ${s}. ${traducir(resto)}`],
    [/^📍 Estás en la (.+) · sede (.+)$/, (m, s, c) => `📍 You're in ${s} · main town ${c}`],
    [/^Bienvenido a la (.+)$/, (m, s) => `Welcome to ${s}`],
    [/^Escaneaste el código de Anteo en (.+?)\. Estos son los municipios y lugares que tienes cerca\.$/, (m, s) => `You scanned Anteo's code in ${s}. These are the towns and places near you.`],
    [/^Código QR$/, () => "QR code"],
    [/^Foto: (.+)$/, (m, s) => `Photo: ${s}`],
    [/^(\d+) min$/, m => m]
  ];

  function traducir(s) {
    if (EN[s] !== undefined) return EN[s];
    for (const [re, f] of REGLAS) { const m = re.exec(s); if (m) return f(...m); }
    // Partes separadas por " · " (p. ej. "Comida típica · Pollo · ubicación aproximada")
    if (s.includes(" · ") || /\s·$/.test(s)) {
      const final = /\s·$/.test(s) ? " ·" : "";
      const partes = s.replace(/\s·$/, "").split(" · ");
      const nuevas = partes.map(p => { const t = traducir(p); return t === null ? p : t; });
      if (nuevas.some((p, i) => p !== partes[i])) return nuevas.join(" · ") + final;
    }
    // Varias frases seguidas (p. ej. un aviso con título y ayuda)
    const frases = s.split(/(?<=[.!?)])\s+(?=[A-ZÁÉÍÓÚ¡¿(])/);
    if (frases.length > 1) {
      const t = frases.map(f => traducir(f));
      if (t.every(x => x !== null)) return t.join(" ");
    }
    return null;
  }
  window.t = s => (idioma === "en" ? traducir(s) ?? s : s);

  /* ---------- Traducción de lo que aparece en pantalla ---------- */
  // Lo que estaba en español antes de traducirlo, para volver sin recargar la página
  const originalTexto = new Map(), originalAttr = new Map();
  const ATRIBUTOS = ["placeholder", "aria-label", "title", "alt", "data-dice"];
  function texto(n) {
    const v = n.nodeValue;
    if (!v || !/[A-Za-zÁÉÍÓÚáéíóúñ¡¿]/.test(v)) return;
    const limpio = v.replace(/\s+/g, " ").trim();
    const tr = traducir(limpio);
    if (tr === null || tr === limpio) return;
    const antes = /^\s/.test(v) ? " " : "", despues = /\s$/.test(v) ? " " : "";
    const nuevo = antes + tr + despues;
    if (nuevo !== v) { originalTexto.set(n, v); n.nodeValue = nuevo; }
  }
  function atributos(e) {
    for (const a of ATRIBUTOS) {
      const v = e.getAttribute?.(a);
      if (!v) continue;
      const tr = traducir(v.replace(/\s+/g, " ").trim());
      if (tr !== null && tr !== v) {
        if (!originalAttr.has(e)) originalAttr.set(e, {});
        originalAttr.get(e)[a] = v;
        e.setAttribute(a, tr);
      }
    }
  }
  function recorrer(raiz) {
    if (raiz.nodeType === 3) { texto(raiz); return; }
    if (raiz.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(raiz.tagName)) return;
    atributos(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (!/^(SCRIPT|STYLE)$/.test(n.parentNode?.tagName)) texto(n); }
      else atributos(n);
    }
  }

  /* Inglés: se traduce todo lo que hay y lo que se vaya pintando (MutationObserver) */
  const vigia = new MutationObserver(cambios => {
    for (const c of cambios) {
      if (c.type === "characterData") texto(c.target);
      else if (c.type === "attributes") atributos(c.target);
      else c.addedNodes.forEach(recorrer);
    }
  });
  // El título de la pestaña se traduce como cualquier texto (así se puede devolver al español)
  const titulo = () => { const e = document.querySelector("title"); if (e) recorrer(e); };
  function encenderIngles() {
    vigia.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
    if (document.body) recorrer(document.body);
    titulo();
  }
  /* Español: se deja de traducir y se devuelve cada texto a como estaba */
  function volverEspanol() {
    vigia.disconnect();
    originalTexto.forEach((v, n) => { n.nodeValue = v; });
    originalAttr.forEach((attrs, e) => { for (const a in attrs) e.setAttribute(a, attrs[a]); });
    originalTexto.clear(); originalAttr.clear();
  }
  if (idioma === "en") {
    vigia.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
    document.addEventListener("DOMContentLoaded", () => {
      recorrer(document.body);
      titulo();
    });
  }

  /* Cambiar de idioma en vivo, sin recargar: el interruptor se desliza y el texto cambia con un fundido suave */
  function marcarBoton() {
    const b = document.getElementById("boton-idioma");
    if (!b) return;
    b.classList.toggle("en", idioma === "en");
    b.querySelectorAll("[data-idioma]").forEach(x => x.classList.toggle("activo", x.dataset.idioma === idioma));
    b.setAttribute("aria-pressed", idioma === "en");
    b.setAttribute("aria-label", idioma === "en" ? "Cambiar a español" : "Switch to English");
  }
  window.cambiarIdioma = function (nuevo) {
    if (nuevo === idioma) return;
    try { localStorage.setItem(CLAVE, nuevo); } catch (e) {}
    idioma = nuevo;
    window.IDIOMA = nuevo;
    document.documentElement.lang = nuevo;
    // Si la dirección traía ?lang=, se quita para que no contradiga lo elegido (sin recargar)
    const p = new URLSearchParams(location.search);
    if (p.has("lang")) { p.delete("lang"); const q = p.toString(); history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash); }
    marcarBoton();   // el interruptor se mueve ya (es una transición de CSS)
    const aplicar = () => (nuevo === "en" ? encenderIngles() : volverEspanol());
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !quieto) document.startViewTransition(aplicar);
    else aplicar();
  };

  /* Botón ES | EN del encabezado */
  document.addEventListener("DOMContentLoaded", () => {
    const b = document.getElementById("boton-idioma");
    if (!b) return;
    marcarBoton();
    b.addEventListener("click", () => cambiarIdioma(idioma === "en" ? "es" : "en"));
  });
})();
