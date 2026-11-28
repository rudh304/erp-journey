// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Local-first: no `site` is set and nothing is deployed by default (see README → النشر الخاص).
export default defineConfig({
  output: 'static',
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  // inlined CSS: no render-blocking stylesheet request before first paint
  build: { format: 'directory', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
