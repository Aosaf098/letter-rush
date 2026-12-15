import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import { Platform } from "react-native";
import { createIdentity, devPlayerFromUrl, type Identity, type Store } from "./identity";

const asyncStore: Store = {
  get: (k) => AsyncStorage.getItem(k),
  set: (k, v) => AsyncStorage.setItem(k, v),
  remove: (k) => AsyncStorage.removeItem(k),
};

/** The dev player number from "?player=N" (web, development only). */
export function currentDevPlayer(): string | undefined {
  const search =
    Platform.OS === "web" && typeof window !== "undefined" ? window.location.search : "";
  return devPlayerFromUrl(search, { dev: __DEV__, web: Platform.OS === "web" });
}

/** This device's identity, kept in AsyncStorage (localStorage on the web). */
export function deviceIdentity(): Identity {
  return createIdentity(asyncStore, { newId: randomUUID, devPlayer: currentDevPlayer() });
}
