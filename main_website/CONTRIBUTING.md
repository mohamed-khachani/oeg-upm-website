# Contribuir a la web de OEG

No necesitas editar componentes para actualizar contenidos. Utiliza un editor de texto o la interfaz de GitHub. Todos los cambios deben revisarse mediante pull request.

## Herramientas Python

Utiliza los scripts individuales documentados en [docs/python-content-scripts.md](docs/python-content-scripts.md) para crear y actualizar contenido. No necesitan paquetes de Python. El CLI anterior se conserva en `scripts/archive/previous_data_cli/`.

## Actualizar un perfil

1. Abre `content/people/active/<id>.json`.
2. Modifica biografía y roles en ambos idiomas. Mantén `id` y `slug` para preservar enlaces.
3. Guarda la fotografía oficial en `public/media/` y utiliza una ruta `/media/foto.ext` en `photo`.
4. Comprueba los identificadores de `researchAreaIds` en `content/research/`.
5. Ejecuta `npm run validate` y `npm run build`.

No publiques datos privados ni inventes fotografías. Los campos opcionales válidos están documentados por `schemas/person.schema.json`.

## Añadir un miembro

Copia un perfil existente a un archivo temporal, cambia su identificador, nombre, fotografía, biografía, roles y relaciones con datos reales. Elimina las propiedades que no correspondan; no publiques la identidad de la plantilla. Importa con `npm run content -- add person /ruta/nuevo-perfil.json`. `roles` es un array y admite múltiples roles. Las publicaciones y proyectos aparecerán automáticamente al añadir allí su identificador.

## Archivar o restaurar un miembro

Usa `npm run content -- archive person <id> YYYY-MM-DD`, con la fecha real de salida. El perfil se mueve a `content/people/archive/`. Las publicaciones mantienen el nombre del autor y dejan de enlazar al perfil. Para restaurarlo: `npm run content -- restore person <id>`. Revisa sus datos, valida y reconstruye. Nunca cambies las atribuciones bibliográficas históricas.

## Añadir una publicación

Copia la estructura de `content/publications/`, rellena título original, año, revista/editorial, autores en su orden original y BibTeX. Para un autor de OEG, utiliza `personId`; para un autor externo usa `personId: null` y su nombre. No traduzcas el título bibliográfico. Añade DOI o links solo si están verificados. Importa con `npm run content -- add publication /ruta/registro.json`.

## Crear un artículo

Crea `content/blog/<slug>/metadata.json`, `en.mdx` y `es.mdx`. Usa `schemas/blog-post.schema.json`. `authorIds` identifica a quienes escribieron el artículo y `mentionedPersonIds` a quienes se menciona. Son relaciones diferentes. `status: draft` no se publica. Para fechas futuras usa `publishedAt`; se requiere un nuevo build cuando llegue la fecha. Revisa el formato y los enlaces en la vista local antes de publicar.

## Añadir un proyecto o recurso

Copia una estructura de su carpeta, utiliza los datos de la fuente oficial y añade `researchAreaIds` y `personIds` verificados. Los proyectos finalizados conservan sus páginas. Si solo se dispone de una fuente histórica, mantén `status: historical`. Importa con `npm run content -- add project /ruta/proyecto.json` o `add resource /ruta/recurso.json`.

## Publicar una oportunidad

Crea un JSON que cumpla `schemas/opportunity.schema.json`. Incluye los datos bilingües, `type`, `status: open`, `publishedAt`, `applicationDeadline`, contacto verificado y relaciones. Los requisitos, condiciones y responsabilidades pueden escribirse en arrays bilingües. Importa con `npm run content -- add opportunity /ruta/oferta.json`. La página se genera automáticamente. Archiva con `npm run content -- archive opportunity <id>`. No publiques convocatorias expiradas como abiertas.

## Revisar y proponer los cambios

```sh
npm run validate
npm run build
npm test
npm run dev
```

Revisa inglés y español, enlaces, fotografías y móvil. Si algo falla, el mensaje indica el archivo o campo que debes corregir. En GitHub crea una rama, sube los cambios y abre una pull request describiendo qué contenido has actualizado y enlazando su fuente. Espera la revisión de una persona del grupo. El despliegue no se realiza desde estos scripts.
