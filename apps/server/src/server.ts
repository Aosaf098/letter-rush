import http from "node:http";
import type { ClientToServerEvents, ServerToClientEvents } from "@letter-rush/protocol";
import { Server } from "socket.io";
import { handleAccountRequest } from "./account-route";
import type { ServerConfig } from "./config";
import { makeDeps, type ServerDeps } from "./deps";
import { attachSocketHandlers, type SocketData } from "./socket-handlers";

/** Largest message a client may send, in bytes. Answers are short. */
const MAX_MESSAGE_BYTES = 16_384;

/** Creates the HTTP + Socket.IO server without listening. Holds no module-level state. */
export function createServer(
  config: ServerConfig,
  overrides: Partial<ServerDeps> = {},
): {
  httpServer: http.Server;
  io: Server<ClientToServerEvents, ServerToClientEvents, object, SocketData>;
  deps: ServerDeps;
} {
  const deps = makeDeps(overrides);
  const httpServer = http.createServer((req, res) => {
    if (handleAccountRequest(req, res, deps, config.allowedOrigins)) return;
    const path = (req.url ?? "/").split("?")[0];
    if (req.method === "GET" && path === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });

  const io = new Server<ClientToServerEvents, ServerToClientEvents, object, SocketData>(
    httpServer,
    {
      cors: { origin: config.allowedOrigins },
      // Browsers don't apply CORS to WebSockets, so check the Origin here too.
      // The phone app sends no Origin.
      allowRequest: (req, callback) => {
        const origin = req.headers.origin;
        callback(null, origin === undefined || config.allowedOrigins.includes(origin));
      },
      maxHttpBufferSize: MAX_MESSAGE_BYTES,
    },
  );

  attachSocketHandlers(io, deps);

  return { httpServer, io, deps };
}
