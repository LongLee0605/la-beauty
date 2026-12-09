import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

const backendUrl = process.env.BACKEND_URL ?? 'http://127.0.0.1:4000'
const proxy = Object.fromEntries(['/api', '/media', '/admin'].map(path => [path, { target: backendUrl }]))
const allowedHosts = process.env.PREVIEW_HOST ? [process.env.PREVIEW_HOST] : []
const fs = { allow: [fileURLToPath(new URL('./', import.meta.url)), fileURLToPath(new URL('../shared/', import.meta.url))] }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: '0.0.0.0', port: 3000, strictPort: true, allowedHosts, proxy, fs },
  preview: { host: '0.0.0.0', port: 3000, strictPort: true, allowedHosts, proxy },
})
