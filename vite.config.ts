import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const base = '/shape-app/'

// O CI roda em UTC, onde confundir data local com UTC passaria despercebido.
if (process.env.VITEST) process.env.TZ = 'America/Sao_Paulo'

// O horário do build é a versão que aparece em Ajustes. Os testes no navegador fixam o deles, para ter duas versões.
const publicadoEm = process.env.VITEST ? '2026-01-07T22:05:00.000Z' : (process.env.PUBLICADO_EM ?? new Date().toISOString())

export default defineConfig({
  base,
  define: { __PUBLICADO_EM__: JSON.stringify(publicadoEm) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt": a versão nova espera o toque em "Atualizar".
      registerType: 'prompt',
      includeAssets: ['icons/apple-touch-icon.png'],
      // As fotos dos exercícios entram no pré-cache: na academia o sinal costuma ser ruim.
      workbox: { globPatterns: ['**/*.{js,css,html,webp}'] },
      manifest: {
        id: base,
        name: 'Shape',
        short_name: 'Shape',
        description: 'Treino, dieta e progresso no seu iPhone.',
        lang: 'pt-BR',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#000000',
        background_color: '#000000',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // Com a máquina ocupada pelas simulações, uma tela pode passar de 5 s sem estar errada.
  test: { environment: 'jsdom', setupFiles: ['src/setup.ts'], testTimeout: 60_000,
    // As semanas de teste ocupam um núcleo cada: sem folga, os testes de tela esperam demais.
    maxWorkers: process.env.CI ? undefined : '50%' },
})
