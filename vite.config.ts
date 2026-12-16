import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le jeu est publié sur https://agileroy.github.io/wip-limit-game/
export default defineConfig({
  base: '/wip-limit-game/',
  plugins: [react()],
  // Firebase et React dans des fichiers à part : ils restent en cache d'une version de l'application à l'autre.
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/firebase/') || id.includes('/node_modules/@firebase/')) return 'firebase';
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
});
