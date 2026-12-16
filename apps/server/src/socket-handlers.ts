import type { Ack, ClientToServerEvents, ServerToClientEvents } from "@letter-rush/protocol";
import type { Server, Socket } from "socket.io";
import type { ServerDeps } from "./deps";
import { parseNickname, parsePlayerId } from "./input";
import { Room } from "./room/room";

/** The seat a socket holds. `joining` is set while a create or join is in progress. */
export type SocketData = { code?: string; playerId?: string; joining?: boolean };

type GameServer = Server<ClientToServerEvents, ServerToClientEvents, object, SocketData>;
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, object, SocketData>;

/** A room plus which socket currently holds each seat. Stored in the RoomDirectory. */
export class HostedRoom {
  /** playerId → socket ID. One socket per seat. */
  readonly sockets = new Map<string, string>();
  room!: Room;

  constructor(private readonly io: GameServer) {}

  /** Stops the room and tells every seated socket it has closed, freeing them for a new room. */
  dispose(): void {
    const code = this.room.code;
    this.room.dispose();
    for (const socketId of this.sockets.values()) {
      const socket = this.io.sockets.sockets.get(socketId);
      if (!socket || socket.data.code !== code) continue;
      socket.data = {};
      void socket.leave(ioRoom(code));
      socket.emit("room:closed");
    }
    this.sockets.clear();
  }
}

const ioRoom = (code: string) => `room:${code}`;

const field = (req: unknown, key: string): unknown =>
  typeof req === "object" && req !== null && !Array.isArray(req)
    ? (req as Record<string, unknown>)[key]
    : undefined;

/** Wires Socket.IO events to rooms. Holds no state of its own: rooms live in the directory. */
export function attachSocketHandlers(io: GameServer, deps: ServerDeps): void {
  io.on("connection", (socket: GameSocket) => {
    /** Runs a handler and acks its result; a missing ack is fine, a throw becomes bad-input. */
    const handle = (
      event: keyof ClientToServerEvents,
      run: (req: unknown) => Promise<Ack<object>> | Ack<object>,
    ) => {
      socket.on(event, async (req: unknown, reply: unknown) => {
        let result: Ack<object>;
        try {
          result = await run(req);
        } catch (error) {
          console.error(`Error in ${event}:`, error);
          result = { ok: false, error: "bad-input" };
        }
        if (typeof reply === "function") reply(result);
      });
    };

    /** The room and seat this socket holds, if it still holds it. */
    const current = async () => {
      const { code, playerId } = socket.data;
      if (code === undefined || playerId === undefined) return undefined;
      const hosted = await deps.directory.get(code);
      if (!hosted || hosted.sockets.get(playerId) !== socket.id) {
        if (socket.data.code === code) socket.data = {};
        return undefined;
      }
      return { hosted, room: hosted.room, playerId };
    };

    const takeSeat = (hosted: HostedRoom, playerId: string) => {
      const code = hosted.room.code;
      const previous = hosted.sockets.get(playerId);
      if (previous !== undefined && previous !== socket.id) {
        const old = io.sockets.sockets.get(previous);
        if (old) {
          old.data = {};
          void old.leave(ioRoom(code));
          old.emit("session:replaced");
        }
      }
      hosted.sockets.set(playerId, socket.id);
      socket.data = { code, playerId };
      void socket.join(ioRoom(code));
    };

    const leaveSeat = (hosted: HostedRoom, playerId: string) => {
      hosted.sockets.delete(playerId);
      void socket.leave(ioRoom(hosted.room.code));
      socket.data = {};
    };

    /** Runs a create or join: one at a time per socket, and only for a socket still connected. */
    const joining = async (run: () => Promise<Ack<object>>): Promise<Ack<object>> => {
      if (socket.data.code !== undefined || socket.data.joining) {
        return { ok: false, error: "already-in-room" };
      }
      socket.data.joining = true;
      try {
        return await run();
      } finally {
        socket.data.joining = false;
      }
    };

    handle("room:create", (req) =>
      joining(async () => {
        const playerId = parsePlayerId(field(req, "playerId"));
        const nickname = parseNickname(field(req, "nickname"));
        if (playerId === null || nickname === null) return { ok: false, error: "bad-input" };
        const { room } = await deps.directory.create((code) => {
          const hosted = new HostedRoom(io);
          hosted.room = new Room({
            code,
            lists: deps.lists,
            recorder: deps.recorder,
            random: deps.random,
            timing: deps.timing,
            outbox: {
              toAll: (event, ...args) => io.to(ioRoom(code)).emit(event, ...args),
              toPlayer: (playerId, event, ...args) => {
                const socketId = hosted.sockets.get(playerId);
                if (socketId !== undefined) io.to(socketId).emit(event, ...args);
              },
            },
            onClose: () => void deps.directory.remove(code),
          });
          return hosted;
        });
        // The socket may have gone while the directory was working: don't seat it.
        const result: Ack<object> = socket.connected
          ? room.room.join(playerId, nickname)
          : { ok: false, error: "not-in-room" };
        if (result.ok) takeSeat(room, playerId);
        else await deps.directory.remove(room.room.code);
        return result;
      }),
    );

    handle("room:join", (req) =>
      joining(async () => {
        const code = field(req, "code");
        const hosted = typeof code === "string" ? await deps.directory.get(code) : undefined;
        if (!hosted)
          return { ok: false, error: typeof code === "string" ? "room-not-found" : "bad-input" };
        if (!socket.connected) return { ok: false, error: "not-in-room" };
        const playerId = field(req, "playerId");
        const result = hosted.room.join(playerId, field(req, "nickname"));
        if (result.ok) takeSeat(hosted, playerId as string);
        return result;
      }),
    );

    handle("room:leave", async () => {
      const seat = await current();
      if (!seat) return { ok: false, error: "not-in-room" };
      leaveSeat(seat.hosted, seat.playerId);
      seat.room.leave(seat.playerId);
      return { ok: true };
    });

    handle("settings:update", async (req) => {
      const seat = await current();
      if (!seat) return { ok: false, error: "not-in-room" };
      return seat.room.updateSettings(seat.playerId, field(req, "settings"));
    });

    handle("game:start", async () => {
      const seat = await current();
      if (!seat) return { ok: false, error: "not-in-room" };
      return seat.room.start(seat.playerId);
    });

    handle("round:answers", async (req) => {
      const seat = await current();
      if (!seat) return { ok: false, error: "not-in-room" };
      return seat.room.submitAnswers(seat.playerId, field(req, "round"), field(req, "answers"));
    });

    handle("round:done", async (req) => {
      const seat = await current();
      if (!seat) return { ok: false, error: "not-in-room" };
      return seat.room.done(seat.playerId, field(req, "round"), field(req, "answers"));
    });

    handle("round:next", async (req) => {
      const seat = await current();
      if (!seat) return { ok: false, error: "not-in-room" };
      return seat.room.nextRound(seat.playerId, field(req, "round"));
    });

    handle("game:play-again", async () => {
      const seat = await current();
      if (!seat) return { ok: false, error: "not-in-room" };
      return seat.room.playAgain(seat.playerId);
    });

    socket.on("disconnect", () => {
      void current().then((seat) => {
        if (!seat) return;
        seat.hosted.sockets.delete(seat.playerId);
        seat.room.disconnect(seat.playerId);
      });
    });
  });
}
