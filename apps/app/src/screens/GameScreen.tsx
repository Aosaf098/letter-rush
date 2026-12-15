import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useGame } from "../state/game-context";
import { useTheme } from "../theme/theme";
import { Lobby } from "./Lobby";
import { Final } from "./Final";
import { Reconnecting } from "./Reconnecting";
import { Round } from "./Round";
import { RoundResults } from "./RoundResults";

/** /room/CODE: shows the screen for the room's phase, or Reconnecting while offline. */
export function GameScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { state, status } = useGame();

  // The address follows the room this device is actually in.
  useEffect(() => {
    if (state && state.snapshot.code !== code) router.replace(`/room/${state.snapshot.code}`);
  }, [state, code, router]);

  if (!state) {
    if (status === "idle") return <Redirect href="/" />;
    if (status === "reconnecting") return <Reconnecting state={null} />;
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }
  if (status === "reconnecting") return <Reconnecting state={state} />;
  switch (state.snapshot.phase) {
    case "lobby":
      return <Lobby state={state} />;
    case "playing":
      if (state.snapshot.current) return <Round key={state.snapshot.current.round} state={state} />;
      if (state.snapshot.rounds.length > 0) {
        return <RoundResults key={state.snapshot.rounds.length} state={state} />;
      }
      return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
    case "finished":
      return <Final state={state} />;
  }
}
