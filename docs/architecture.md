# Arquitectura

El build valida `content/` con AJV, regenera tipos desde JSON Schema y genera rutas estáticas bilingües con Astro. Content Collections reutiliza `validateFile`. El navegador recibe un módulo de JavaScript nativo para búsquedas, filtros, pestañas, preferencias, portapapeles y formulario, sin hidratar frameworks.

Los datos viven fuera de los componentes. Los perfiles consultan relaciones de las demás entidades. El archivo de personas se lee únicamente en build para verificar referencias y recuperar nombres en atribuciones históricas; nunca se sirve como un catálogo público. Las publicaciones conservan el orden y los nombres bibliográficos.

La búsqueda JSON es una alternativa estática ligera a Pagefind; usa pesos configurables, coincidencia por términos, normalización y clasificación por exactitud, títulos, autores y descripción. No se descarga hasta abrir la búsqueda.

## Límites deliberados

La migración es una selección trazable de la copia aportada, no un registro institucional actualizado. Los modelos contemplan campos opcionales que no se rellenan sin evidencia. No hay integraciones bibliográficas automáticas, backend ni endpoint ficticio de contacto. Los despliegues deben servir el error localizado según la ruta; véase deployment.md.
