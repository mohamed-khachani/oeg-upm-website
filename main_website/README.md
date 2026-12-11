# Ontology Engineering Group · UPM

> Este directorio es ahora el proyecto y repositorio de la web pública. El portal React está en `../admin_portal`, con su propio `package.json`, configuración y Git. Los scripts de contenido y los lanzadores se mantienen en `scripts/` dentro de este repositorio.
>
> Desde el workspace, `./run.sh build` construye ambos proyectos, `./dev.sh` activa edición local automática sin push y `./start.sh` sirve los builds. También puedes usar estos tres scripts desde este directorio. La web utiliza el puerto 4321 y el portal el 8001 por defecto. Los cambios válidos del portal aparecen en la web al usar `dev`; `start` mantiene el build estático.


Web académica estática construida con Astro, TypeScript estricto, Tailwind CSS y SVG. Identidad basada en los azules de la web oficial (`#2F466A`, `#36517C`) y el acento rojo de su cabecera. Los logos y las fotografías proceden de la copia oficial facilitada por el propietario del proyecto.

## Desarrollo

Node.js 22.12 o superior; se ha construido en Node 26.

```sh
npm ci
npm run dev
npm run validate
npm run build
npm test
npm run preview
```

Astro muestra la URL y el puerto elegidos. Versiones fijadas mediante `package-lock.json`. `dist/` es el resultado distribuible. No requiere servidor de aplicaciones, base de datos, CMS ni SSR. La búsqueda funciona en producción sin un servicio externo.

## Arquitectura

- `content/`: única fuente de datos editoriales, perfiles, entidades, páginas, configuración y traducciones.
- `schemas/`: JSON Schema Draft 2020-12 para cada tipo de contenido y configuración; `additionalProperties: false` evita errores de escritura.
- `src/types/content.ts`: tipos generados desde los schemas, nunca editar a mano.
- `src/content.config.ts`: Astro Content Collection con el mismo validador AJV utilizado en el build.
- `src/lib/relations/`: resolución centralizada de relaciones y atribuciones históricas.
- `src/lib/search.ts`: índice estático por idioma; algoritmo compartido con `search-client.ts` y pesos en `content/config/search.json`.
- `src/components/`, `src/layouts/`, `src/styles/`: presentación.
- `content/blog/<slug>/{metadata.json,en.mdx,es.mdx}`: noticias y artículos.
- `public/branding/`, `public/media/`: archivos auténticos servidos localmente.
- `scripts/`: validación, tipos, operaciones de contenido y comprobaciones de integridad.

## Contenidos y estado de la migración

La copia del 3 de diciembre de 2026 contiene material de distintas épocas. El catálogo incluye cinco líneas de investigación, veintisiete perfiles, diecinueve proyectos, dieciséis publicaciones científicas, 331 recursos y siete artículos/noticias. No se afirma que estas sean todas las personas o publicaciones actuales del grupo. El catálogo completo restante está identificado en `docs/migration-inventory.json`. El grupo debe confirmar miembros y roles vigentes, completar la bibliografía y revisar el contenido antes de sustituir la web institucional. Los enlaces a las fuentes se conservan en cada entidad.

Las biografías inglesas proceden de la fuente; las españolas son resúmenes identificables del perfil institucional, sin atribuir logros no verificados. Las noticias cuyo original solo estaba en español tienen un resumen editorial en inglés. Se añadieron tres artículos divulgativos originales bilingües. No se inventan abstracts, fechas, puestos abiertos, presupuestos ni indicadores de impacto. Los contadores se calculan sobre los archivos migrados y se presentan como tales.

La importación inicial queda documentada en `scripts/migrate.mjs`, `setup-model.mjs`, `refine-content.mjs` y `extend-model.mjs`; son herramientas de inicialización, no deben volver a ejecutarse sobre contenido editado, ya que sobrescriben datos.

## Gestión de contenidos

Consulta [CONTRIBUTING.md](CONTRIBUTING.md). Cada entidad vive en su propio JSON. Usa los campos bilingües `en` y `es`, identificadores estables y slugs separados. Las rutas `/en/` y `/es/` se generan para cada entidad pública.

```sh
npm run content -- add person /ruta/perfil.json
npm run content -- add publication /ruta/publicacion.json
npm run content -- add project /ruta/proyecto.json
npm run content -- add opportunity /ruta/oferta.json
npm run content -- archive person identificador 2026-12-05
npm run content -- restore person identificador
npm run content -- archive opportunity identificador
npm run content -- restore opportunity identificador
```

El archivo de entrada debe cumplir su schema. El comando no sobrescribe destinos existentes. Valida siempre antes de proponer los cambios. Los archivados nunca se copian al resultado público ni se indexan. Las publicaciones conservan los nombres originales de sus autores; un autor archivado deja de tener un enlace público. Solo se exponen nombres históricos cuando una atribución publicada los necesita, nunca biografías, correos o archivos completos.

