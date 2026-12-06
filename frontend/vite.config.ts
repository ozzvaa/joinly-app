import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// V dockerju backend ni na localhost, zato je cilj proxyja nastavljiv.
const apiProxyTarget = process.env.API_PROXY_TARGET ?? "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov", "html"],
    },
  },
  server: {
    proxy: {
      "/api": apiProxyTarget,
    },
    watch: {
      // Spremembe datotek iz Windows gostitelja v dockerju ne sprožijo dogodkov.
      usePolling: process.env.VITE_USE_POLLING === "true",
    },
  },
});
