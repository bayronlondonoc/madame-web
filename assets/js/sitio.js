/* Madame — interacción del sitio (IIFE, sin módulos ni librerías).
   Todo el contenido ya está en el HTML: este archivo solo lo enriquece.
   Si algo falla, la página sigue completa y legible. */
(function () {
  "use strict";

  function safe(fn, nombre) { try { fn(); } catch (e) { console.warn("[" + nombre + "]", e); } }
  var $ = function (sel, raiz) { return (raiz || document).querySelector(sel); };
  var $$ = function (sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); };

  /* Menú móvil */
  function initMenu() {
    var boton = $("[data-abrir-menu]"), menu = $("[data-menu]");
    if (!boton || !menu || menu.dataset.listo) return;
    menu.dataset.listo = "1";
    var cerrar = $("[data-cerrar-menu]", menu);
    function abrir() { menu.classList.add("abierto"); boton.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden"; var p = $("a", menu); if (p) p.focus(); }
    function ocultar() { menu.classList.remove("abierto"); boton.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; boton.focus(); }
    boton.addEventListener("click", abrir);
    if (cerrar) cerrar.addEventListener("click", ocultar);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("abierto")) ocultar(); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { menu.classList.remove("abierto"); document.body.style.overflow = ""; }); });
  }

  /* Cabecera con sombra al bajar */
  function initCabecera() {
    var cab = $(".cabecera");
    if (!cab) return;
    var marcar = function () { cab.classList.toggle("con-sombra", window.scrollY > 8); };
    marcar();
    window.addEventListener("scroll", marcar, { passive: true });
  }

  /* Revelado suave: umbral mínimo + red de seguridad a los 6 s */
  function initRevelar() {
    var items = $$("[data-revelar]");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) { items.forEach(function (el) { el.classList.add("visible"); }); return; }
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
    }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
    items.forEach(function (el) { io.observe(el); });
    setTimeout(function () { $$("[data-revelar]:not(.visible)").forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("visible"); }); }, 6000);
  }

  /* Pestañas Lado A / Lado B (patrón ARIA tabs con flechas) */
  function initPestanas() {
    $$("[data-pestanas]").forEach(function (grupo) {
      if (grupo.dataset.listo) return;
      grupo.dataset.listo = "1";
      var tabs = $$("[role=tab]", grupo);
      function activar(tab, enfocar) {
        tabs.forEach(function (t) {
          var sel = t === tab;
          t.setAttribute("aria-selected", sel ? "true" : "false");
          t.tabIndex = sel ? 0 : -1;
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !sel;
        });
        if (enfocar) tab.focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { activar(t); });
        t.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            activar(tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length], true);
          }
        });
      });
      activar(tabs[0]);
    });
  }

  /* Filtros de la colección: lado (Todos / A / B) + chips; sincroniza #lado-a / #lado-b */
  function initFiltros() {
    var barra = $("[data-filtros]");
    if (!barra || barra.dataset.listo) return;
    barra.dataset.listo = "1";
    var tarjetas = $$("[data-vestido]"), lados = $$("[data-lado]", barra), chips = $$("[data-chip]", barra);
    var conteo = $("[data-conteo]"), vacio = $("[data-sin-resultados]");
    var estado = { lado: "todos", chips: {} };
    function aplicar() {
      var n = 0;
      tarjetas.forEach(function (t) {
        var ok = (estado.lado === "todos" || t.dataset.ladoVestido === estado.lado);
        Object.keys(estado.chips).forEach(function (k) { if (estado.chips[k] && t.dataset[k] !== "1") ok = false; });
        t.classList.toggle("oculta", !ok);
        if (ok) n++;
      });
      if (conteo) conteo.textContent = n === 1 ? "1 vestido" : n + " vestidos";
      if (vacio) vacio.classList.toggle("visible", n === 0);
    }
    function elegirLado(valor, actualizarHash) {
      estado.lado = valor;
      lados.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.lado === valor ? "true" : "false"); });
      if (actualizarHash && history.replaceState) history.replaceState(null, "", valor === "todos" ? location.pathname : "#" + valor);
      aplicar();
    }
    lados.forEach(function (b) { b.addEventListener("click", function () { elegirLado(b.dataset.lado, true); }); });
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        var k = c.dataset.chip, on = c.getAttribute("aria-pressed") !== "true";
        c.setAttribute("aria-pressed", on ? "true" : "false");
        estado.chips[k] = on;
        aplicar();
      });
    });
    var desdeHash = function () { var h = location.hash.replace("#", ""); elegirLado(h === "lado-a" || h === "lado-b" ? h : "todos", false); };
    window.addEventListener("hashchange", desdeHash);
    desdeHash();
  }

  /* Selector de color: cambia las variables del boceto (todas las vistas a la vez) */
  function initColores() {
    var grupo = $("[data-colores]");
    if (!grupo || grupo.dataset.listo) return;
    grupo.dataset.listo = "1";
    var destino = $("[data-lienzo]"), nombre = $("[data-nombre-color]");
    $$("[data-color]", grupo).forEach(function (b) {
      b.addEventListener("click", function () {
        ["vestido", "lunar", "detalle", "costura"].forEach(function (k) { destino.style.setProperty("--" + k, b.dataset[k]); });
        $$("[data-color]", grupo).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (nombre) nombre.textContent = b.dataset.color;
      });
    });
  }

  /* Galería de la ficha: miniaturas ↔ pista deslizable */
  function initGaleria() {
    var pista = $("[data-pista]");
    if (!pista || pista.dataset.listo) return;
    pista.dataset.listo = "1";
    var vistas = $$(".galeria-vista", pista), minis = $$("[data-ir]");
    function marcar(i) { minis.forEach(function (m, j) { m.setAttribute("aria-current", i === j ? "true" : "false"); }); }
    minis.forEach(function (m, i) {
      m.addEventListener("click", function () { pista.scrollTo({ left: vistas[i].offsetLeft - pista.offsetLeft, behavior: "smooth" }); marcar(i); });
    });
    var t;
    pista.addEventListener("scroll", function () {
      clearTimeout(t);
      t = setTimeout(function () { marcar(Math.round(pista.scrollLeft / pista.clientWidth)); }, 80);
    }, { passive: true });
    marcar(0);
  }

  function boot() {
    safe(initMenu, "initMenu");
    safe(initCabecera, "initCabecera");
    safe(initRevelar, "initRevelar");
    safe(initPestanas, "initPestanas");
    safe(initFiltros, "initFiltros");
    safe(initColores, "initColores");
    safe(initGaleria, "initGaleria");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