Las relaciones se escriben una sola vez en la entidad correspondiente; los perfiles las consultan automáticamente. No dupliques listas de publicaciones en los perfiles. Las páginas y titulares se editan en `content/pages/` y los textos de interfaz en `content/translations/`. `home.json` configura el orden de las líneas y proyectos destacados.

## Validación

`npm run build` regenera tipos, valida datos y relaciones, comprueba TypeScript y genera las rutas. Falla ante traducciones estructuradas ausentes, identificadores o slugs duplicados, referencias inválidas, imágenes ausentes, artículos MDX incompletos, fechas de oferta incoherentes y archivos de personas archivadas sin fecha de salida.

Los 19 tests comprueban relevancia de búsqueda, límites de publicación, relaciones científicas, ausencia de archivos privados, enlaces e imágenes locales, jerarquía del directorio, miniaturas de relaciones y nombres de transición compartidos del blog. Ejecutarlos después del build. No se han certificado puntuaciones Lighthouse.

## Internacionalización y temas

Inglés por defecto. El selector mantiene ruta equivalente, filtros y fragmento; la raíz usa la preferencia guardada. `hreflang`, canonicals y sitemap se generan estáticamente. El tema sigue al sistema hasta que se elige manualmente. El botón inicia una expansión circular con View Transition API y radio calculado desde su centro; hay fallback y respeto a movimiento reducido. El pie permite restaurar el tema del sistema. Ambos temas usan paletas propias.

## Búsqueda

Índices JSON independientes por idioma; descarga bajo demanda. Acceso con `Ctrl/Cmd + K`, diálogo accesible y página completa con filtros. La coincidencia exacta y el título pesan más que las menciones. Se normalizan mayúsculas y tildes. Las entradas privadas, archivadas, borradores y noticias futuras quedan excluidas. Para un catálogo mucho mayor puede sustituirse por Pagefind sin cambiar el modelo editorial.

## Contacto

**El endpoint real se configura en `content/config/contact.json`.** No hay uno facilitado; el formulario no aparece en la interfaz hasta que haya un endpoint habilitado. Para habilitarlo, establece `enabled: true`, un endpoint HTTPS y el tiempo de espera. Acepta un POST JSON con `name`, `email`, `organisation`, `subject`, `type`, `message`, `consent` y `website` (honeypot).

El receptor debe habilitar CORS para el dominio final, validar los datos, limitar la frecuencia, filtrar spam y definir su política de privacidad. Cuando se habilita el formulario, el cliente valida campos, evita envíos dobles, aplica timeout y solo confirma envío si el HTTP es correcto. Revisa `privacy.json` y los textos legales antes de habilitar datos personales. No se incluye un correo institucional no verificado.

## Artículos y oportunidades

MDX incorpora formato Markdown, código con resaltado, tablas, encabezados con índice y componentes Astro opcionales. Usa SVG para diagramas; las expresiones matemáticas necesitan una integración editorial adicional si se requiere notación LaTeX. Los metadatos separados gestionan autorías y menciones. RSS por idioma disponible en `/en/rss.xml` y `/es/rss.xml`.

Una noticia con `status: draft` o `publishedAt` futuro queda fuera de las rutas, índices y feeds. Las ofertas cerradas o expiradas no aparecen entre las abiertas. La evaluación ocurre al compilar: **programa reconstrucciones periódicas** en el alojamiento si utilizas fechas programadas. No se conectan automáticamente ORCID, DBLP, Crossref u OpenAlex.

## Despliegue

Ejecuta `npm ci && npm run build` y publica únicamente `dist/` en alojamiento estático. Configura el dominio final en `astro.config.mjs` y `content/config/site.json`. El servidor debe servir directorios con `index.html` y `404.html` como error, sin fallback SPA. `_redirects` incluye equivalencias conocidas para Netlify/Cloudflare Pages; para Apache/Nginx convierte esas reglas antes de reemplazar la web antigua. Preserva el sitio y las rutas no migradas hasta completar la revisión del inventario.

No se ha publicado ni sustituido el dominio oficial. No expongas `content/`, `schemas/`, `docs/`, los prompts ni archivos de desarrollo en el hosting.

## Gráficos e imágenes

El grafo principal y las visualizaciones de investigación son SVG originales implementados con código: no requieren imágenes generadas ni servicios de terceros. Los logos y retratos originales se mantienen locales; no se sintetizan personas o escenas institucionales. Consulta `docs/image-generation.md`.

## Author

Website designed and developed by Mohamed Khachani.

