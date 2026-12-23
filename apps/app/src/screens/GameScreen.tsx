import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useConnectScreen } from "../net/useConnectScreen";
import { useGame } from "../state/game-context";
import { useTheme } from "../theme/theme";
import { Lobby } from "./Lobby";
import { Final } from "./Final";
import { Reconnecting } from "./Reconnecting";
import { Round } from "./Round";
import { RoundResults } from "./RoundResults";
import { Waking } from "./Waking";

/** /room/CODE: shows the screen for the room's phase, or Reconnecting while offline. */
export function GameScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { state, status, kicked } = useGame();
  const wake = useConnectScreen();

  // The address follows the room this device is actually in.
  useEffect(() => {
    if (state && state.snapshot.code !== code) router.replace(`/room/${state.snapshot.code}`);
  }, [state, code, router]);

  // Before the first connection (a sleeping server): the waking screen, not Reconnecting.
  if (wake.screen !== "none") return <Waking screen={wake.screen} retry={wake.retry} />;
  if (!state) {
    if (status === "reconnecting") return <Reconnecting state={null} />;
    // Only while the first connection and rejoin are under way; otherwise there's no room here.
    if (status === "connecting" && !kicked) {
      return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
    }
    return <Redirect href="/" />;
  }
  if (status === "reconnecting") return <Reconnecting state={state} />;
  switch (state.snapshot.phase) {
    case "lobby":
      return <Lobby state={state} />;
    case "playing":
      // A fresh snapshot (rejoin) restarts the round screen from the server's answers.
      if (state.snapshot.current) {
        return <Round key={`${state.epoch}-${state.snapshot.current.round}`} state={state} />;
      }
      if (state.snapshot.rounds.length > 0) {
        return <RoundResults key={state.snapshot.rounds.length} state={state} />;
      }
      return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
    case "finished":
      return <Final state={state} />;
  }
}
