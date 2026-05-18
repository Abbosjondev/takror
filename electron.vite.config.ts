import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  main: {
    entry: 'src/main/index.ts',
    plugins: [externalizeDepsPlugin()],
    build: {
      outDir: 'dist/main',
      rollupOptions: {
        external: ['better-sqlite3'],
      },
    },
    ssr: {
      external: ['better-sqlite3'],
    },
  },
  preload: {
    input: {
      index: path.join(__dirname, 'src/preload/index.ts'),
    },
    plugins: [externalizeDepsPlugin()],
    build: {
      outDir: 'dist/preload',
      rollupOptions: {
        output: {
          format: 'cjs',
          entryFileNames: 'index.js',
          chunkFileNames: 'chunks/[name]-[hash].js',
        },
      },
    },
  },
  renderer: {
    root: 'src/renderer',
    resolve: {
      alias: {
        '@renderer': path.join(__dirname, 'src/renderer'),
        '@shared': path.join(__dirname, 'src/shared'),
      },
    },
    plugins: [react()],
    build: {
      outDir: 'dist/renderer',
      emptyOutDir: true,
    },
  },
})
