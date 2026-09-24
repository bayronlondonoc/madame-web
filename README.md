# Madame — sitio web (boceto de tienda, Colección 01)

Sitio estático de la marca Madame: vestidos con la elegancia de los 80, hechos para caminar. Está en preparación: sin precios, sin compra y sin canales de contacto, solo la información de la Colección 01 ("próximamente").

- 12 vestidos, cada uno con su ficha en `vestidos/`.
- Bocetos técnicos propios en SVG (frente, espalda, detalle y tela) con selector de color.
- HTML + CSS + JS sin dependencias ni paso de compilación. Fuentes Bodoni Moda y Jost (OFL) servidas desde `assets/fonts`.
- `/branding/`: manual de marca interno (noindex, sin enlaces desde el sitio).
- Todo el sitio lleva `noindex` mientras sea boceto: quitarlo en el lanzamiento.

Se genera desde el repositorio privado del proyecto (`herramientas/generar-web.js`). No editar estos archivos a mano: se sobrescriben en cada generación.
