import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  // Rögzített port: ha foglalt, a Vite hibát ad, és nem vált csendben másik portra
  server: {
    port: 5173,
    strictPort: true,
  },
})