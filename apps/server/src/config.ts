export type ServerConfig = {
  port: number;
  allowedOrigins: string[];
};

const DEFAULT_PORT = 3000;
const DEFAULT_ORIGINS = ["http://localhost:8081"];

/** Builds the server config from environment variables. Pure: pass in `process.env`. */
export function loadConfig(env: Record<string, string | undefined>): ServerConfig {
  return {
    port: parsePort(env.PORT),
    allowedOrigins: parseOrigins(env.ALLOWED_ORIGINS),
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
