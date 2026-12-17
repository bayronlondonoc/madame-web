/* Señorita Y — satín vivo de la portada (WebGL, IIFE, sin librerías).
   Un sombreador dibuja una tela de satín burdeos con pliegues que se mueven despacio; el brillo
   sigue al puntero (en pantallas táctiles pasea solo). Se dibuja a media resolución (el satín es
   suave), se detiene fuera de pantalla o con la pestaña oculta, y si no hay WebGL queda el
   degradado burdeos del CSS. */
(function () {
  "use strict";

  var VERTICES = "attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var FRAGMENTOS = [
    "precision mediump float;",
    "varying vec2 vUv;",
    "uniform vec2 uRes;",
    "uniform float uTiempo;",
    "uniform vec2 uLuz;",
    // Pliegues de la tela: tres ondas que se deforman entre sí. Devuelve la pendiente (derivada exacta).
    "vec2 pendiente(vec2 q, float t){",
    "  float a1 = q.x*1.55 + t*.32 + sin(q.y*1.15 + t*.21)*1.35;",
    "  float a2 = q.y*2.25 - t*.27 + sin(q.x*1.75 - t*.16)*1.05;",
    "  float a3 = (q.x*.8 + q.y)*3.3 + t*.19;",
    "  float c1 = cos(a1)*.52, c2 = cos(a2)*.30, c3 = cos(a3)*.10;",
    "  float dx = c1*1.55 + c2*1.05*cos(q.x*1.75 - t*.16)*1.75 + c3*3.3*.8;",
    "  float dy = c1*1.35*cos(q.y*1.15 + t*.21)*1.15 + c2*2.25 + c3*3.3;",
    "  return vec2(dx, dy);",
    "}",
    "void main(){",
    "  float aspecto = uRes.x / uRes.y;",
    "  vec2 p = (vUv - .5) * vec2(aspecto, 1.) * 2.4;",
    "  float t = uTiempo;",
    "  vec2 q = p + .32*vec2(sin(p.y*1.25 + t*.2), cos(p.x*1.05 - t*.17));",
    "  vec2 g = pendiente(q, t);",
    "  vec3 n = normalize(vec3(-g*.42, 1.));",
    "  vec2 l = (uLuz - .5) * vec2(aspecto, 1.) * 2.4;",
    "  vec3 L = normalize(vec3(l - p, 1.2));",
    "  vec3 H = normalize(L + vec3(0., 0., 1.));",
    "  float dif = clamp(dot(n, L), 0., 1.);",
    "  float esp = pow(clamp(dot(n, H), 0., 1.), 30.);",
    "  float borde = pow(1. - n.z, 1.5);",
    "  vec3 sombra = vec3(.11, .025, .05);",
    "  vec3 burdeos = vec3(.42, .114, .184);",
    "  vec3 vino = vec3(.58, .18, .26);",
    "  vec3 rosa = vec3(.85, .64, .65);",
    "  vec3 col = mix(sombra, burdeos, smoothstep(.05, .78, dif));",
    "  col = mix(col, vino, smoothstep(.78, 1., dif) * .55);",
    "  col += rosa * esp * .42 + vino * borde * .3;",
    "  float d = length((vUv - vec2(.6, .5)) * vec2(aspecto * .8, 1.));",
    "  col *= mix(1.05, .48, smoothstep(.2, 1.15, d));",
    "  float grano = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);",
    "  gl_FragColor = vec4(col + (grano - .5) * .02, 1.);",
    "}",
  ].join("\n");

  function iniciar() {
    var lienzo = document.querySelector("[data-satin]");
    if (!lienzo || lienzo.dataset.listo) return;
    lienzo.dataset.listo = "1";
    var gl;
    try { gl = lienzo.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: "low-power" }); } catch (e) { gl = null; }
    if (!gl) return;

    function sombreador(tipo, fuente) {
      var s = gl.createShader(tipo);
      gl.shaderSource(s, fuente);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn("[satín]", gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = sombreador(gl.VERTEX_SHADER, VERTICES), fs = sombreador(gl.FRAGMENT_SHADER, FRAGMENTOS);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   // un triángulo que cubre la pantalla
    var pos = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, "uRes"), uTiempo = gl.getUniformLocation(prog, "uTiempo"), uLuz = gl.getUniformLocation(prog, "uLuz");

    var reducido = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var objetivo = { x: 0.7, y: 0.62 }, luz = { x: 0.7, y: 0.62 }, conPuntero = false;
    var visible = true, perdido = false, primero = true, raf = 0, ultimo = 0, tiempo = 8;

    function medir() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), escala = 0.5;
      var w = Math.max(2, Math.round(lienzo.clientWidth * dpr * escala)), h = Math.max(2, Math.round(lienzo.clientHeight * dpr * escala));
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(uRes, w, h);
    }
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = lienzo.getBoundingClientRect();
      if (!r.width || !r.height) return;
      objetivo.x = (e.clientX - r.left) / r.width;
      objetivo.y = 1 - (e.clientY - r.top) / r.height;
      conPuntero = true;
    }, { passive: true });

    function cuadro(ahora) {
      raf = 0;
      if (!visible || perdido || document.hidden) return;
      var dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 0.016;
      ultimo = ahora;
      tiempo += dt * (reducido ? 0.3 : 1);
      if (!conPuntero) { objetivo.x = 0.62 + Math.sin(tiempo * 0.23) * 0.24; objetivo.y = 0.58 + Math.cos(tiempo * 0.17) * 0.2; }
      luz.x += (objetivo.x - luz.x) * 0.05;
      luz.y += (objetivo.y - luz.y) * 0.05;
      medir();
      gl.uniform1f(uTiempo, tiempo);
      gl.uniform2f(uLuz, luz.x, luz.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (primero) { primero = false; lienzo.classList.add("lista"); }
      raf = requestAnimationFrame(cuadro);
    }
    function arrancar() { if (!raf && visible && !perdido && !document.hidden) { ultimo = 0; raf = requestAnimationFrame(cuadro); } }

    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; arrancar(); }).observe(lienzo);
    document.addEventListener("visibilitychange", arrancar);
    // Si el navegador recupera la memoria de la GPU, el lienzo se apaga y vuelve el degradado del CSS.
    lienzo.addEventListener("webglcontextlost", function (e) { e.preventDefault(); perdido = true; lienzo.classList.remove("lista"); });
    arrancar();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
