import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function crazyGamesHtmlPlugin(): Plugin {
  return {
    name: 'crazygames-html-transform',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace(/\s*<link[^>]+fonts\.googleapis\.com[^>]*\/?>/gi, '')
          .replace(/\s*<link[^>]+fonts\.gstatic\.com[^>]*\/?>/gi, '')
          .replace(
            /(<link\b[^>]*href=["']https:\/\/fonts\.googleapis\.com[\s\S]*?>)/gi,
            '',
          )
          .replace('/src/main.tsx', '/src/main-crazygames.tsx');
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), crazyGamesHtmlPlugin()],
  define: {
    'import.meta.env.VITE_CRAZYGAMES': JSON.stringify('true'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      '@tauri-apps/api/window': path.resolve(
        __dirname,
        'src/game/platform/tauriWindowStub.ts',
      ),
      '@tauri-apps/api': path.resolve(
        __dirname,
        'src/game/platform/tauriWindowStub.ts',
      ),
    },
  },
  build: {
    outDir: 'dist-crazygames',
    emptyOutDir: true,
  },
});
