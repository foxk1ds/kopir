import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// base: './' — чтобы приложение работало с любого пути (file:// и поддомены),
// это обязательное условие для офлайн-PWA на телефоне.
export default defineConfig({
  base: "./",
  build: {
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        // Разделяем тяжёлые вендоры на отдельные чанки: они меняются редко
        // и Service Worker кэширует их независимо от кода приложения.
        manualChunks: {
          tfjs: ["@tensorflow/tfjs"],
          mediapipe: ["@mediapipe/tasks-vision"],
          react: ["react", "react-dom"],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // Файлы, которые попадают в precache (лёгкие ассеты). Модель и WASM
      // кэшируются отдельно через runtimeCaching ниже, чтобы не раздувать precache.
      includeAssets: ["icons/*.png", "icons/*.svg"],
      manifest: {
        name: "QolBelgisi — сурдопереводчик КЖЯ",
        short_name: "QolBelgisi",
        description:
          "Перевод казахского жестового языка (КЖЯ) в текст на казахском и русском. Работает офлайн, on-device.",
        theme_color: "#09090b",
        background_color: "#09090b",
        display: "standalone",
        orientation: "portrait",
        start_url: "./",
        scope: "./",
        icons: [
          {
            src: "./icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "./icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "./icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // TFJS/MediaPipe-чанки крупнее дефолтного лимита 2 MiB — поднимаем лимит
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // precache только код и статику; тяжёлые бинарники — в runtimeCaching
        globPatterns: ["**/*.{js,css,html,svg,png,ico}"],
        navigateFallback: "./index.html",
        runtimeCaching: [
          {
            // Стратегия CacheFirst для модели TFJS и WASM MediaPipe:
            // после первого скачивания работают полностью офлайн.
            urlPattern: /\/models\/|\/wasm\//,
            handler: "CacheFirst",
            options: {
              cacheName: "qolbelgisi-models-wasm",
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 суток
              },
            },
          },
        ],
      },
    }),
  ],
});
