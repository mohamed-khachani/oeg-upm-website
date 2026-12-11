# OEG Studio

Panel privado de contenidos, independiente de la web pública de Astro. Django 5.2 LTS, SQLite con WAL y un editor CodeMirror servido localmente. Diseñado para un equipo de hasta 100 cuentas y una única compilación/publicación simultánea.

## Abrir el panel

Desde la raíz del proyecto, con Python 3.10+ y las dependencias de Node instaladas (`npm ci`):

```sh
python3 scripts/admin/start_admin.py
```

La primera ejecución instala las dependencias de Python en `.admin-venv`, prepara la base de datos y pide crear el administrador inicial. No hay contraseñas predeterminadas. Abre `http://127.0.0.1:8001`. Para otra máquina, usa un entorno de Python 3.10+ compatible con Pillow; Node debe cumplir la versión requerida por este proyecto Astro.

## Web y panel juntos

Desde cualquier directorio puedes invocar los scripts de la raíz del proyecto:

```sh
./run.sh build  # Compila Astro y el editor del panel; comprueba Django.
./start.sh      # Sirve ambos builds. Si faltan, los compila primero.
./dev.sh        # Astro dev + Django con recarga + watcher del editor.
```

También puedes usar `./run.sh start` y `./run.sh dev`. Ejecutar `./run.sh` sin argumentos equivale a `build`. El build no pide cuentas ni arranca servidores. El arranque aplica migraciones y solicita el administrador inicial solo si aún no hay usuarios.

Web: `http://127.0.0.1:4321`. Panel: `http://127.0.0.1:8001`. Se pueden cambiar con `OEG_WEB_PORT` y `OEG_ADMIN_PORT`, por ejemplo `OEG_WEB_PORT=4325 OEG_ADMIN_PORT=8002 ./dev.sh`. Ctrl+C detiene ambos servicios y sus procesos de recarga. Si un servicio falla, el lanzador también cierra los demás. `start` reutiliza el build existente; después de cambiar código utiliza `build` o trabaja con `dev`.

Al archivar una persona, la fecha de salida se rellena con el día actual de Europe/Madrid y se puede modificar antes de confirmar.

## Flujo de trabajo

1. Edita cualquier colección, incluidos registros importados, páginas, configuración y traducciones. Los artículos pueden importarse desde `.md` / `.mdx`. Las personas y convocatorias se pueden archivar y restaurar.
2. **Guardar borrador** conserva los cambios en la base de datos privada. No modifica la web ni crea un commit. Una revisión numérica evita sobrescribir la edición de otra persona.
3. **Vista previa real** compila una copia con los mismos componentes y estilos Astro. Incluye los artículos en borrador y fechas futuras solamente dentro de la vista privada. La vista previa se actualiza al recompilar; no es una simulación instantánea de Markdown. Se conservan las últimas cinco compilaciones.
4. **Cambios pendientes → Enviar a GitHub** valida esquemas y referencias, compila Astro, crea un commit solo con los archivos editoriales y ejecuta un push normal a `codex/content`. No hace force push, no fusiona ramas, no despliega y no crea ningún pipeline. Si falla el push, conserva el commit para reintentar.

Un artículo marcado como publicado puede seguir pendiente de envío. Su fecha debe llegar para aparecer en el sitio público. El despliegue futuro puede consumir la rama editorial o integrarla en la rama que el equipo decida.

La biblioteca permite elegir imágenes existentes y subir archivos de hasta 10 MB / 24 megapíxeles. Las subidas se reorientan, se optimizan a WebP y se eliminan sus metadatos privados. Exigen descripción alternativa en español e inglés. Al enviarlas a GitHub pasan a `public/uploads/editorial/`. Las fotografías existentes se conservan hasta que un editor las sustituya expresamente.

El editor admite Markdown, código y componentes editoriales: imágenes, avisos, diagramas, Google Maps y código de GitHub con commit fijo y atribución. No admite JavaScript arbitrario, exports, imports de servidor ni manejadores de eventos. Los errores de contenido y compilación se muestran en **Actividad y publicaciones**.

## Equipo y roles

