import type http from "node:http";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ServerDeps } from "./deps";

/** Deletes a player's saved games and their account. */
export type AccountAdmin = {
  deleteHistory(userId: string): Promise<void>;
  deleteUser(userId: string): Promise<void>;
};

/** Supabase, with the server's secret key. */
export function supabaseAccountAdmin(client: SupabaseClient): AccountAdmin {
  return {
    async deleteHistory(userId) {
      const { error } = await client.from("game_history").delete().eq("user_id", userId);
      if (error) throw error;
    },
    async deleteUser(userId) {
      const { error } = await client.auth.admin.deleteUser(userId);
      if (error) throw error;
    },
  };
}

/**
 * `DELETE /account` with `Authorization: Bearer <access token>`: deletes the
 * player's history, then their account. 204 done, 401 bad token, 503 accounts
 * off, 500 failed. Answers the browser's CORS preflight for allowed sites only.
 * Returns false when the request isn't for /account.
 */
export function handleAccountRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  deps: ServerDeps,
  allowedOrigins: readonly string[],
): boolean {
  const path = (req.url ?? "/").split("?")[0];
  if (path !== "/account") return false;

  const origin = req.headers.origin;
  if (origin !== undefined && allowedOrigins.includes(origin)) {
    res.setHeader("access-control-allow-origin", origin);
    res.setHeader("vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    res.setHeader("access-control-allow-methods", "DELETE");
    res.setHeader("access-control-allow-headers", "authorization");
    res.setHeader("access-control-max-age", "600");
    res.writeHead(204).end();
    return true;
  }
  if (req.method !== "DELETE") {
    res.writeHead(405, { allow: "DELETE, OPTIONS" }).end();
    return true;
  }
  void deleteAccount(req, res, deps);
  return true;
}

async function deleteAccount(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  deps: ServerDeps,
): Promise<void> {
  const { verifier, accountAdmin } = deps;
  if (verifier === null || accountAdmin === null) {
    res.writeHead(503).end();
    return;
  }
  const match = /^Bearer (\S+)$/.exec(req.headers.authorization ?? "");
  const account = match ? await verifier.verify(match[1]!) : "invalid";
  if (account === "invalid") {
    res.writeHead(401).end();
    return;
  }
  if (account === "unsaved") {
    // The sign-in can't be checked right now: try again later.
    res.writeHead(503).end();
    return;
  }
  try {
    await accountAdmin.deleteHistory(account.userId);
    await accountAdmin.deleteUser(account.userId);
    res.writeHead(204).end();
  } catch (error) {
    console.error("Could not delete an account:", error);
    res.writeHead(500).end();
  }
}
