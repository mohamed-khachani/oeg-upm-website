# Despliegue estático

Salida: `dist/`. El proyecto no se ha publicado. Usa `npm ci && npm run build`, luego copia la salida al alojamiento institucional. Cambia `site` en Astro y la URL de configuración si pruebas bajo otro dominio. El alojamiento debe resolver rutas con barra final y devolver un HTTP 404 para rutas ausentes.

`public/_redirects` contiene solo equivalencias de contenido migrado y un fallback localizado para proveedores compatibles. En Apache/Nginx, configura equivalencias 301 y reglas de error localizadas. El `404.html` raíz es bilingüe; `/en/404/` y `/es/404/` son alternativas localizadas. No actives una redirección indiscriminada de todas las rutas antiguas a la portada: conservar la copia antigua evita perder acceso a contenidos que aún no se han migrado.

Antes de sustituir el dominio: confirmar membresía y roles, completar la migración y validar bibliografía, completar la política institucional, configurar el contacto, revisar acceso con teclado, lectores de pantalla y dispositivos reales. No se han certificado métricas Lighthouse.
