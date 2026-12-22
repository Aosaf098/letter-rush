import { useLocalSearchParams } from "expo-router";
import { HistoryGame } from "../../src/screens/History";

export default function HistoryGameRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HistoryGame id={id} />;
}
