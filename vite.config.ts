import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) =>
  mode === 'single'
    ? // build autonome : un seul fichier HTML (JS, CSS, polices, affiche inlinés)
      {
        plugins: [react(), viteSingleFile()],
        build: { outDir: 'dist-single', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000 },
      }
    : {
        // chemin de base : '/' en local, '/<repo>/' sur GitHub Pages (voir .github/workflows/deploy.yml)
        base: process.env.BASE_PATH ?? '/',
        plugins: [react()],
        build: {
          chunkSizeWarningLimit: 1600,
          rollupOptions: {
            output: {
              manualChunks: {
                three: ['three'],
                r3f: ['@react-three/fiber', '@react-three/drei'],
                gsap: ['gsap'],
              },
            },
          },
        },
      },
)
