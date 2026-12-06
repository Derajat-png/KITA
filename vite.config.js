import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createGalleryMiddleware } from './server/mediaServer.js'

function localGalleryServerPlugin() {
  return {
    name: 'local-gallery-server',
    configureServer(server) {
      server.middlewares.use(createGalleryMiddleware(server.config.root))
    },
    configurePreviewServer(server) {
      server.middlewares.use(createGalleryMiddleware(server.config.root))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localGalleryServerPlugin()],
})
