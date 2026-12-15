import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { BackHeader } from "../ui/BackHeader";

/** Plain-language summary of docs/SPEC.md. Keep it in step with the spec. */
const RULES = [
  "The host picks 4 of 5 categories: Name, Country, Flower, Fruit and Animal.",
  "Each round has one letter. Write one answer for each category that starts with it.",
  "The first player to fill in every answer can press Done. Everyone then has 10 seconds left.",
  "Each answer that is real, fits its category and that no one else wrote scores 10 points. Four of them make a perfect round: 40 points.",
  "If two or more players write the same answer, none of them scores it.",
  "Countries count only by their official names: Netherlands, not Holland.",
  "In Lenient spelling, one wrong, missing, extra or swapped letter is forgiven. In Strict, it isn't.",
  "The most points after the last round wins. A tie goes to the player with more 40-point rounds, then 30, then 20.",
];

export function HowToPlay() {
  const router = useRouter();
  return (
    <Screen>
      <BackHeader
        title="How to play"
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      />
      <Card style={styles.card}>
        {RULES.map((rule, i) => (
          <Row key={rule} first={i === 0} style={styles.row}>
            <Txt variant="label" color="muted" numbers style={styles.number}>
              {i + 1}
            </Txt>
            <View style={styles.flex}>
              <Txt variant="small">{rule}</Txt>
            </View>
          </Row>
        ))}
      </Card>
      <Txt variant="label" color="muted" style={styles.note}>
        A player who drops out keeps their seat. Rounds they miss score 0.
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 20 },
  row: { alignItems: "flex-start", paddingVertical: 14 },
  number: { width: 16, marginTop: 2 },
  flex: { flex: 1 },
  note: { marginTop: 16 },
});
