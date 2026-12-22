export type ServerConfig = {
  port: number;
  allowedOrigins: string[];
  /** Accounts and saved games; null when SUPABASE_URL or SUPABASE_SECRET_KEY is missing. */
  supabase: { url: string; secretKey: string } | null;
};

const DEFAULT_PORT = 3000;
const DEFAULT_ORIGINS = ["http://localhost:8081"];

/** Builds the server config from environment variables. Pure: pass in `process.env`. */
export function loadConfig(env: Record<string, string | undefined>): ServerConfig {
  return {
    port: parsePort(env.PORT),
    allowedOrigins: parseOrigins(env.ALLOWED_ORIGINS),
    supabase: parseSupabase(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY),
  };
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return DEFAULT_PORT;
  const value = raw.trim();
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${raw}": expected a whole number from 1 to 65535`);
  }
  return port;
}

function parseOrigins(raw: string | undefined): string[] {
  const origins = (raw ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin !== "");
  return origins.length > 0 ? origins : [...DEFAULT_ORIGINS];
}

function parseSupabase(
  rawUrl: string | undefined,
  rawKey: string | undefined,
): ServerConfig["supabase"] {
  const url = (rawUrl ?? "").trim().replace(/\/+$/, "");
  const secretKey = (rawKey ?? "").trim();
  return url !== "" && secretKey !== "" ? { url, secretKey } : null;
}
