import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    __APPLICATION_VERSION__: JSON.stringify(process.env.npm_package_version ?? "1.0.0"),
  },
  plugins: [react()],
  build: { target: "es2022", chunkSizeWarningLimit: 1500 },
  server: { host: "127.0.0.1", port: 5180, strictPort: true },
  test: { environment: "jsdom", include: ["source/**/*.test.ts"] },
});
