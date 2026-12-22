import type { AddressInfo } from "node:net";
import type {
  ClientToServerEvents,
  RoomSnapshot,
  ServerToClientEvents,
} from "@letter-rush/protocol";
import { io as connect, type Socket } from "socket.io-client";
import { createServer } from "./server";
import type { ServerDeps } from "./deps";

export type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Starts a real server on a free port. Call `close()` when done. */
export async function startTestServer(deps: Partial<ServerDeps> = {}) {
  const server = createServer(
    { port: 0, allowedOrigins: ["http://localhost:8081"], supabase: null },
    deps,
  );
  await new Promise<void>((resolve) => server.httpServer.listen(0, resolve));
  const { port } = server.httpServer.address() as AddressInfo;
  const url = `http://localhost:${port}`;
  const clients: Client[] = [];
  return {
    ...server,
    url,
    /** A new connected client. */
    async client(): Promise<Client> {
      const socket: Client = connect(url, { transports: ["websocket"], forceNew: true });
      clients.push(socket);
      await new Promise<void>((resolve, reject) => {
        socket.once("connect", () => resolve());
        socket.once("connect_error", reject);
      });
      return socket;
    },
    async close() {
      for (const c of clients) c.disconnect();
      await new Promise<void>((resolve) => server.io.close(() => resolve()));
    },
  };
}

/** Resolves with the next `event` the client receives. */
export function next<E extends keyof ServerToClientEvents>(
  client: Client,
  event: E,
): Promise<Parameters<ServerToClientEvents[E]>[0]> {
  return new Promise((resolve) => {
    client.once(event, ((payload: unknown) => resolve(payload as never)) as never);
  });
}

/** Collects every `event` the client receives from now on. */
export function collect<E extends keyof ServerToClientEvents>(
  client: Client,
  event: E,
): Parameters<ServerToClientEvents[E]>[0][] {
  const seen: Parameters<ServerToClientEvents[E]>[0][] = [];
  client.on(event, ((payload: unknown) => seen.push(payload as never)) as never);
  return seen;
}

/** An ack as tests read it: `snapshot` is there only on create/join/play-again success. */
export type TestAck = { ok: boolean; error?: string; snapshot: RoomSnapshot };

/** Sends a request that may be malformed, and resolves with the server's ack. */
export function request(client: Client, event: string, payload: unknown): Promise<TestAck> {
  return (client as unknown as Socket).emitWithAck(event, payload);
}

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
