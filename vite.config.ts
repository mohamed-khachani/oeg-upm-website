import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Django keeps same-origin authentication; Vite provides React HMR in development.
export default defineConfig({
  plugins: [react()],
  base: '/studio/',
  server: {
    host: '127.0.0.1',
    port: Number(process.env.OEG_REACT_PORT || 5173),
    strictPort: true,
    cors: { origin: /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/ },
  },
  build: {
    manifest: true,
    outDir: 'dist',
    rolldownOptions: {
      input: 'frontend/main.tsx',
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'rich-text-core',
              test: /node_modules\/(?:prosemirror-|@tiptap\/pm)/,
            },
            { name: 'rich-text-extensions', test: /node_modules\/@tiptap\// },
            { name: 'syntax-parser', test: /node_modules\/@lezer\// },
            {
              name: 'source-editor',
              test: /node_modules\/@codemirror\//,
            },
          ],
        },
      },
    },
  },
});
