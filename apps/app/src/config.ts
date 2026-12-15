/** Checks the server address. Pure, so it can be tested. */
export function serverUrlFrom(raw: string | undefined): string {
  const url = (raw ?? "").trim().replace(/\/+$/, "");
  if (url === "") {
    throw new Error(
      "EXPO_PUBLIC_SERVER_URL is not set. Copy apps/app/.env.example to apps/app/.env, " +
        "set the game server's address, and restart Expo.",
    );
  }
  return url;
}

/** The game server's address, built into the app from EXPO_PUBLIC_SERVER_URL. */
export function serverUrl(): string {
  // Expo replaces this exact expression at build time.
  return serverUrlFrom(process.env.EXPO_PUBLIC_SERVER_URL);
}
