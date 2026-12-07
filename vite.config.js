import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Rutas relativas: la app compilada funciona en cualquier subcarpeta o hosting estático.
  base: './',
})
