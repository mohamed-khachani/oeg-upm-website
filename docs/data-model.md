# Modelo de datos

Cada entidad tiene `schemaVersion`, `id`, `slug`, título y descripción bilingües, `source`, `researchAreaIds`, `personIds`, `projectIds` y `featured`. Los identificadores son estables; los slugs pertenecen a la URL. Los campos específicos están definidos en JSON Schema, del que se derivan los tipos TypeScript.

| Entidad | Directorio | Campos y relaciones específicas |
|---|---|---|
| Persona | people/active | Roles múltiples, foto, afiliación, biografía, intereses, enlaces y fechas |
| Persona archivada | people/archive | Mismo modelo, con fecha de salida obligatoria; sin página pública |
| Investigación | research | Etiquetas, objetivos, temas y responsables |
| Proyecto | projects | Estado, investigadores, fechas, financiación, instituciones, objetivos, resultados y enlaces |
| Publicación | publications | Autores ordenados con personId opcional, año, título original, venue, DOI, BibTeX y acceso abierto verificado |
| Recurso | resources | Tipo, URL, mantenedores, licencia, versión, documentación, repositorio y descargas |
| Artículo | blog/slug | Metadata JSON y cuerpos MDX bilingües, autores y menciones separados, fechas y estado editorial |
| Oportunidad | opportunities/active | Publicación y límite de solicitud, requisitos, responsabilidades, condiciones y contactos |
| Organización | organizations | Nombre, descripción, URL e imagen |
| Premio | awards | Nombre, descripción, año y personas asociadas |

`related()` resuelve vínculos directos e inversos. Los perfiles consultan publicaciones por `authors[].personId`, proyectos y recursos por `personIds`, artículos por `authorIds` y menciones por `mentionedPersonIds`. La pertenencia de dos entidades a una misma línea no implica que formen parte del mismo proyecto.

Los archivos históricos solo aportan un nombre cuando una atribución existente necesita mostrarlo. El índice público se construye a partir del contenido publicable; nunca contiene los archivos de perfiles archivados. Las ofertas expiradas y los artículos futuros se excluyen al construir, por lo que su actualización requiere recompilar.
