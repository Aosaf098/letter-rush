import {
  NICKNAME_MAX,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_CODE_MAX_LENGTH,
} from "@letter-rush/protocol";

/**
 * Quick checks before sending, using the server's limits so players see the
 * problem at once. The server still checks everything.
 */

export function nicknameProblem(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, " ");
  const visible = name.replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, "").trim();
  if (visible === "") return "Enter a nickname.";
  if ([...name].length > NICKNAME_MAX) return `Use ${NICKNAME_MAX} characters or fewer.`;
  return null;
}

export function cleanNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function cleanCode(raw: string): string {
  return raw.toUpperCase().replace(/[\s-]/g, "");
}

const CODE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH},${ROOM_CODE_MAX_LENGTH}}$`);

export function codeProblem(raw: string): string | null {
  const code = cleanCode(raw);
  if (code === "") return "Enter the room code.";
  return CODE.test(code) ? null : "Room codes have 5 characters, like K7M2Q.";
}

/** A code shared as "?code=K7M2Q" prefills the join field. */
export function codeFromSearch(search: string): string {
  return cleanCode(new URLSearchParams(search).get("code") ?? "");
}

export type CodeStore = { get(): string | null; set(code: string): void; clear(): void };

/**
 * The room code to prefill on Home. A shared link's code is kept (`store`, the
 * tab's session storage on the web) so it survives Welcome and the Google
 * sign-in round trip; `keep` is true while Welcome still has to be shown.
 */
export function sharedCode(search: string, store: CodeStore, { keep }: { keep: boolean }): string {
  const fromLink = codeFromSearch(search);
  const code = fromLink || (store.get() ?? "");
  if (keep && code) store.set(code);
  else store.clear();
  return code;
}

/** The wide Home headline: the saved nickname, else the account's name, else none. */
export function homeHeadline(savedNickname: string | null, accountName: string): string {
  const name = savedNickname || accountName;
  return name ? `Ready for a round, ${name}?` : "Ready for a round?";
}
