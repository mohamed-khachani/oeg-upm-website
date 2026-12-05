# Artículos con contenido multimedia

El ejemplo completo está en `content/blog/connected-data-notebook/`, con `en.mdx`, `es.mdx` y metadatos separados. El artículo se publica en `/en/blog/connected-data-notebook/` y `/es/blog/connected-data-notebook/`.

## Bloques disponibles

| Componente        | Responsabilidad                                                               |
| ----------------- | ----------------------------------------------------------------------------- |
| `ArticleImage`    | Imagen local, texto alternativo, pie, autor y enlace a licencia               |
| `PipelineDiagram` | Flujo SVG con etapas y descripción accesible; desplazamiento interno en móvil |
| `GraphDiagram`    | Relación entre sensor, observación, propiedad y resultado                     |
| `GitHubCode`      | Archivo real resaltado, copia, enlace al archivo y revisión fija              |
| `GoogleMap`       | Mapa interactivo con carga diferida y enlace para abrirlo en Google Maps      |
| `Callout`         | Nota editorial destacada                                                      |

Los bloques se importan directamente en MDX desde `src/components/article/`. Los textos del artículo, títulos, pies y etiquetas de diagramas se escriben en cada versión lingüística. Los botones compartidos usan `content/translations/`. Los encabezados Markdown alimentan automáticamente el índice y el progreso existentes.

Markdown proporciona tablas, listas y bloques de código resaltados. Para contenido desplegable puede utilizarse `<details class="article-disclosure">` con `<summary>`. Los diagramas, tablas y bloques de código mantienen su propio desplazamiento horizontal cuando lo necesitan; no deben ensanchar el artículo en móvil.

## Código de GitHub y procedencia

El artículo incorpora sin modificaciones `examples/dataframe/kg_generation.py` del repositorio `morph-kgc/morph-kgc`, revisión `85933595633297adb91c93761699b0f455291f4f`. La copia local está en el directorio del artículo, junto con la licencia Apache 2.0 completa. Se importa mediante `?raw` y se presenta con Astro Code. Los créditos originales permanecen en el archivo y junto al bloque.

Es una incrustación estática del contenido del archivo de GitHub, no un iframe de GitHub ni un Gist. No ejecuta scripts externos ni necesita una petición de red para mostrar el código. Los enlaces a archivo, revisión y licencia apuntan a la misma revisión. Para actualizarlo, revisa el nuevo archivo, conserva su licencia y actualiza conjuntamente la copia local y el SHA indicado en ambos MDX. El componente exige un repositorio y un SHA explícitos.

Los fragmentos RDF/SPARQL y el CSV son ejemplos educativos originales. Las observaciones son ficticias, sin atribuir mediciones ni instalaciones al grupo. El ejemplo Python oficial utiliza otro dominio; el texto distingue ambos ejemplos y enlaza su mapeo.

## Mapa e imágenes

El mapa sitúa la ETSI Informáticos de la UPM y se carga desde Google Maps al acercarse a su posición. Su título, pie y enlace alternativo permanecen disponibles. La página de privacidad describe esta carga externa. El artículo no envía datos del visitante a un servicio propio ni ejecuta consultas científicas en su navegador.

Las fotos se reutilizan desde `content/config/media.json` con crédito y enlace a licencia. El mapa se comprobó cargado en navegador real. No se generaron imágenes con IA ni se añadió un servicio de diagramas.
