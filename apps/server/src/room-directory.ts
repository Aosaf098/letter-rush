import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "@letter-rush/protocol";
import { parseRoomCode } from "./input";

export interface Disposable {
  dispose(): void;
}

/**
 * The only way to create, find and remove rooms. Async so a shared (Redis)
 * directory can replace the in-memory one when there are several servers.
 */
export interface RoomDirectory<R extends Disposable> {
  /** Picks a code unique across all servers and stores the room `makeRoom` builds for it. */
  create(makeRoom: (code: string) => R): Promise<{ code: string; room: R }>;
  /** The room hosted on this server, by a code as the player typed it. */
  get(code: string): Promise<R | undefined>;
  /** Forgets the room and disposes it (clears its timers). */
  remove(code: string): Promise<void>;
  /** ID of the server that hosts the room, or undefined if there is no such room. */
  whereIs(code: string): Promise<string | undefined>;
}

export type InMemoryRoomDirectoryOptions = {
  random?: () => number;
  /** Server or region prefix put in front of every code (empty for now). */
  prefix?: string;
  serverId?: string;
};

export class InMemoryRoomDirectory<R extends Disposable> implements RoomDirectory<R> {
  private readonly rooms = new Map<string, R>();
  private readonly random: () => number;
  private readonly prefix: string;
  private readonly serverId: string;

  constructor(options: InMemoryRoomDirectoryOptions = {}) {
    this.random = options.random ?? Math.random;
    this.prefix = options.prefix ?? "";
    this.serverId = options.serverId ?? "local";
  }

  get size(): number {
    return this.rooms.size;
  }

  async create(makeRoom: (code: string) => R): Promise<{ code: string; room: R }> {
    let code = this.newCode();
    while (this.rooms.has(code)) code = this.newCode();
    const room = makeRoom(code);
    this.rooms.set(code, room);
    return { code, room };
  }

  async get(code: string): Promise<R | undefined> {
    const key = parseRoomCode(code);
    return key === null ? undefined : this.rooms.get(key);
  }

  async remove(code: string): Promise<void> {
    const key = parseRoomCode(code);
    const room = key === null ? undefined : this.rooms.get(key);
    if (key === null || room === undefined) return;
    this.rooms.delete(key);
    room.dispose();
  }

  async whereIs(code: string): Promise<string | undefined> {
    return (await this.get(code)) === undefined ? undefined : this.serverId;
  }

  private newCode(): string {
    let code = this.prefix;
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      const index = Math.floor(this.random() * ROOM_CODE_ALPHABET.length);
      code += ROOM_CODE_ALPHABET[Math.min(Math.max(index, 0), ROOM_CODE_ALPHABET.length - 1)];
    }
    return code;
  }
}
