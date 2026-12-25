import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // The full player needs eval() for expressions, which our animations don't use.
      "lottie-web": "lottie-web/build/player/lottie_light",
    },
  },
  server: {
    port: 3000,
  },
  test: {
    environment: "jsdom",
    env: { VITE_API_BASE_URL: "http://api.test/api" },
    restoreMocks: true,
  },
});
