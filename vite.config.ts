import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "~": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/kosis-api": {
        target: "https://kosis.kr",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/kosis-api/, ""),
      },
    },
  },
});