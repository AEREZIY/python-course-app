import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  base: './',
  optimizeDeps: { exclude: ['pyodide'] },
  build: {
    outDir: 'dist',
    rollupOptions: { input: { main: resolve(process.cwd(), 'index.html') } }
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true }
})
