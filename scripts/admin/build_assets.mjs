/** Build the private editor locally; the dashboard needs no external CDN. */
import { build } from 'esbuild';
await build({
  entryPoints: ['admin_portal/editor.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  outfile: 'admin_portal/static/editor.bundle.js',
});
