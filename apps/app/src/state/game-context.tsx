import type { ClientToServerEvents, ServerToClientEvents } from "@letter-rush/protocol";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { currentAccessToken } from "../auth/supabase";
import { serverUrl } from "../config";
import { deviceIdentity } from "../device-identity";
import type { Identity } from "../identity";
import {
  createConnection,
  type Connection,
  type KickReason,
  type SocketLike,
  type Status,
} from "../net/connection";
import type { RoomState } from "./room-state";

type Game = {
  connection: Connection;
  identity: Identity;
  state: RoomState | null;
  status: Status;
  /** Why the player was last sent home, until they dismiss it. */
  kicked: KickReason | null;
  clearKicked: () => void;
};

const GameContext = createContext<Game | null>(null);

/** One connection to the game server for the whole app. */
export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RoomState | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [kicked, setKicked] = useState<KickReason | null>(null);

  const { connection, identity, socket } = useMemo(() => {
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(serverUrl(), {
      transports: ["websocket"],
      autoConnect: false,
    });
    const identity = deviceIdentity();
    const connection = createConnection({
      socket: socket as unknown as SocketLike,
      identity,
      onState: setState,
      onStatus: setStatus,
      onKicked: setKicked,
      accessToken: currentAccessToken,
    });
    return { connection, identity, socket };
  }, []);

  useEffect(() => {
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  const value = useMemo(
    () => ({ connection, identity, state, status, kicked, clearKicked: () => setKicked(null) }),
    [connection, identity, state, status, kicked],
  );
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): Game {
  const game = useContext(GameContext);
  if (!game) throw new Error("useGame must be used inside GameProvider");
  return game;
}
