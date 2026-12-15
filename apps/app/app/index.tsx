import { CATEGORIES } from "@letter-rush/game-core";
import { Text, View } from "react-native";

// Placeholder screen: proves the app can import game-core on iOS, Android and web.
// Styling from docs/DESIGN.md comes in Milestone 4.
export default function Home() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text>Letter Rush</Text>
      <Text>{CATEGORIES.join(" · ")}</Text>
    </View>
  );
}
