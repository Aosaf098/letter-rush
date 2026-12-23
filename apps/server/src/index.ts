import { createClient } from "@supabase/supabase-js";
import { supabaseAccountAdmin } from "./account-route";
import { SupabaseAccountVerifier } from "./accounts";
import { loadConfig, startupReport } from "./config";
import type { ServerDeps } from "./deps";
import { createServer } from "./server";
import { SupabaseGameRecorder, supabaseHistoryStore } from "./supabase-recorder";

const config = loadConfig(process.env);

const SUPABASE_TIMEOUT_MS = 5_000;

/** `fetch` that gives up after `ms`, keeping any abort signal the caller passed. */
function fetchWithTimeout(ms: number): typeof fetch {
  return (input, init) => {
    const timeout = AbortSignal.timeout(ms);
    const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    return fetch(input, { ...init, signal });
  };
}

/** With Supabase configured: verify sign-ins and save games there. Otherwise guests only. */
function accountDeps(): Partial<ServerDeps> {
  if (!config.supabase) return {};
  const client = createClient(config.supabase.url, config.supabase.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // A slow Supabase never holds up a join: after 5 s the sign-in counts as unchecked.
    global: { fetch: fetchWithTimeout(SUPABASE_TIMEOUT_MS) },
  });
  return {
    verifier: new SupabaseAccountVerifier(client),
    recorder: new SupabaseGameRecorder(supabaseHistoryStore(client)),
    accountAdmin: supabaseAccountAdmin(client),
  };
}

const { httpServer } = createServer(config, accountDeps());

httpServer.listen(config.port, () => {
  console.log(`Letter Rush server listening on http://localhost:${config.port}`);
  const { info, warnings } = startupReport(config, process.env);
  for (const line of info) console.log(line);
  for (const line of warnings) console.warn(line);
});
