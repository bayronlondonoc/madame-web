# Señorita Y — sitio web (boceto de tienda, Colección 01)

Sitio estático de la marca Señorita Y: ropa elegante para mujer, hecha para caminar. Está en preparación: sin precios, sin compra y sin canales de contacto, solo la información de la Colección 01 ("próximamente").

- 18 prendas (12 vestidos, 2 faldas, 2 pantalones, 2 blusas), cada una con su ficha en `vestidos/`, `faldas/`, `pantalones/`, `blusas/`, con bocetos técnicos propios en SVG (frente, espalda, detalle y tela), selector de color y lupa.
- Movimiento: GSAP 3.15 (ScrollTrigger, SplitText, DrawSVG, MorphSVG y Flip) servido desde `assets/lib`, satín en WebGL (`assets/js/satin.js`) y View Transitions entre páginas.
- HTML + CSS + JS sin paso de compilación. Todo el contenido está en el HTML: si una animación falla, la página se lee completa.
- Fuentes Bodoni Moda y Jost (OFL) servidas desde `assets/fonts`.
- `/branding/`: manual de marca interno (noindex, sin enlaces desde el sitio).
- Todo el sitio lleva `noindex` mientras sea boceto: quitarlo en el lanzamiento.

Se genera desde el repositorio privado del proyecto (`herramientas/generar-web.js`). No editar estos archivos a mano: se sobrescriben en cada generación.
