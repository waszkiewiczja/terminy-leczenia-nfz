import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createNfzProxyMiddleware } from "./scripts/dev-nfz-proxy.js";
import { collectData } from "./scripts/convert.js";

// Build the city-to-provider catalog from the same checked-in NFZ workbooks
// used to generate meta.json. Keep it separate so it can be cached independently.
function providersByCityPlugin(): Plugin {
  let catalog: Promise<string> | undefined;
  let isClientBuild = false;
  const loadCatalog = () => {
    catalog ??= collectData()
      .then(({ providersByCity }) => JSON.stringify(providersByCity))
      .catch((error: unknown) => {
        catalog = undefined;
        throw error;
      });
    return catalog;
  };

  return {
    name: "nfz-providers-by-city",
    configResolved(config: import("vite").ResolvedConfig) {
      isClientBuild = config.command === "build" && !config.build.ssr;
    },
    configureServer(server: import("vite").ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        if (
          req.url?.split("?")[0] !==
          `${server.config.base}dane/providers-by-city.json`
        ) {
          next();
          return;
        }
        loadCatalog()
          .then((data) => {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(data);
          })
          .catch((error: unknown) => {
            server.config.logger.error(
              `Failed to load provider catalog: ${String(error)}`,
            );
            res.statusCode = 500;
            res.end();
          });
      });
    },
    async buildStart() {
      if (isClientBuild) {
        this.emitFile({
          type: "asset",
          fileName: "dane/providers-by-city.json",
          source: await loadCatalog(),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    providersByCityPlugin(),
    {
      name: "local-nfz-proxy",
      configureServer(server) {
        server.middlewares.use(
          createNfzProxyMiddleware({ logger: server.config.logger }),
        );
      },
    },
  ],
});