La persona administradora crea cuentas y roles desde **Equipo y roles**. Editor, Responsable editorial y Colaborador tienen inicialmente los mismos permisos para crear, editar, eliminar, subir imágenes y publicar. Las restricciones se configuran expresamente y se comprueban en el servidor. Solo los administradores gestionan cuentas/roles; no se puede desactivar al último administrador activo.

Para recuperar una contraseña desde el servidor:

```sh
.admin-venv/bin/python admin_portal/manage.py changepassword USUARIO
```

## Scripts y contenido generado automáticamente

Las operaciones del panel también se pueden lanzar desde Python:

```sh
.admin-venv/bin/python scripts/admin/preview_content.py USUARIO
.admin-venv/bin/python scripts/admin/publish_content.py USUARIO
```

Ambos muestran el identificador de una operación que se puede seguir en el panel. Los scripts de datos existentes permanecen en `scripts/content_management/`.

Antes del primer envío, el catálogo se lee del checkout original. Después, `.admin-data/repository` es el checkout editorial activo. Configura los generadores/importadores para escribir en el `content/` de ese checkout; por ejemplo, usa los scripts `scripts/content_management/new_blog.py` de **ese checkout**. Los posts generados con `status: draft` aparecen en el catálogo sin una importación manual. No ejecutes importadores directamente contra ese checkout mientras haya una publicación en curso; los cambios externos en registros que tengan borradores provocan un aviso de conflicto y requieren revisión. Los archivos que se añadan externamente al checkout se deben revisar y guardar desde el panel antes de enviarlos; cualquier archivo auxiliar o imagen externa debe incorporarse al repositorio de manera controlada o subirse desde la biblioteca.

Los borradores del panel se guardan en la base de datos, no se escriben directamente sobre los archivos del checkout.

## Configuración del servidor

Variables de entorno opcionales:

| Variable | Uso |
| --- | --- |
| `OEG_ADMIN_STATE` | Directorio privado persistente para SQLite, imágenes, logs, previews y checkout. Por defecto `.admin-data`. Mantener fuera de cualquier carpeta pública. |
| `OEG_CONTENT_BRANCH` | Rama de destino; por defecto `codex/content`. Configurar antes del primer envío. No cambiar la rama con un commit pendiente de push. |
| `OEG_CONTENT_REMOTE` | Remoto Git alternativo; por defecto el `origin` de esta web. Credenciales mediante SSH o el gestor de credenciales del servidor, nunca dentro de la URL. |
| `OEG_ADMIN_HOSTS` | Hosts autorizados separados por comas. Por defecto `127.0.0.1,localhost`. |
| `OEG_ADMIN_ORIGINS` | Orígenes HTTPS autorizados para CSRF, separados por comas. |
| `OEG_ADMIN_SECRET_KEY` | Secreto persistente del servicio. En local se genera un archivo privado fuera de Git. |
| `OEG_ADMIN_HTTPS=1` | Cookies seguras y redirección a HTTPS. Solo habilitar con TLS configurado. |
| `OEG_ADMIN_TRUST_PROXY` | IP exacta del proxy inverso de confianza, por ejemplo `127.0.0.1`. El proxy debe sobrescribir `X-Forwarded-Proto`; usar junto con HTTPS detrás de un proxy. |

Para alojarlo: ejecutar `manage.py migrate`, `npm run admin:assets` y `manage.py serve_admin` mediante un supervisor de procesos, detrás de un proxy HTTPS. El servidor necesita Git, Node, las dependencias de esta web y permisos de escritura al remoto editorial. SQLite se debe alojar en disco local persistente y respaldar junto con el resto de `OEG_ADMIN_STATE`; no compartir el mismo archivo entre servidores mediante NFS. El código de la web es de confianza del operador; el contenido enviado por editores pasa por la validación restringida de MDX antes de compilar.

No se añade ninguna configuración de CI/CD. La publicación y las vistas previas se han comprobado contra un remoto Git local desechable; el alojamiento del panel no se configura ni se publica automáticamente.

## Verificación

```sh
.admin-venv/bin/python admin_portal/manage.py test admin_portal.portal
npm test
npm run build
```
