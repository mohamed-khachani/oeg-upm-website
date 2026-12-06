# Verificación de interacción y catálogo · 5 de diciembre de 2026

- Build estático: 838 rutas; Astro check sin errores, advertencias ni hints.
- Validación: 424 archivos y 405 entidades; schemas, traducciones, relaciones e imágenes locales.
- 19 pruebas: búsqueda, publicación temporal, relaciones, enlaces e imágenes de todo el resultado, privacidad, directorio, miniaturas, transiciones compartidas, geometría del tema, progreso, controles plegados, integridad de los 327 registros y extensión de los resúmenes.
- Navegador: búsqueda del directorio plegada, apertura y filtrado por Daniel Garijo; perfil con scroll 0 y retrato compartido; cambio de tema con capas unificadas y limpieza posterior; ficha 3xtudio con logo compartido y licencia; consola sin errores.
- Pestañas de portada: altura medida de 474,78 px antes y después de activar IoT a 1280 px. La regla de visibilidad se mantiene en la capa base para superar el hidden de Tailwind sin excluir los paneles del cálculo de altura.
- Artículos: índice navega al encabezado con margen bajo la cabecera, actualiza sección activa y progreso; fechas sin hora. Solo hay un cuerpo de artículo.
- Responsive real a 390 px en iframe: directorio, actualidad y artículo. Buscadores plegados, botones y ordenación legibles; el índice móvil se despliega y se cierra al navegar a un encabezado.
- Pruebas visuales guardadas en preview-reading.png y preview-mobile.png. Los archivos temporales de QA no se incluyen en el resultado final.

El catálogo contiene 27 personas, 19 proyectos, 16 publicaciones, 331 recursos, 5 líneas y 7 artículos/noticias. Las fechas históricas conservan la precisión de las fuentes. No se ha publicado el sitio ni se han certificado métricas Lighthouse.

## Refactor y cuaderno multimedia

- Las rutas explícitas conservan todas las URLs del sitio anterior. El refactor por sí solo generó las mismas 836 páginas y pasó las 16 pruebas anteriores.
- Se añaden pruebas que comprueban biografías completas, resúmenes y citas tras la extracción de componentes; imágenes de áreas en todos los proyectos; y contenido multimedia del artículo en ambos idiomas.
- El artículo nuevo produce dos rutas adicionales. Se comprobaron dos SVG accesibles, dos figuras con fotografía, tabla, archivo CSV, copia exacta del código de GitHub, revisión fija, título de iframe y carga diferida del mapa.
- Navegador real: Google Maps cargado con la ubicación de la ETSI Informáticos; botón de copia con confirmación; índice, progreso y enlace de idioma presentes. No se detectaron errores de consola.
- Se comprobó a 390 px la contención del contenido. Una restricción de tamaño intrínseco de la rejilla causaba desbordamiento: `min-width: 0` permite ahora que diagramas, tablas y código se desplacen dentro de sus contenedores.
- READY4SmartCities muestra la fotografía de IoT en Investigación y comparte `research-image-data-integration` con la cabecera de la línea; la navegación termina con scroll 0.
- Pruebas visuales: `preview-notebook.png`, `preview-notebook-map.png` y `preview-notebook-mobile.png`. El archivo temporal de QA se eliminó antes de ejecutar la comprobación completa de enlaces e imágenes.

## Python data tooling · 6 December 2026

- 15 Python integration tests passed against isolated copies of the real data: every record family, blog publication readiness, archive/restore, identity stability, relationships, configuration, translations, images, ZIP round trips and traversal rejection, backups/undo, rollback after a simulated disk failure, locks and concurrent edits.
- Catalogue wrapper staging and explicit source SHA/date were tested with a controlled importer boundary; this validation did not refresh the live catalogue or download new logos.
- Creation shortcut smoke test completed with `--dry-run --diff`; no test article, profile or other data was written to the working repository.
- The CLI's full validation passes on the existing 424 data files and 405 entities.
- Website build still generates 838 routes with 0 errors, warnings or hints; all 19 existing site integrity tests pass. No website UI changes were made for this tooling work.
- Python scripts compile with the standard library only. Mutation validation reuses the installed Node/AJV validator; the catalogue importer also passes Node's syntax check.

## Simplified Python scripts

The earlier CLI is archived in `scripts/archive/previous_data_cli/`. Separate standard-library Python scripts now accept metadata JSON files and, for blog articles, two Markdown/MDX files. On an isolated copy of the repository, checks covered creating a person and blog draft, rejecting duplicates, archive/restore, publish/unpublish, body replacement, identity-preserving edits, translations, images, featured projects, deletion and rejection of a referenced person's deletion. The scripts perform basic input checks; the complete existing website validator remains the authoritative schema and relationship check. The site build produced 838 pages and all 19 site integrity tests passed.
