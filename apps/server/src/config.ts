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

function listedOrigins(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin !== "");
}

function parseOrigins(raw: string | undefined): string[] {
  const origins = listedOrigins(raw);
  // Socket.IO would treat "*" as a literal address, so nothing could connect.
  if (origins.includes("*")) {
    throw new Error("ALLOWED_ORIGINS can't be *: list your site addresses");
  }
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

/**
 * Lines the server prints at startup, so a wrong ALLOWED_ORIGINS or missing
 * Supabase keys are easy to spot in the host's logs.
 */
export function startupReport(
  config: ServerConfig,
  env: Record<string, string | undefined>,
): { info: string[]; warnings: string[] } {
  const usedDefault = listedOrigins(env.ALLOWED_ORIGINS).length === 0;
  const info = [
    `Allowed origins: ${config.allowedOrigins.join(", ")}` +
      (usedDefault ? " (default, ALLOWED_ORIGINS not set)" : ""),
  ];
  const warnings: string[] = [];
  if (config.supabase) {
    info.push("Accounts: on");
  } else {
    const missing = (["SUPABASE_URL", "SUPABASE_SECRET_KEY"] as const).filter(
      (key) => (env[key] ?? "").trim().replace(/\/+$/, "") === "",
    );
    const what =
      missing.length === 2 ? `${missing.join(" and ")} are not set` : `${missing[0]} is not set`;
    warnings.push(
      `WARNING: accounts are off (${what}). Everyone plays as a guest and no games are saved.`,
    );
  }
  return { info, warnings };
}
