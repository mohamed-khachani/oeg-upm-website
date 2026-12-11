import { defineConfig } from 'astro/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
/** Invalidate filesystem-loaded JSON modules so saved local drafts trigger real page HMR. */
function localContentReload() {
  return {
    name: 'oeg-live-content',
    configureServer(server) {
      const content = fileURLToPath(new URL('./content/', import.meta.url));
      server.watcher.add(content);
      let timer;
      const refresh = (event, file) => {
        if (
          !path.resolve(file).startsWith(content) ||
          file.endsWith('.local-tmp')
        )
          return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          server.moduleGraph.invalidateAll();
          for (const environment of Object.values(server.environments || {}))
            environment.moduleGraph.invalidateAll();
          server.ws.send({ type: 'full-reload' });
        }, 100);
      };
      server.watcher.on('all', refresh);
      server.httpServer?.once('close', () => {
        clearTimeout(timer);
        server.watcher.off('all', refresh);
      });
    },
  };
}
export default defineConfig({
  site: 'https://oeg.fi.upm.es',
  output: 'static',
  trailingSlash: 'always',
  integrations: [mdx(), sitemap()],
  vite: { plugins: [tailwindcss(), localContentReload()] },
});
