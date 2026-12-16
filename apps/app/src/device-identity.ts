import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import { Platform } from "react-native";
import { createIdentity, devPlayerFromUrl, type Identity, type Store } from "./identity";

/** AsyncStorage (localStorage on the web), shared by every tab and player on this device. */
export const deviceStore: Store = {
  get: (k) => AsyncStorage.getItem(k),
  set: (k, v) => AsyncStorage.setItem(k, v),
  remove: (k) => AsyncStorage.removeItem(k),
};

/** The dev player number from "?player=N" (web, development only). */
export function currentDevPlayer(): string | undefined {
  const web = Platform.OS === "web" && typeof window !== "undefined";
  const fromUrl = devPlayerFromUrl(web ? window.location.search : "", { dev: __DEV__, web });
  if (!web || !__DEV__) return fromUrl;
  // Navigating drops "?player=N" from the address, so remember it for this tab
  // (sessionStorage is per tab) to keep the same player after a refresh.
  try {
    if (fromUrl) window.sessionStorage.setItem("lr:devPlayer", fromUrl);
    return fromUrl ?? window.sessionStorage.getItem("lr:devPlayer") ?? undefined;
  } catch {
    return fromUrl;
  }
}

/** This device's identity, kept in AsyncStorage (localStorage on the web). */
export function deviceIdentity(): Identity {
  return createIdentity(deviceStore, { newId: randomUUID, devPlayer: currentDevPlayer() });
}