- GitHub: https://github.com/mohamed-khachani
- LinkedIn: pendiente de configuración; no se ha facilitado una URL verificada.

## Segunda versión: identidad editorial y contenido ampliado

El catálogo actual contiene **27 personas, 19 proyectos, 16 publicaciones, 331 recursos, 5 líneas de investigación y 7 artículos/noticias**. Se priorizó el directorio español actualizado de la copia local y se contrastaron retratos, enlaces y bibliografía con páginas institucionales, personales y editoriales. Las fuentes permanecen en los JSON; la interfaz pública presenta el contenido académico sin mensajes técnicos de migración.

El directorio se organiza en Dirección, Profesorado, Investigación, Doctorado, Ingeniería y Coordinación. La configuración de secciones está en `content/config/directory.json`. Los retratos conservan su color y usan el punto focal configurado en `photoPosition`. Los perfiles muestran enlaces reales a sitios personales, Scholar, ORCID, GitHub, LinkedIn y otros servicios cuando están disponibles; no se generan cuentas supuestas.

`content/config/media.json` configura fotografías locales para portada, grupo, investigación y artículos. Consulta `docs/media-sources.md` para créditos y licencias. No se han generado imágenes con IA. Las imágenes genéricas ilustran conceptos y no se presentan como instalaciones de OEG. Se mantienen los créditos de las fotografías CC BY-SA.

Los artículos `knowledge-graphs-in-practice`, `ontology-quality-by-design` y `from-data-to-reusable-science` son textos divulgativos originales bilingües preparados para esta edición. No anuncian eventos o resultados ficticios ni atribuyen su autoría a investigadores concretos.

Astro ClientRouter ofrece navegación con transiciones y portadas compartidas entre tarjetas del blog y artículos. El JavaScript se reinicializa en `astro:page-load`, cancelando manejadores del documento anteriores. Los filtros y la paginación animan los resultados, respetan movimiento reducido y mantienen el estado de navegación de Astro al actualizar la URL.

Los filtros de publicaciones separan búsqueda, filtros frecuentes y filtros avanzados, con chips de selección y limpieza. El directorio filtra dentro de sus categorías y oculta las categorías sin coincidencias. Contacto muestra vías académicas utilizables; solo presenta el formulario cuando su endpoint está habilitado. Nunca simula un envío correcto.

Se inicializó Git en `main`. El primer commit conserva la versión inicial; los siguientes separan ampliación de contenidos y rediseño. No se ha creado un repositorio remoto ni un servidor Git, conforme a la aclaración del usuario.

## Interacción y catálogo de software

Se integran los 327 registros del catálogo oficial de GitHub, deduplicados con los recursos existentes: 331 fichas en total. El importador, los campos y la versión de procedencia están documentados en [docs/software-catalog.md](docs/software-catalog.md). Las imágenes disponibles se sirven localmente; las fichas muestran licencia, versión, lenguajes y enlaces cuando existen.

La búsqueda del directorio y de actualidad empieza plegada y se abre desde Buscar. Ordenar permanece visible; Más filtros solo aparece en publicaciones, donde despliega controles reales. Las pestañas de investigación conservan la altura de su panel más largo. La navegación cambia la posición de scroll de forma inmediata y mantiene las transiciones compartidas de retratos, portadas y logos. El cambio de tema usa una única captura circular de toda la página.

Los artículos incluyen índice con sección activa, alternativa desplegable en móvil y progreso de lectura. Las fechas se muestran sin hora; cuando solo existe una fecha de acto o un año histórico se identifica ese dato sin inventar una fecha de publicación. Las 16 publicaciones incorporan resúmenes académicos bilingües originales basados en las fuentes de los artículos, diferenciados de los abstracts de sus autores.

## Organización de páginas y artículos multimedia

Cada sección tiene rutas explícitas bajo `src/pages/[lang]/`, con un listado y un detalle propios. Las páginas informativas también son independientes. Los layouts comparten estructura y los componentes de `detail/` separan biografía, citas, relaciones y barras laterales. Consulta [docs/architecture.md](docs/architecture.md) para saber dónde modificar cada responsabilidad.

El artículo bilingüe **De los datos a un grafo conectado: un cuaderno práctico** muestra diagramas SVG, fotografías con créditos, tablas, CSV descargable, código RDF/SPARQL, un archivo real de GitHub con revisión fija y un mapa de Google Maps. Los componentes están preparados para reutilizarlos en otros MDX; véase [docs/article-components.md](docs/article-components.md).

## Managing content with Python

Use the small scripts in `scripts/content_management/` to create and update content. See [docs/python-content-scripts.md](docs/python-content-scripts.md) for examples. The previous data CLI is preserved in `scripts/archive/previous_data_cli/`.
