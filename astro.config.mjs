// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Local-first: no `site` is set and nothing is deployed by default (see README → النشر الخاص).
export default defineConfig({
  output: 'static',
  // React islands render to a plain string: the streaming renderer sometimes split multi-byte
  // Arabic characters at chunk boundaries and left NUL bytes in the HTML
  integrations: [react({ experimentalDisableStreaming: true })],
  vite: { plugins: [tailwindcss()] },
  // inlined CSS: no render-blocking stylesheet request before first paint
  build: { format: 'directory', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  // the paper version of the exam was removed: keep saved links working (vercel.json does the same with a 308)
  redirects: { '/exam/about': '/exam/' },
});
