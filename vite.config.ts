import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Everything is served from this site: no network calls, no trackers, no remote fonts.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

// Dev mode needs inline scripts and a websocket for hot reload, so the policy is added at build time only.
const csp = (): Plugin => ({
  name: 'honest-hours-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`,
    ),
});

// `base` is './' so the build works from any GitHub Pages sub-path.
export default defineConfig({
  base: './',
  plugins: [react(), csp()],
  build: { target: 'es2022', assetsInlineLimit: 0 }, // no data: URIs, so the CSP can stay strict
  test: { include: ['tests/**/*.test.ts'] },
});
