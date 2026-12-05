# Ontology Engineering Group · UPM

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

La copia del 3 de diciembre de 2026 contiene material de distintas épocas. Se migraron cinco líneas de investigación, doce perfiles docentes, seis proyectos históricos, cuatro registros bibliográficos, cuatro recursos y tres noticias. No se afirma que estas sean todas las personas o publicaciones actuales del grupo. El catálogo completo restante está identificado en `docs/migration-inventory.json`. El grupo debe confirmar miembros y roles vigentes, completar la bibliografía y revisar el contenido antes de sustituir la web institucional. Los enlaces a las fuentes se conservan en cada entidad.

Las biografías inglesas proceden de la fuente; las españolas son resúmenes identificables del perfil institucional, sin atribuir logros no verificados. Los artículos cuyo original solo estaba en español tienen un resumen editorial en inglés. No se inventan abstracts, fechas, puestos abiertos, presupuestos ni indicadores de impacto. Los contadores se calculan sobre los archivos migrados y se presentan como tales.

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

Los tests comprueban relevancia de búsqueda, límites de publicación, relaciones científicas, ausencia de archivos privados y enlaces locales de todas las páginas generadas. Ejecutarlos después del build. No se han certificado puntuaciones Lighthouse.

## Internacionalización y temas

Inglés por defecto. El selector mantiene ruta equivalente, filtros y fragmento; la raíz usa la preferencia guardada. `hreflang`, canonicals y sitemap se generan estáticamente. El tema sigue al sistema hasta que se elige manualmente. El botón inicia una expansión circular con View Transition API y radio calculado desde su centro; hay fallback y respeto a movimiento reducido. El pie permite restaurar el tema del sistema. Ambos temas usan paletas propias.

## Búsqueda

Índices JSON independientes por idioma; descarga bajo demanda. Acceso con `Ctrl/Cmd + K`, diálogo accesible y página completa con filtros. La coincidencia exacta y el título pesan más que las menciones. Se normalizan mayúsculas y tildes. Las entradas privadas, archivadas, borradores y noticias futuras quedan excluidas. Para un catálogo mucho mayor puede sustituirse por Pagefind sin cambiar el modelo editorial.

## Contacto

**El endpoint real se configura en `content/config/contact.json`.** No hay uno facilitado; el formulario se entrega desactivado y lo comunica al visitante. Para habilitarlo, establece `enabled: true`, un endpoint HTTPS y el tiempo de espera. Acepta un POST JSON con `name`, `email`, `organisation`, `subject`, `type`, `message`, `consent` y `website` (honeypot).

El receptor debe habilitar CORS para el dominio final, validar los datos, limitar la frecuencia, filtrar spam y definir su política de privacidad. El cliente valida campos, evita envíos dobles, aplica timeout y solo confirma envío si el HTTP es correcto. Revisa `privacy.json` y los textos legales antes de habilitar datos personales. No se incluye un correo institucional no verificado.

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
