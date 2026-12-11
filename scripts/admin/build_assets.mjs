/** Build the private editor locally; the dashboard needs no external CDN. */
import { build, context } from 'esbuild';
const options = {
  entryPoints: ['admin_portal/editor.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  outfile: 'admin_portal/static/editor.bundle.js',
};
if (process.argv.includes('--watch')) {
  const watcher = await context(options);
  await watcher.watch();
  console.log('OEG Studio: observando cambios en el editor.');
  /** Release watcher resources when the shared launcher shuts down. */
  const stop = async () => {
    await watcher.dispose();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} else {
  await build(options);
}
