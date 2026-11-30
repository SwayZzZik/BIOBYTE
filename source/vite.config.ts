import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss()],
  optimizeDeps: { include: [
    '@monaco-editor/react',
    'monaco-editor/esm/vs/editor/editor.api.js',
    'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js',
    'monaco-editor/esm/vs/editor/browser/coreCommands.js',
  ] },
  build: mode === 'portable' ? {
    outDir: 'dist-local',
    chunkSizeWarningLimit: 6000,
    lib: {
      entry: 'src/main.tsx',
      name: 'BIOBYTE',
      formats: ['iife'],
      fileName: () => 'biobyte.js',
      cssFileName: 'biobyte',
    },
  } : { chunkSizeWarningLimit: 3000 },
  define: mode === 'portable' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : undefined,
}))
