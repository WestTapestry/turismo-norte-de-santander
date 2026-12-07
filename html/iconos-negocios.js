/* ============================================================
   Íconos de hoteles y restaurantes (dibujados a mano en SVG)
   Hotel: cama con almohada y cobija, luna y destello.
   Restaurante: campana de servir sobre la bandeja, con destellos.
   El dibujo principal usa "currentColor"; los detalles dorados usan --acento.
   ============================================================ */
(function () {
  const NEGOCIOS = {
    Hotel: { id: "ico-hotel", plural: "Hoteles", color: "#34459f", grad: ["#5f74e8", "#2d3d9e"] },
    Restaurante: { id: "ico-restaurante", plural: "Restaurantes", color: "#c8402a", grad: ["#f39a3d", "#c8402a"] }
  };
  window.NEGOCIOS = NEGOCIOS;

  const sprite = `
  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">
    <defs>
      <linearGradient id="g-hotel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NEGOCIOS.Hotel.grad[0]}"/><stop offset="1" stop-color="${NEGOCIOS.Hotel.grad[1]}"/></linearGradient>
      <linearGradient id="g-restaurante" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NEGOCIOS.Restaurante.grad[0]}"/><stop offset="1" stop-color="${NEGOCIOS.Restaurante.grad[1]}"/></linearGradient>    </defs>
    <symbol id="ico-hotel" viewBox="0 0 48 48">
      <path fill="currentColor" d="M8 15.5a2.5 2.5 0 0 1 5 0V27h26a4 4 0 0 1 4 4v8.5a2.5 2.5 0 0 1-5 0V37H13v2.5a2.5 2.5 0 0 1-5 0z"/>
      <rect fill="currentColor" x="14.5" y="21.2" width="9.5" height="5.8" rx="2.9" opacity=".72"/>
      <path fill="currentColor" d="M25.5 27v-2.6a4.4 4.4 0 0 1 4.4-4.4h6.6a6 6 0 0 1 6 6v1z" opacity=".86"/>
      <path fill="var(--acento,#f4c21b)" d="M24.6 4.8a6.2 6.2 0 1 0 6.9 8.5 4.8 4.8 0 0 1-6.9-8.5z"/>
      <path fill="var(--acento,#f4c21b)" d="M38 3.2l1.25 2.85 2.85 1.25-2.85 1.25L38 11.4l-1.25-2.85-2.85-1.25 2.85-1.25z"/>
      <circle fill="var(--acento,#f4c21b)" cx="42.6" cy="14.4" r="1.4"/>
    </symbol>
    <symbol id="ico-restaurante" viewBox="0 0 48 48">
      <path fill="currentColor" d="M24 12.2a2.7 2.7 0 0 0-2.7 2.7v.8C13.6 17 8 23.8 8 32h32c0-8.2-5.6-15-13.3-16.3v-.8a2.7 2.7 0 0 0-2.7-2.7z"/>
      <rect fill="currentColor" x="4.5" y="33.6" width="39" height="4.4" rx="2.2"/>
      <path fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.3" stroke-linecap="round" d="M13.6 28.6a11.6 11.6 0 0 1 6.6-8"/>
      <rect fill="currentColor" x="18" y="39.6" width="12" height="2.6" rx="1.3" opacity=".6"/>
      <path fill="var(--acento,#ffd27a)" d="M38.5 4.2l1.25 2.85 2.85 1.25-2.85 1.25-1.25 2.85-1.25-2.85-2.85-1.25 2.85-1.25z"/>
      <path fill="var(--acento,#ffd27a)" d="M9.5 7.5l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z"/>
      <circle fill="var(--acento,#ffd27a)" cx="43" cy="15.4" r="1.3"/>
    </symbol>
  </svg>`;
  document.body.insertAdjacentHTML("afterbegin", sprite);

  /* Insignia HTML (círculo con degradado y el dibujo en blanco) para listas, filtros y fichas */
  window.insigniaNegocio = (tipo, tam = 34) => {
    const n = NEGOCIOS[tipo];
    return `<span class="insignia insignia--${n.id.slice(4)}" style="--tam:${tam}px"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#${n.id}"/></svg></span>`;
  };
})();
