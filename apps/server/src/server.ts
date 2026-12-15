import http from "node:http";
import { Server } from "socket.io";
import type { ServerConfig } from "./config";

/** Creates the HTTP + Socket.IO server without listening. Holds no module-level state. */
export function createServer(config: ServerConfig): { httpServer: http.Server; io: Server } {
  const httpServer = http.createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0];
    if (req.method === "GET" && path === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });

  const io = new Server(httpServer, { cors: { origin: config.allowedOrigins } });

  return { httpServer, io };
}
