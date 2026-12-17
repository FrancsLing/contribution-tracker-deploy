import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import jsonServer from "json-server";
import { config, getJsonServerUrl, setJsonServerUrl } from "../config/env.js";
import { createEmptyDbData } from "../utils/seedData.js";

let activeServer = null;
let startPromise = null;

async function ensureDbFileExists(dbFilePath) {
  try {
    await access(dbFilePath);
  } catch {
    await mkdir(path.dirname(dbFilePath), { recursive: true });
    await writeFile(dbFilePath, `${JSON.stringify(createEmptyDbData(), null, 2)}\n`, "utf8");
  }
}

async function probeJsonServer(baseUrl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch(`${baseUrl}/collectionDrive`, {
      method: "GET",
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function ensureJsonServerRunning() {
  if (activeServer) {
    return { url: getJsonServerUrl(), started: true, server: activeServer };
  }
  if (startPromise) {
    return startPromise;
  }

  startPromise = (async () => {
    const configuredUrl = getJsonServerUrl();
    if (await probeJsonServer(configuredUrl)) {
      return { url: configuredUrl, started: false, server: null };
    }

    if (String(config.AUTO_START_JSON_SERVER).toLowerCase() === "false") {
      throw new Error(
        `JSON Server is unreachable at ${configuredUrl} and AUTO_START_JSON_SERVER is false.`
      );
    }

    const dbFilePath = config.DB_FILE_PATH;
    await ensureDbFileExists(dbFilePath);

    const server = jsonServer.create();
    const router = jsonServer.router(dbFilePath);
    const middlewares = jsonServer.defaults({ logger: false });

    server.use(middlewares);
    server.use(jsonServer.bodyParser);
    server.use(router);

    const listenPort = config.JSON_SERVER_PORT;

    const httpServer = await new Promise((resolve, reject) => {
      const listener = server.listen(listenPort, "127.0.0.1", () => resolve(listener));
      listener.on("error", reject);
    });

    activeServer = httpServer;
    const address = httpServer.address();
    const resolvedPort = typeof address === "object" && address ? address.port : listenPort;
    const resolvedUrl = `http://127.0.0.1:${resolvedPort}`;
    setJsonServerUrl(resolvedUrl);

    return { url: resolvedUrl, started: true, server: httpServer };
  })();

  try {
    return await startPromise;
  } catch (error) {
    startPromise = null;
    throw error;
  }
}

export async function stopJsonServer() {
  const serverToClose = activeServer;
  activeServer = null;
  startPromise = null;
  setJsonServerUrl(null);

  if (!serverToClose) return;

  await new Promise((resolve, reject) => {
    serverToClose.close(error => (error ? reject(error) : resolve()));
  });
}
