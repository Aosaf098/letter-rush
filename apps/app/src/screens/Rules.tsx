import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { RULES } from "../logic/rules-content";
import { BackHeader } from "../ui/BackHeader";
import { useBackToGameOnStart } from "./useBackToGameOnStart";
import { Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";

/** Rules (docs/DESIGN.md Screens 9): every rule a player needs, from docs/SPEC.md. */
export function Rules() {
  const router = useRouter();
  useBackToGameOnStart();
  return (
    <Screen>
      <BackHeader
        title="Rules"
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      />
      {RULES.map((section) => (
        <SectionBlock key={section.title} title={section.title} lines={section.lines} />
      ))}
    </Screen>
  );
}

function SectionBlock({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <>
      <Txt variant="section" accessibilityRole="header" style={styles.section}>
        {title}
      </Txt>
      <Card>
        {lines.map((line, i) => (
          <Row key={line} first={i === 0} style={styles.row}>
            <Txt variant="small" style={styles.flex}>
              {line}
            </Txt>
          </Row>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 24, marginBottom: 10 },
  row: { alignItems: "flex-start", paddingVertical: 12 },
  flex: { flex: 1 },
});
