# OEG Studio · Portal editorial

Proyecto independiente del sitio público: **React + TypeScript + Vite** para la interfaz, **TipTap** para la escritura visual, CodeMirror para MDX avanzado y **Django** para sesiones, permisos, validación y publicación. Hasta 100 cuentas; los roles iniciales permiten todas las operaciones de contenido. El administrador gestiona cuentas y permisos.

## Estructura

```text
workspace/
  main_website/          # Astro, contenido, scripts/ y el Git original
  admin_portal/         # Este proyecto, con su propio Git
  run.sh / start.sh / dev.sh   # Accesos locales a los scripts versionados de la web
```

La integración usa `OEG_WEBSITE_ROOT`, que por defecto apunta a `../main_website`. No hay un remoto Git configurado para este portal; se puede añadir el que decida el equipo. La publicación editorial utiliza únicamente el remoto de `main_website`.

## Arranque conjunto

Desde el workspace:

```sh
./run.sh build   # Construye los dos proyectos independientes.
./dev.sh         # React HMR + Django + Astro con cambios locales automáticos.
./start.sh       # Sirve los builds existentes; los construye si faltan.
```

También se pueden ejecutar `main_website/run.sh`, `main_website/dev.sh` y `main_website/start.sh` directamente. Las implementaciones de los lanzadores se versionan en `main_website/scripts/admin/`. El arranque aplica migraciones y solicita el administrador inicial solamente si no existe ninguna cuenta. Ctrl+C cierra los procesos de ambos proyectos.

Web local: `http://127.0.0.1:4321`. Portal: `http://127.0.0.1:8001`. Vite de React: puerto interno 5173. Se pueden cambiar con `OEG_WEB_PORT`, `OEG_ADMIN_PORT` y `OEG_REACT_PORT`.

## Guardado y vista local

En `dev`, los cambios válidos se guardan automáticamente después de una pausa breve. Astro recibe una copia local de los datos y recarga las páginas abiertas: **no hace falta push, commit ni compilar una vista estática para ver cada cambio**. La copia está en `.data/live/site`; no modifica los archivos publicados ni ninguno de los Git.

Las fechas y estados reales se conservan. Los posts en borrador o programados se pueden ver únicamente en el servidor local de desarrollo; los builds de producción mantienen las reglas habituales. Si un formulario está incompleto o el MDX no es válido, el portal conserva la edición en pantalla e indica qué hay que completar. La vista local mantiene la última versión válida.

En `start` se sirve el build estático: para ver edición en directo usa `dev`. También se puede generar una vista privada compilada con Astro desde el portal.

## Edición

Las fichas agrupan información principal, imágenes, personas y conexiones, publicación y referencias. Los identificadores técnicos están en herramientas avanzadas/ayudas, no en la búsqueda de colaboradores. La búsqueda muestra nombres y fotografías; un colaborador externo se añade con `{ "name": "Nombre" }`, sin perfil ni enlace inventado.

Los artículos se abren en un modal amplio con editor visual y vista real de Astro al lado. Hay bloques de imágenes, avisos, diagramas, Google Maps y código de GitHub con commit fijo y atribución. Las imágenes tienen encuadre, descripciones, pie, crédito y licencia junto a ellas. Los bloques MDX no editados conservan su fuente; el modo de código permite trabajar con contenido avanzado. Se pueden importar archivos `.md` / `.mdx`.

Las subidas se validan, se convierten a WebP y se eliminan sus metadatos privados. Exigen descripción en español e inglés, con límite de 10 MB y 24 megapíxeles. Al sustituir una imagen se utilizan sus créditos conocidos; no se atribuye una imagen nueva al autor de la anterior.

## Publicación

**Enviar a GitHub** es una acción explícita distinta del guardado local. Valida esquemas, relaciones y MDX, compila Astro y crea un commit limitado a archivos editoriales en `codex/content` (configurable). Usa un checkout separado y un push normal: no fuerza, no fusiona, no despliega y no crea CI/CD. Un push fallido conserva su commit para reintentar.

Los scripts de contenido existentes permanecen en `main_website/scripts/content_management/`. Los generadores deben escribir en el checkout editorial activo: antes del primer envío es `main_website`; después es `.data/repository`. Los posts generados con `status: draft` aparecen en el catálogo. Los importadores no deben escribir en el checkout mientras se está publicando.

## Desarrollo independiente

```sh
npm ci
npm run build
npm run check
npm test
.venv/bin/python manage.py migrate
.venv/bin/python manage.py test admin_portal.portal
```

Para iniciar solo el backend: `.venv/bin/python manage.py serve_admin --port 8001`. Para crear o recuperar cuentas: `manage.py createsuperuser` / `manage.py changepassword USUARIO`. No hay contraseñas predeterminadas. El lanzador conjunto prepara `.venv` e instala dependencias faltantes.

## Configuración y datos privados

- `OEG_WEBSITE_ROOT`: ubicación del proyecto Astro.
- `OEG_ADMIN_STATE`: estado persistente; por defecto `.data` dentro de este portal.
- `OEG_CONTENT_BRANCH`: rama editorial, por defecto `codex/content`.
- `OEG_CONTENT_REMOTE`: remoto alternativo; por defecto el `origin` de la web. Usar SSH o el gestor de credenciales del servidor, nunca credenciales en la URL.
- `OEG_ADMIN_HOSTS`, `OEG_ADMIN_ORIGINS`, `OEG_ADMIN_SECRET_KEY`: hosts, orígenes CSRF y secreto del servicio.
- `OEG_ADMIN_HTTPS=1`: cookies seguras y redirección HTTPS, una vez configurado TLS.
- `OEG_ADMIN_TRUST_PROXY`: IP exacta del proxy de confianza que sobrescribe `X-Forwarded-Proto`.

Los lanzadores configuran `OEG_FRONTEND_DEV_URL`, `OEG_LOCAL_PREVIEW` y `OEG_LOCAL_PREVIEW_URL` para desarrollo. No habilitar el espejo de borradores en un servidor público. En alojamiento, servir el build de React y Django detrás de HTTPS y un supervisor; la configuración de hosting y de CI/CD queda fuera de este cambio.

Respaldar `.data` completo: SQLite, imágenes, logs, vistas previas y checkout editorial. SQLite debe estar en disco local persistente. Ninguno de esos archivos, las credenciales ni `.venv` se versionan.
