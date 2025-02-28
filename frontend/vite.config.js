//frontend/vite.config.js
// migrating from react-scripts to Vite for better React performance

import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(), "");

  return {
    plugins: [react()],
    define: {
      "import.meta.env": JSON.stringify(env),
    },
    build: {
      outDir: "dist",
    },
    server: {
      port: 5000,
      proxy: {
        "/api": "http://localhost:5000",
      },
    },
  };
});