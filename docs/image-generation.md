# Dirección visual y procedencia

No se han generado imágenes raster con IA. Las ilustraciones originales necesarias se resuelven mediante SVG en `Graph.astro` y `Home.astro`: redes, aristas y estructuras de representación del conocimiento. Los temas claro y oscuro tienen sus propias variables de color y los movimientos respetan preferencias del usuario.

La marca OEG se muestra mediante una ventana CSS sobre el segmento izquierdo de la cabecera original `templates/themeflat/images/NewHeader.png`. El archivo completo permanece intacto en `public/branding/oeg-original.png`; no se ha recreado la marca. UPM procede de `images/stories/logos/upm.jpg`. Los retratos proceden de `images/stories/people/` y los logos de proyectos de sus páginas oficiales de la copia local.

Para futuras imágenes generadas, guarda el original en `assets/generated/<seccion>/`, un WebP/AVIF optimizado en `public/media/` y un `.prompt.md` privado junto al original con prompt completo, modelo, fecha, dimensiones y parámetros. No generes retratos ni instalaciones que aparenten documentar hechos reales. No publiques los prompts en `dist/`.
