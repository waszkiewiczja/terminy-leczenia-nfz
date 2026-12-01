import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/nfz-api": {
        target: "https://apinfz.nfz.gov.pl/app-itl-api-pcus",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/nfz-api/, ""),
      },
    },
  },
});
