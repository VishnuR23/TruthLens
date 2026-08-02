import { fileURLToPath } from 'node:url';

import * as esbuild from 'esbuild';

import { crx } from '@crxjs/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

import manifest from './manifest.config.js';

/** Where the capture script lands in dist, and what the service worker injects by name. */
const CAPTURE_OUTPUT = 'capture.js';

/**
 * Builds the capture script as a standalone IIFE at a stable path, in both dev and build.
 *
 * It is deliberately not declared in manifest.content_scripts: a declared content script is
 * injected into every matching page whether or not the user asked for anything, and matching
 * broadly is what turns the store listing into "read and change all your data on all
 * websites". Instead the service worker injects this file under activeTab, on a gesture.
 *
 * crxjs's contentScripts.standaloneFiles option does not cover this — it only changes how
 * scripts already declared in content_scripts are built — and crxjs's dev server writes no
 * chunk for a file rollup never sees, so chrome.scripting.executeScript would 404 during
 * development. esbuild directly gives one code path that produces the same artefact either
 * way, in the classic-script format executeScript requires.
 */
function buildCaptureScript(): Plugin {
  const entry = fileURLToPath(new URL('src/content/capture.ts', import.meta.url));
  let outdir = 'dist';
  let watcher: esbuild.BuildContext | null = null;

  const options = (): esbuild.BuildOptions => ({
    entryPoints: [entry],
    outfile: `${outdir}/${CAPTURE_OUTPUT}`,
    bundle: true,
    format: 'iife',
    target: 'chrome116',
    sourcemap: true,
    logLevel: 'warning',
  });

  return {
    name: 'veritas-lens:capture-script',
    configResolved(config) {
      outdir = config.build.outDir;
    },
    // writeBundle rather than buildStart: Vite empties outDir on the way into the write
    // phase, which would delete anything written earlier.
    async writeBundle() {
      await esbuild.build({ ...options(), minify: true });
    },
    async configureServer() {
      watcher = await esbuild.context(options());
      await watcher.watch();
    },
    async closeBundle() {
      await watcher?.dispose();
      watcher = null;
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), crx({ manifest }), buildCaptureScript()],
  build: {
    // Source maps make a store review reproducible against this repository.
    sourcemap: true,
    rollupOptions: {
      input: { sidepanel: 'src/sidepanel/index.html' },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
