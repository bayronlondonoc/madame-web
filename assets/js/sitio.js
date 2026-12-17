/* Señorita Y — interacción y movimiento del sitio (IIFE clásico, sin módulos).
   Librerías locales en assets/lib: GSAP 3.15 + ScrollTrigger + SplitText en todo el sitio;
   DrawSVG y MorphSVG en el inicio; Flip en la colección. El satín de la portada vive en satin.js.
   Regla: todo el contenido ya está en el HTML. Este archivo solo lo anima; si algo falla
   (o una librería no carga), la página sigue completa y legible. */
(function () {
  "use strict";

  var doc = document, html = doc.documentElement;
  function safe(fn, nombre) { try { fn(); } catch (e) { if (window.console) console.warn("[Señorita Y] " + nombre, e); } }
  var $ = function (sel, raiz) { return (raiz || doc).querySelector(sel); };
  var $$ = function (sel, raiz) { return Array.prototype.slice.call((raiz || doc).querySelectorAll(sel)); };
  var G = window.gsap, ST = window.ScrollTrigger, SPLIT = window.SplitText;
  var conGSAP = !!(G && ST);
  var mm = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var punteroFino = mm("(hover: hover) and (pointer: fine)");
  var reducido = mm("(prefers-reduced-motion: reduce)");

  if (conGSAP) {
    G.registerPlugin.apply(G, [ST, SPLIT, window.DrawSVGPlugin, window.MorphSVGPlugin, window.Flip].filter(Boolean));
    ST.config({ ignoreMobileResize: true });
    html.classList.add("gsap");
  }

  /* ─── Intro: solo la primera vez por sesión, en el inicio ─────────────────────
     Red de seguridad doble: el CSS la esconde a los 4,5 s aunque este archivo no cargue;
     aquí se va a los ~2,3 s. Lo que espera a la intro se encola en alTerminarIntro(). */
  var colaIntro = [];
  function terminarIntro() {
    var cola = colaIntro;
    colaIntro = null;
    if (cola) cola.forEach(function (fn) { safe(fn, "después de la intro"); });
  }
  function alTerminarIntro(fn) { if (colaIntro === null) safe(fn, "después de la intro"); else colaIntro.push(fn); }

  function initIntro() {
    var intro = $("[data-intro]");
    if (!intro || html.classList.contains("intro-vista")) { if (intro) intro.remove(); terminarIntro(); return; }
    try { sessionStorage.setItem("sy-intro", "1"); } catch (e) { /* modo privado: la intro sale cada vez */ }
    setTimeout(function () {
      intro.classList.add("fuera");
      setTimeout(terminarIntro, 160);
      setTimeout(function () { intro.remove(); }, 1300);
    }, 2150);
  }

  /* ─── Portada: el nombre sube letra por letra, la conjunción rota, el satín respira ── */
  function initPortada() {
    var portada = $("[data-portada]");
    if (!portada) { html.classList.add("listo"); return; }
    var nombre = $(".portada-nombre", portada), entradas = $$("[data-entrada]", portada);
    alTerminarIntro(function () {
      html.classList.add("listo");
      if (!conGSAP) return;
      var tl = G.timeline({ defaults: { ease: "expo.out" } });
      if (SPLIT && nombre) {
        var partido = SPLIT.create(nombre, { type: "chars", tag: "span", charsClass: "car", mask: "chars", aria: "none" });
        tl.from(partido.chars, { yPercent: 135, rotate: 4, duration: 1.6, stagger: 0.06 }, 0);
      }
      tl.from(entradas, { y: 36, autoAlpha: 0, duration: 1.3, stagger: 0.12 }, 0.5);
      // Al bajar, el contenido de la portada se aleja más lento que la página (profundidad).
      G.to($(".portada-contenido", portada), { yPercent: -14, opacity: 0.25, ease: "none", scrollTrigger: { trigger: portada, start: "top top", end: "bottom top", scrub: true } });
      G.to($("[data-satin]", portada), { scale: 1.1, ease: "none", scrollTrigger: { trigger: portada, start: "top top", end: "bottom top", scrub: true } });
    });
    initConjuncion($("[data-conjuncion]", portada));
  }

  // «y caminante. / y de noche. / y lo que tú quieras.»: la palabra cambia letra por letra.
  function initConjuncion(el) {
    if (!el || !conGSAP || el.dataset.listo) return;
    el.dataset.listo = "1";
    var palabras = el.getAttribute("data-conjuncion").split("|"), i = 0, letras = partir(palabras[0]);
    function partir(texto) {
      el.textContent = "";
      return texto.split("").map(function (c) {
        var s = doc.createElement("span");
        s.className = "letra-c";
        s.textContent = c === " " ? " " : c;
        el.appendChild(s);
        return s;
      });
    }
    function siguiente() {
      if (doc.hidden) { G.delayedCall(1.5, siguiente); return; }
      G.to(letras, {
        yPercent: reducido ? 0 : -115, autoAlpha: 0, duration: 0.45, stagger: 0.016, ease: "power3.in",
        onComplete: function () {
          i = (i + 1) % palabras.length;
          letras = partir(palabras[i]);
          G.from(letras, { yPercent: reducido ? 0 : 115, autoAlpha: 0, duration: 0.9, stagger: 0.022, ease: "expo.out" });
          G.delayedCall(2.7, siguiente);
        },
      });
    }
    G.delayedCall(4.2, siguiente);
  }

  /* ─── Cabecera: transparente sobre la portada; se esconde al bajar y vuelve al subir ── */
  function initCabecera() {
    var env = $("[data-cabecera]");
    if (!env) return;
    var portada = $("[data-portada]"), ultimo = window.scrollY, pendiente = false;
    function esconder(v) { env.classList.toggle("oculta", v); html.classList.toggle("cabecera-escondida", v); }
    function medir() {
      pendiente = false;
      var y = window.scrollY;
      if (portada) env.classList.toggle("solida", y > portada.offsetHeight - 90);
      if (y < 160) { esconder(false); ultimo = y; return; }
      if (Math.abs(y - ultimo) < 8) return;
      esconder(y > ultimo && !$(".menu-movil.abierto"));
      ultimo = y;
    }
    window.addEventListener("scroll", function () { if (!pendiente) { pendiente = true; requestAnimationFrame(medir); } }, { passive: true });
    medir();
  }

  /* ─── Menú móvil: cortina desde arriba y enlaces escalonados ─────────────────── */
  function initMenu() {
    var boton = $("[data-abrir-menu]"), menu = $("[data-menu]");
    if (!boton || !menu || menu.dataset.listo) return;
    menu.dataset.listo = "1";
    var cerrar = $("[data-cerrar-menu]", menu), enlaces = $$("a, .ceja", menu);
    function abrir() {
      menu.classList.add("abierto");
      boton.setAttribute("aria-expanded", "true");
      doc.body.style.overflow = "hidden";
      if (conGSAP) G.fromTo(enlaces, { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.035, delay: 0.25, ease: "expo.out" });
      var p = $("a", menu);
      if (p) setTimeout(function () { p.focus(); }, 60);
    }
    function ocultar(devolverFoco) {
      menu.classList.remove("abierto");
      boton.setAttribute("aria-expanded", "false");
      doc.body.style.overflow = "";
      if (devolverFoco) boton.focus();
    }
    boton.addEventListener("click", abrir);
    if (cerrar) cerrar.addEventListener("click", function () { ocultar(true); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("abierto")) ocultar(true); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { ocultar(false); }); });
  }

  /* ─── Cursor: punto + aro que lo sigue con retraso; crece sobre lo que se puede tocar ── */
  function initCursor() {
    var c = $("[data-cursor]");
    if (!c || !punteroFino || c.dataset.listo) return;
    c.dataset.listo = "1";
    var punto = $(".cursor-punto", c), aro = $(".cursor-aro", c);
    var x = 0, y = 0, ax = 0, ay = 0, corriendo = false, primero = true;
    function bucle() {
      ax += (x - ax) * 0.2;
      ay += (y - ay) * 0.2;
      aro.style.transform = "translate3d(" + ax.toFixed(1) + "px," + ay.toFixed(1) + "px,0)";
      if (Math.abs(x - ax) + Math.abs(y - ay) > 0.2) requestAnimationFrame(bucle); else corriendo = false;
    }
    window.addEventListener("mousemove", function (e) {
      x = e.clientX; y = e.clientY;
      if (primero) { primero = false; ax = x; ay = y; c.classList.add("listo"); }
      punto.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      if (!corriendo) { corriendo = true; requestAnimationFrame(bucle); }
    }, { passive: true });
    doc.addEventListener("mouseover", function (e) {
      var t = e.target && e.target.closest ? e.target : null;
      c.classList.toggle("interactivo", !!(t && t.closest("a, button, summary, label, .talla, [data-lupa]")));
      c.classList.toggle("ver", !!(t && t.closest("[data-cursor-ver]")));
    });
    doc.documentElement.addEventListener("mouseleave", function () { c.classList.add("oculto"); });
    doc.documentElement.addEventListener("mouseenter", function () { c.classList.remove("oculto"); });
  }

  /* ─── Botones magnéticos: se acercan un poco al puntero ─────────────────────── */
  function initMagnetico() {
    if (!punteroFino || !conGSAP) return;
    $$("[data-magnetico]").forEach(function (el) {
      if (el.dataset.magnetico === "listo") return;
      el.dataset.magnetico = "listo";
      var xTo = G.quickTo(el, "x", { duration: 0.7, ease: "power3.out" }), yTo = G.quickTo(el, "y", { duration: 0.7, ease: "power3.out" });
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
      });
      el.addEventListener("mouseleave", function () { xTo(0); yTo(0); });
    });
  }

  /* ─── Revelado al hacer scroll: umbral mínimo + red de seguridad a los 6 s ──── */
  function initRevelar() {
    var items = $$("[data-revelar]");
    if (!items.length) return;
    function mostrar(el) { el.classList.add("visible"); }
    if (!("IntersectionObserver" in window)) { items.forEach(mostrar); return; }
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.01, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) { io.observe(el); });
    // Si el observador fallara, a los 6 s se muestra todo lo que ya está (o pasó) por la pantalla, y lo demás al llegar.
    var pendiente = false;
    function rescatar() {
      pendiente = false;
      $$("[data-revelar]:not(.visible)").forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) mostrar(el); });
    }
    setTimeout(function () {
      rescatar();
      window.addEventListener("scroll", function () { if (!pendiente) { pendiente = true; requestAnimationFrame(rescatar); } }, { passive: true });
    }, 6000);
  }

  /* ─── Titulares partidos (SplitText): las líneas suben desde una máscara ─────── */
  function initTitulares() {
    if (!conGSAP || !SPLIT) return;
    $$("[data-split]").forEach(function (el) {
      if (el.dataset.partido) return;
      el.dataset.partido = "1";
      var letras = el.getAttribute("data-split") === "letras";
      SPLIT.create(el, {
        type: letras ? "words,chars" : "lines", tag: "span",
        linesClass: "linea", wordsClass: "palabra", charsClass: "car",
        mask: letras ? "chars" : "lines", autoSplit: true,
        onSplit: function (self) {
          el.classList.add("dividido");
          return G.from(letras ? self.chars : self.lines, {
            yPercent: letras ? 125 : 112, duration: letras ? 1.3 : 1.35, ease: "expo.out", stagger: letras ? 0.04 : 0.1,
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
          });
        },
      });
    });
  }

  /* ─── «La idea»: las palabras se encienden a medida que bajas ──────────────── */
  function initIluminar() {
    if (!conGSAP || !SPLIT) return;
    $$("[data-iluminar]").forEach(function (el) {
      if (el.dataset.listo) return;
      el.dataset.listo = "1";
      var partido = SPLIT.create(el, { type: "words", tag: "span", wordsClass: "palabra", aria: "none" });
      G.fromTo(partido.words, { opacity: 0.13 }, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true } });
    });
  }

  /* ─── ¿Por qué Y? (momento memorable): la Y se convierte en vestido ─────────────
     Escena fija mientras bajas: la Y burdeos → MorphSVG a la silueta de Paola → DrawSVG traza
     el boceto → entra la tela → aparecen las costuras. Los tres textos se relevan. */
  function initMomentoY() {
    var sec = $("[data-momento-y]");
    if (!sec || !conGSAP || !window.MorphSVGPlugin || !window.DrawSVGPlugin || sec.dataset.listo) return;
    var morfo = $(".morfo", sec), boceto = $(".momento-boceto", sec);
    if (!morfo || !boceto) return;
    sec.dataset.listo = "1";
    var tela = $(".capa-tela", boceto), trazos = $$(".capa-trazo path", boceto), detalle = $(".capa-detalle", boceto), pasos = $$("[data-paso]", sec), lunar = $(".morfo-lunar", sec);
    var piezas = [tela, detalle, lunar].concat(trazos, pasos).filter(Boolean);
    sec.classList.add("con-morfo");
    try {
      G.set([tela, detalle], { autoAlpha: 0 });
      G.set(trazos, { drawSVG: "0%" });
      G.set(pasos.slice(1), { autoAlpha: 0, y: 28 });
      var tl = G.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: sec, start: "top top", end: "+=240%", pin: true, scrub: 0.9, anticipatePin: 1 },
      });
      // 1) la Y (con su lunar) se vuelve silueta · 2) la silueta palidece y el lápiz traza el boceto · 3) entra la tela · 4) las costuras
      tl.to(lunar, { scale: 0, opacity: 0, transformOrigin: "50% 50%", duration: 0.06 }, 0.08)
        .to(morfo, { morphSVG: { shape: morfo.getAttribute("data-silueta"), type: "rotational" }, duration: 0.36, ease: "power2.inOut" }, 0.1)
        .to(pasos[0], { autoAlpha: 0, y: -28, duration: 0.08 }, 0.18)
        .to(pasos[1], { autoAlpha: 1, y: 0, duration: 0.1 }, 0.24)
        .to(morfo, { opacity: 0.13, duration: 0.08 }, 0.48)
        .to(trazos, { drawSVG: "100%", duration: 0.26, stagger: 0.03, ease: "power1.inOut" }, 0.52)
        .to(pasos[1], { autoAlpha: 0, y: -28, duration: 0.07 }, 0.7)
        .to(pasos[2], { autoAlpha: 1, y: 0, duration: 0.1 }, 0.75)
        .to(tela, { autoAlpha: 1, duration: 0.12 }, 0.8)
        .to(morfo, { opacity: 0, duration: 0.1 }, 0.82)
        .to(detalle, { autoAlpha: 1, duration: 0.1 }, 0.88)
        .to({}, { duration: 0.08 }, 0.96);
    } catch (e) {
      // Si algo falla a mitad de camino, la sección vuelve a su versión quieta (boceto completo y los tres textos).
      sec.classList.remove("con-morfo");
      G.set(piezas, { clearProps: "opacity,visibility,transform,stroke-dasharray,stroke-dashoffset" });   // sin tocar los estilos propios del dibujo
      throw e;
    }
  }

  /* ─── Lado A → Lado B: recorrido horizontal fijo; la sección se vuelve noche ──── */
  function initViaje() {
    var sec = $("[data-viaje]");
    if (!sec || !conGSAP || sec.dataset.listo) return;
    sec.dataset.listo = "1";
    var pista = $("[data-viaje-pista]", sec), panelB = $("[data-lado-b]", sec);
    G.matchMedia().add("(min-width: 960px)", function () {
      sec.classList.add("fijado");
      var distancia = function () { return Math.max(0, pista.scrollWidth - window.innerWidth); };
      var tl = G.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: sec, start: "top top", end: function () { return "+=" + distancia(); }, pin: true, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      tl.to(pista, { x: function () { return -distancia(); }, duration: 1 }, 0);
      var d = distancia();
      var noche = d && panelB ? (panelB.offsetLeft + panelB.offsetWidth / 2 - window.innerWidth * 0.62) / d : 0.5;
      tl.fromTo(sec, { "--noche": 0 }, { "--noche": 1, duration: 0.1 }, Math.min(0.88, Math.max(0.02, noche - 0.05)));
      return function () { sec.classList.remove("fijado"); G.set(sec, { clearProps: "--noche" }); };
    });
  }

  /* ─── «Lo que se ve cuando te acercas»: tarjetas que se apilan y se alejan ──── */
  function initPila() {
    if (!conGSAP) return;
    var tarjetas = $$("[data-pila] > li");
    tarjetas.forEach(function (t, i) {
      var sig = tarjetas[i + 1], dibujo = $(".cerca-dibujo svg", t);
      if (sig) G.to(t, { scale: 0.92, ease: "none", scrollTrigger: { trigger: sig, start: "top 88%", end: "top 30%", scrub: true } });
      if (dibujo) G.fromTo(dibujo, { scale: 1.22 }, { scale: 1, ease: "none", scrollTrigger: { trigger: t, start: "top bottom", end: "top 35%", scrub: true } });
    });
  }

  /* ─── La prueba de las 10 cuadras: la línea avanza y el contador cuenta ──────── */
  function initCuadras() {
    var sec = $("[data-cuadras]");
    if (!sec || !conGSAP || sec.dataset.listo) return;
    sec.dataset.listo = "1";
    var recorrido = $("[data-cuadras-pasos]", sec), linea = $(".cuadras-linea", sec), num = $("[data-cuadras-num]", sec);
    recorrido.classList.add("animado");
    if (num) num.textContent = "0";
    G.fromTo(linea, { scaleY: 0 }, {
      scaleY: 1, ease: "none",
      scrollTrigger: { trigger: recorrido, start: "top 62%", end: "bottom 62%", scrub: true, onUpdate: function (self) { if (num) num.textContent = String(Math.round(self.progress * 10)); } },
    });
    $$(".cuadras-pasos li", sec).forEach(function (li) {
      ST.create({ trigger: li, start: "top 62%", onEnter: function () { li.classList.add("hecho"); }, onLeaveBack: function () { li.classList.remove("hecho"); } });
    });
  }

  /* ─── Sello «Hecho en Colombia»: el anillo gira con el scroll ─────────────── */
  function initSello() {
    if (!conGSAP) return;
    $$("[data-sello]").forEach(function (s) {
      var anillo = $(".sello-anillo", s);
      if (anillo) G.to(anillo, { rotation: 320, svgOrigin: "150 150", ease: "none", scrollTrigger: { trigger: s, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    });
  }

  /* ─── Cifras que cuentan al aparecer ──────────────────────────────────────── */
  function initContar() {
    if (!conGSAP) return;
    $$("[data-contar]").forEach(function (el) {
      var fin = parseFloat(el.getAttribute("data-contar")), desde = parseFloat(el.getAttribute("data-desde") || "0"), o = { v: desde };
      if (isNaN(fin)) return;
      el.textContent = String(desde);
      G.to(o, { v: fin, duration: 2.2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true }, onUpdate: function () { el.textContent = String(Math.round(o.v)); } });
    });
  }

  /* ─── Marquesina de la conjunción: acelera con la velocidad del scroll ────────── */
  function initMarquesina() {
    var m = $("[data-marquesina]");
    if (!m || !conGSAP || m.dataset.listo) return;
    m.dataset.listo = "1";
    var pista = $(".marquesina-pista", m);
    pista.classList.add("manual");
    var giro = G.to(pista, { xPercent: -50, duration: 70, ease: "none", repeat: -1 });
    ST.create({
      trigger: m, start: "top bottom", end: "bottom top",
      onToggle: function (self) { if (self.isActive) giro.play(); else giro.pause(); },
      onUpdate: function (self) {
        var rapidez = 1 + Math.min(Math.abs(self.getVelocity()) / 140, 9);
        G.to(giro, { timeScale: rapidez, duration: 0.2, overwrite: true, onComplete: function () { G.to(giro, { timeScale: 1, duration: 1.4, ease: "power2.out" }); } });
      },
    });
  }

  /* ─── Lookbook: el boceto se desliza un poco más lento que la página ─────────── */
  function initParalaje() {
    if (!conGSAP) return;
    $$("[data-paralaje]").forEach(function (el) {
      G.fromTo(el, { yPercent: -5, scale: 1.08 }, { yPercent: 5, scale: 1.08, ease: "none", scrollTrigger: { trigger: el.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
    });
  }

  /* ─── Tarjetas: inclinación 3D y brillo que sigue al puntero (la percha es CSS) ── */
  function initTarjetas() {
    if (!punteroFino) return;
    $$("[data-inclinar]").forEach(function (esc) {
      if (esc.dataset.listo) return;
      esc.dataset.listo = "1";
      esc.addEventListener("pointermove", function (e) {
        var r = esc.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        esc.style.setProperty("--ry", ((px - 0.5) * 7).toFixed(2) + "deg");
        esc.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
        esc.style.setProperty("--bx", (px * 100).toFixed(1) + "%");
        esc.style.setProperty("--by", (py * 100).toFixed(1) + "%");
      });
      esc.addEventListener("pointerleave", function () { esc.style.setProperty("--rx", "0deg"); esc.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ─── Colección: filtros por prenda, lado y detalle, con Flip (las tarjetas se reacomodan) ── */
  function initFiltros() {
    var barra = $("[data-filtros]");
    if (!barra || barra.dataset.listo) return;
    barra.dataset.listo = "1";
    var rejilla = $("[data-rejilla]"), tarjetas = $$("[data-vestido]", rejilla), tipos = $$("[data-tipo-filtro]", barra), lados = $$("[data-lado]", barra), chips = $$("[data-chip]", barra);
    var conteo = $("[data-conteo]"), vacio = $("[data-sin-resultados]"), F = conGSAP && window.Flip ? window.Flip : null;
    var estado = { tipo: "todos", lado: "todos", chips: {} };
    var conocidos = tipos.map(function (b) { return b.dataset.tipoFiltro; });
    function aplicar(animar) {
      var antes = F && animar ? F.getState(tarjetas) : null, altoAntes = rejilla.offsetHeight, n = 0;
      tarjetas.forEach(function (t) {
        var ok = (estado.tipo === "todos" || t.dataset.tipo === estado.tipo) && (estado.lado === "todos" || t.dataset.ladoVestido === estado.lado);
        Object.keys(estado.chips).forEach(function (k) { if (estado.chips[k] && t.dataset[k] !== "1") ok = false; });
        t.classList.toggle("oculta", !ok);
        if (ok) n++;
      });
      if (conteo) conteo.textContent = n === 1 ? "1 prenda" : n + " prendas";
      if (vacio) vacio.classList.toggle("visible", n === 0);
      if (antes) {
        // Durante el Flip las tarjetas van en posición absoluta: la rejilla conserva su alto y lo cambia suave.
        var altoDespues = rejilla.offsetHeight;
        G.fromTo(rejilla, { height: altoAntes }, { height: altoDespues, duration: 0.8, ease: "expo.out", overwrite: true, onComplete: function () { rejilla.style.height = ""; } });
        F.from(antes, {
          duration: 0.8, ease: "expo.out", absolute: true, scale: true, stagger: 0.025, nested: true,
          onEnter: function (els) { return G.fromTo(els, { autoAlpha: 0, scale: 0.88 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: "expo.out" }); },
          onLeave: function (els) { return G.to(els, { autoAlpha: 0, scale: 0.88, duration: 0.35, ease: "power2.in" }); },
        });
      }
    }
    function marcar(grupo, clave, valor) {
      grupo.forEach(function (b) {
        var activo = b.dataset[clave] === valor;
        b.setAttribute("aria-pressed", activo ? "true" : "false");
        // En el teléfono las pestañas se deslizan de lado: la elegida se asoma si quedó fuera de vista.
        var fila = b.parentNode;
        if (activo && fila.scrollWidth > fila.clientWidth + 1) {
          var rb = b.getBoundingClientRect(), rf = fila.getBoundingClientRect();
          if (rb.left < rf.left || rb.right > rf.right) fila.scrollTo({ left: fila.scrollLeft + rb.left - rf.left - (rf.width - rb.width) / 2, behavior: "smooth" });
        }
      });
    }
    // El hash guarda la prenda y el lado juntos (p. ej. #pantalones+lado-a) para poder compartir el filtro.
    function elegir(tipo, lado, actualizarHash, animar) {
      estado.tipo = tipo;
      estado.lado = lado;
      marcar(tipos, "tipoFiltro", tipo);
      marcar(lados, "lado", lado);
      if (actualizarHash && history.replaceState) {
        var partes = [tipo, lado].filter(function (p) { return p !== "todos"; });
        history.replaceState(null, "", partes.length ? "#" + partes.join("+") : location.pathname + location.search);
      }
      aplicar(animar);
    }
    tipos.forEach(function (b) { b.addEventListener("click", function () { elegir(b.dataset.tipoFiltro, estado.lado, true, true); }); });
    lados.forEach(function (b) { b.addEventListener("click", function () { elegir(estado.tipo, b.dataset.lado, true, true); }); });
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        var on = c.getAttribute("aria-pressed") !== "true";
        c.setAttribute("aria-pressed", on ? "true" : "false");
        estado.chips[c.dataset.chip] = on;
        aplicar(true);
      });
    });
    function desdeHash(animar) {
      var tipo = "todos", lado = "todos";
      location.hash.replace("#", "").split("+").forEach(function (p) {
        if (p === "lado-a" || p === "lado-b") lado = p;
        else if (conocidos.indexOf(p) > -1) tipo = p;
      });
      elegir(tipo, lado, false, animar);
    }
    window.addEventListener("hashchange", function () { desdeHash(true); });
    desdeHash(false);
  }

  /* ─── Ficha: selector de color (las variables registradas con @property se funden) ── */
  function initColores() {
    var grupo = $("[data-colores]");
    if (!grupo || grupo.dataset.listo) return;
    grupo.dataset.listo = "1";
    var destino = $("[data-lienzo]"), nombre = $("[data-nombre-color]");
    var mapa = { vestido: "--v-anim", lunar: "--l-anim", detalle: "--d-anim", costura: "--c-anim" };
    $$("[data-color]", grupo).forEach(function (b) {
      b.addEventListener("click", function () {
        Object.keys(mapa).forEach(function (k) { destino.style.setProperty(mapa[k], b.dataset[k]); });
        $$("[data-color]", grupo).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (nombre) {
          nombre.textContent = b.dataset.color;
          if (conGSAP) G.fromTo(nombre, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "expo.out" });
        }
      });
    });
  }

  /* ─── Ficha: galería deslizable ↔ miniaturas ─────────────────────────────── */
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

  /* ─── Ficha: lupa circular sobre el boceto (solo con mouse) ──────────────────── */
  function initLupa() {
    if (!punteroFino) return;
    $$("[data-lupa]").forEach(function (vista) {
      var svg = $("svg", vista);
      if (!svg || vista.dataset.lupaLista) return;
      vista.dataset.lupaLista = "1";
      var Z = 2.4, R = 95, lupa = doc.createElement("div"), copia = svg.cloneNode(true);
      lupa.className = "lupa";
      lupa.setAttribute("aria-hidden", "true");
      copia.removeAttribute("role");
      copia.removeAttribute("aria-label");
      $$("[id]", copia).forEach(function (n) { n.removeAttribute("id"); });   // sus url(#…) apuntan a las definiciones del original
      $$("title", copia).forEach(function (n) { n.remove(); });
      lupa.appendChild(copia);
      vista.appendChild(lupa);
      vista.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var rv = vista.getBoundingClientRect(), rs = svg.getBoundingClientRect();
        lupa.style.transform = "translate(" + (e.clientX - rv.left) + "px," + (e.clientY - rv.top) + "px)";
        copia.style.width = rs.width * Z + "px";
        copia.style.height = rs.height * Z + "px";
        copia.style.transform = "translate(" + (R - (e.clientX - rs.left) * Z) + "px," + (R - (e.clientY - rs.top) * Z) + "px)";
        lupa.classList.add("activa");
      });
      vista.addEventListener("pointerleave", function () { lupa.classList.remove("activa"); });
    });
  }

  function boot() {
    // Primero lo que no depende del scroll; luego las escenas fijas (en orden de página) y al final lo demás,
    // para que ScrollTrigger calcule las posiciones con el espacio que agregan las escenas fijas.
    safe(initMenu, "menú");
    safe(initCabecera, "cabecera");
    safe(initCursor, "cursor");
    safe(initMagnetico, "botones magnéticos");
    safe(initIntro, "intro");
    safe(initPortada, "portada");
    setTimeout(terminarIntro, 3600);
    safe(initMomentoY, "¿Por qué Y?");
    safe(initViaje, "Lado A → Lado B");
    safe(initTitulares, "titulares");
    safe(initIluminar, "la idea");
    safe(initPila, "detalles");
    safe(initCuadras, "10 cuadras");
    safe(initSello, "sello");
    safe(initContar, "cifras");
    safe(initMarquesina, "marquesina");
    safe(initParalaje, "lookbook");
    safe(initRevelar, "revelado");
    safe(initTarjetas, "tarjetas");
    safe(initFiltros, "filtros");
    safe(initColores, "colores");
    safe(initGaleria, "galería");
    safe(initLupa, "lupa");
    if (conGSAP) {
      safe(function () { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { ST.refresh(); }); }, "fuentes");
      window.addEventListener("load", function () { ST.refresh(); });
    }
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
