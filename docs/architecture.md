# Arquitectura

El build valida `content/` con AJV, regenera tipos desde JSON Schema y genera rutas estáticas bilingües con Astro. Content Collections reutiliza `validateFile`. El navegador recibe un módulo de JavaScript nativo para búsquedas, filtros, pestañas, preferencias, portapapeles y formulario, sin hidratar frameworks.

Los datos viven fuera de los componentes. Los perfiles consultan relaciones de las demás entidades. El archivo de personas se lee únicamente en build para verificar referencias y recuperar nombres en atribuciones históricas; nunca se sirve como un catálogo público. Las publicaciones conservan el orden y los nombres bibliográficos.

La búsqueda JSON es una alternativa estática ligera a Pagefind; usa pesos configurables, coincidencia por términos, normalización y clasificación por exactitud, títulos, autores y descripción. No se descarga hasta abrir la búsqueda.

## Límites deliberados

La migración es una selección trazable de la copia aportada, no un registro institucional actualizado. Los modelos contemplan campos opcionales que no se rellenan sin evidencia. No hay integraciones bibliográficas automáticas, backend ni endpoint ficticio de contacto. Los despliegues deben servir el error localizado según la ruta; véase deployment.md.

## Rutas y composición

Las URLs conservan su estructura, pero cada familia tiene ahora un directorio explícito en `src/pages/[lang]/`: `people`, `research`, `projects`, `publications`, `resources`, `blog` y `join-us`. Cada uno contiene `index.astro` y `[slug].astro`. Las páginas `about`, `contact`, `search` y `privacy` son rutas independientes. Ya no hay un `[section].astro` ni una plantilla de detalle que decida todo el sitio mediante condicionales.

- `lib/routes.ts` genera únicamente los parámetros de idioma y entidad para `getStaticPaths`.
- `SectionLayout` compone el marco común de listados y páginas informativas con `sections/SectionHero`.
- `EntityLayout` compone la cabecera y la rejilla de detalle. Recibe el contenido principal y los slots `aside` y `before-hero`.
- `components/detail/` separa biografía, publicaciones de una persona, resumen y citas de un paper, navegación entre papers, narrativa de investigación, relaciones y barras laterales.
- `components/contact/ContactForm` encapsula el formulario y su configuración. La ruta de contacto conserva la ubicación y las vías de contacto.
- `lib/academic-links.ts` centraliza etiquetas y selección de enlaces académicos.
- Solo la ruta de blog importa y compila MDX. Los listados y las demás familias no cargan esa responsabilidad.

Para cambiar el cuerpo de una publicación, edita `PublicationBody`; para cambiar la composición de una ficha de proyecto, edita `pages/[lang]/projects/[slug].astro`. Mantén decisiones de composición en las rutas y deja los componentes compartidos centrados en una responsabilidad. Los datos y las traducciones siguen en `content/`.

## Medios editoriales reutilizables

`components/article/` incluye imágenes con crédito y licencia, diagramas SVG accesibles, avisos editoriales, código de GitHub con revisión fija y mapas de Google Maps. Los estilos de estos bloques se importan únicamente desde la ruta de artículos. Véase [article-components.md](article-components.md) para escribir nuevos artículos.

Las relaciones de investigación resuelven su imagen desde `content/config/media.json`; tarjetas y cabeceras comparten `research-image-ID` como nombre de transición. El mismo componente sirve para proyectos, perfiles, recursos y publicaciones.
