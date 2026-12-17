import { pathToFileURL } from "node:url";
import path from "node:path";
import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { ensureJsonServerRunning, stopJsonServer } from "./repositories/jsonServerHost.js";

export async function startServer() {
  const jsonServerInfo = await ensureJsonServerRunning();
  const app = createApp();
  const port = config.PORT;
  const host = config.HOST;

  const httpServer = await new Promise((resolve, reject) => {
    const listener = app.listen(port, host, () => resolve(listener));
    listener.on("error", reject);
  });

  const address = httpServer.address();
  const actualPort = typeof address === "object" && address ? address.port : port;
  const apiBaseUrl = `http://127.0.0.1:${actualPort}/api`;

  return {
    app,
    server: httpServer,
    port: actualPort,
    apiBaseUrl,
    jsonServerUrl: jsonServerInfo.url,
    async close() {
      await new Promise((resolve, reject) => {
        httpServer.close(error => (error ? reject(error) : resolve()));
      });
      await stopJsonServer();
    },
  };
}

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  startServer()
    .then(handle => {
      console.log(`PSITS backend listening at ${handle.apiBaseUrl}`);
      if (config.HOST === "0.0.0.0" || config.HOST === "::") {
        console.log(`Accepting connections on all network interfaces (port ${handle.port}).`);
      }
      console.log(`Connected to JSON Server at ${handle.jsonServerUrl}`);

      const shutdown = async () => {
        await handle.close();
        process.exit(0);
      };
      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);
    })
    .catch(error => {
      console.error("Failed to start PSITS backend:", error);
      process.exit(1);
    });
}
