import { Platform, useWindowDimensions } from "react-native";
import { layoutFor, type Layout } from "./layout";

/** The layout for the current window; switches live when the browser window is resized. */
export function useLayout(): Layout {
  const { width } = useWindowDimensions();
  return layoutFor(Platform.OS, width);
}
