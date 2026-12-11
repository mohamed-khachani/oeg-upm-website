# Automatización

Un importador futuro puede crear o actualizar JSON bajo `content/` siguiendo los schemas. Conserva IDs estables, autorías originales y referencias. Ejecuta `npm run build && npm test` antes de abrir una pull request. No publiques los registros directamente sin revisión.

La publicación diferida de noticias y la expiración de ofertas se evalúan durante el build. Configura una reconstrucción diaria en tu proveedor si usas fechas. No se ha creado ninguna tarea programada ni integración con ORCID, Crossref, OpenAlex o DBLP.
