import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The kit lives in src/kit/ once scripts/new-build.mjs has copied it in. Inside the skill folder
// itself (before any copy) the template builds straight from the skill's assets/lib/.
const here = path.dirname(fileURLToPath(import.meta.url));
const local = path.join(here, 'src', 'kit');
const kit = fs.existsSync(local) ? local : path.resolve(here, '../../lib');

// One self-contained index.html (relative base) that runs from any static host or a file share.
export default defineConfig({
  base: './',
  resolve: { alias: { kit } },
  plugins: [viteSingleFile()],
  build: { target: 'es2020', assetsInlineLimit: 100000000, cssCodeSplit: false },
  server: { port: 5173, strictPort: false },
});
