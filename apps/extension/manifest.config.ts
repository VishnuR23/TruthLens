import { defineManifest } from '@crxjs/vite-plugin';

import pkg from './package.json' with { type: 'json' };

/**
 * Every permission here has to be justified in the store listing, so every permission here
 * has a comment. There is no host_permissions block: the extension reads a page only after
 * the user asks it to, through activeTab, and the capture script is injected at that moment
 * rather than declared against <all_urls>.
 */
export default defineManifest({
  manifest_version: 3,
  name: 'veritas-lens',
  version: pkg.version,
  description:
    'Surfaces provenance, counter-evidence, and rhetorical framing for the text and images on the page you are reading.',

  // sidePanel.open() requires a user gesture and landed in Chrome 116.
  minimum_chrome_version: '116',

  permissions: [
    // Grants access to the current tab for the duration of a user gesture, and only then.
    'activeTab',
    // Injects the capture script into that tab. Paired with activeTab, never with host access.
    'scripting',
    // The "Analyze selection" entry in the right-click menu.
    'contextMenus',
    // The panel this extension renders into.
    'sidePanel',
    // Settings. Provider keys go to storage.session, which needs no separate permission.
    'storage',
  ],

  action: {
    default_title: 'veritas-lens — analyze selection',
  },

  side_panel: {
    default_path: 'src/sidepanel/index.html',
  },

  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },

  commands: {
    'analyze-selection': {
      suggested_key: { default: 'Ctrl+Shift+K', mac: 'Command+Shift+K' },
      description: 'Analyze the current selection',
    },
  },

  // MV3 already forbids remote code; stating it makes the guarantee reviewable rather than
  // implicit. wasm-unsafe-eval is deliberately absent until Phase 2 needs onnxruntime-web.
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'",
  },
});
