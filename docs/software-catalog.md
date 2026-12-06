# Catálogo oficial de software de OEG

La sección Resources integra la totalidad de los **327 registros** del catálogo público [oeg-upm/software_catalog](https://github.com/oeg-upm/software_catalog). El resultado tiene **331 recursos**: se incorporaron 322 registros nuevos y se fusionaron cinco coincidencias con los nueve recursos existentes, conservando sus identificadores y relaciones.

## Procedencia y versión

- Fuente: `cards_data.json` de la rama `main`.
- Commit consultado: `bb8245bfc352a31772a2acc17ac823cdfa20ac0f`.
- Fecha de importación: 5 de diciembre de 2026.
- Catálogo público navegable: [OEG Software Catalogue](https://oeg-upm.github.io/software_catalog/).
- Distribución de la fuente: 267 registros clasificados como software, 50 como ontologías y 10 como web.
- Resultado local, contando los cuatro recursos conservados fuera del catálogo: 269 software, 50 ontologías, 10 sitios web y 2 conjuntos de datos.

La clasificación procede del catálogo. Incluye herramientas, bibliotecas, vocabularios, servicios, ejemplos de investigación, demos, documentación y repositorios web. No se excluyen registros solo por tener pocas estrellas, ninguna release o poca actividad reciente. Esas propiedades no indican si un resultado científico debe publicarse.

## Campos importados

Cada registro conserva `repositoryUrl`, la URL de procedencia, `catalogRepository`, `catalogCommit`, `catalogUpdatedAt` y `catalogName`. También se integran, cuando la fuente los facilita:

- propietario del repositorio (`repositoryOwner`);
- lenguajes de programación (`programmingLanguages`);
- estrellas y número de releases (`repositoryStars`, `repositoryReleases`);
- fecha de actualización (`repositoryUpdatedAt`);
- estado de RepoStatus explícito (`repositoryStatus`);
- licencia declarada (`license`), versión identificable (`version`);
- enlaces a documentación/README (`documentationUrl`) y descargas (`downloadUrl`).

Las cifras y fechas describen el snapshot importado; no son consultas en tiempo real a GitHub. Las etiquetas RepoStatus se conservan solo cuando existen explícitamente: un booleano `repoStatus: false` en la fuente significa que no se detectó una insignia, no que el repositorio esté archivado. No se deduce un estado de mantenimiento a partir de la antigüedad de un commit. Una etiqueta `unsupported` se presenta como recurso archivado, conservando su acceso público y su valor histórico.

Los textos descriptivos se redactaron en inglés y español a partir de los propósitos documentados y los nombres del catálogo. No se publican mensajes como «No description available yet». No se inventan funciones en los pocos registros con información limitada: se describe su ámbito y se mantiene el acceso al repositorio.

## Deduplicación y relaciones

La importación compara la URL canónica del repositorio, el nombre normalizado y aliases explícitos. Se preservan los IDs existentes `morph-rdb`, `oops`, `themis`, `astrea` y `helio`, evitando romper relaciones o enlaces ya publicados. Widoco, OnToology, GeoLinkedData y DBpedia en español conservan sus registros propios porque no figuran como la misma identidad en este catálogo.

Las relaciones con personas y proyectos existentes se mantienen. No se generan autores, mantenedores o proyectos ficticios a partir de un nombre de usuario de GitHub. Las relaciones nuevas con líneas de investigación solo se asignan cuando el propósito técnico es explícito.

## Imágenes y seguridad

Se descargaron **12 imágenes reales** enlazadas por el catálogo: SOCA, PODIO, Morph-OME, Jarsomatic, 3xtudio, P2MC, Mapeathor, Termlex, WoT Hive, MASEO y los dos repositorios TeresIA. Están en `public/media/software-catalog/`. Las imágenes proceden de los repositorios correspondientes; sus derechos y licencias continúan perteneciendo a sus autores. Los nombres de licencia importados describen cada proyecto y no conceden una licencia adicional sobre marcas o logotipos.

El icono genérico de GitHub no se trata como logotipo propio de una herramienta. Cuando no existe una imagen de proyecto, se utiliza la presentación genérica de la web. El HTML original del catálogo, sus informes de calidad y sus scripts no se copian al sitio ni se inyectan en los componentes: el importador extrae texto y URLs seguras. Los SVG descargados se rechazan si contienen scripts, eventos o elementos activos.

## Reimportar

Descarga y descomprime el ZIP oficial en una carpeta temporal; después ejecuta:

```sh
node scripts/import-software-catalog.mjs /ruta/software_catalog-main
npm run validate
npm run build
npm test
```

La operación es idempotente por identidad del repositorio. Revisa el diff antes de aceptar una actualización. Para otra revisión de la fuente, proporciona el SHA de 40 caracteres mediante `OEG_CATALOG_COMMIT` y actualiza la fecha de snapshot del importador. El script mantiene IDs y relaciones, actualiza metadatos de los registros del catálogo y descarga imágenes únicamente desde hosts GitHub conocidos. Los archivos originales de 45 MB no forman parte del repositorio ni del resultado estático.

Para una actualización validada con Python, usa `python3 scripts/data.py catalog-sync SOURCE_DIRECTORY --commit SHA --date YYYY-MM-DD --dry-run --diff`. La operación se realiza primero en una copia temporal y admite backups y recuperación; consulta [python-data-tools.md](python-data-tools.md). El importador acepta `OEG_CATALOG_DATE` para conservar la fecha explícita del nuevo snapshot.
