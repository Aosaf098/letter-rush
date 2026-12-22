import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Roboto_500Medium } from "@expo-google-fonts/roboto";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../src/auth/auth-context";
import { deviceStore } from "../src/device-identity";
import { GameProvider } from "../src/state/game-context";
import { applyFocusRing } from "../src/ui/focus-ring";
import { ThemeProvider, useTheme, useThemePreference } from "../src/theme/theme";

export default function RootLayout() {
  return (
    <ThemeProvider store={deviceStore}>
      <App />
    </ThemeProvider>
  );
}

function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    // Google's sign-in button (src/ui/GoogleButton.tsx).
    Roboto_500Medium,
  });
  const { colors, scheme } = useTheme();
  const { ready } = useThemePreference();
  // Web: the page behind the app, scrollbars, form controls and focus rings follow the chosen scheme.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    document.body.style.backgroundColor = colors.bg;
    document.documentElement.style.colorScheme = scheme;
    applyFocusRing(colors.accent);
  }, [colors.bg, colors.accent, scheme]);
  // Wait for the saved theme too, so the first screen isn't drawn in the wrong scheme.
  if (!fontsLoaded || !ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <GameProvider>
          <StatusBar style={scheme === "dark" ? "light" : "dark"} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              title: "Letter Rush",
            }}
          />
        </GameProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
