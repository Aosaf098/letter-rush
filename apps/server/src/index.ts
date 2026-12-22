import { createClient } from "@supabase/supabase-js";
import { supabaseAccountAdmin } from "./account-route";
import { SupabaseAccountVerifier } from "./accounts";
import { loadConfig } from "./config";
import type { ServerDeps } from "./deps";
import { createServer } from "./server";
import { SupabaseGameRecorder, supabaseHistoryStore } from "./supabase-recorder";

const config = loadConfig(process.env);

/** With Supabase configured: verify sign-ins and save games there. Otherwise guests only. */
function accountDeps(): Partial<ServerDeps> {
  if (!config.supabase) return {};
  const client = createClient(config.supabase.url, config.supabase.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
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
  console.log(
    config.supabase
      ? "Accounts: on"
      : "Accounts: off (SUPABASE_URL or SUPABASE_SECRET_KEY not set; everyone plays as a guest)",
  );
});
