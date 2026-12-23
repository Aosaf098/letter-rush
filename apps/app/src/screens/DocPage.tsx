import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { RulesSection } from "../logic/rules-content";
import { BackHeader } from "../ui/BackHeader";
import { useGame } from "../state/game-context";
import { useBackToGameOnStart } from "./useBackToGameOnStart";
import { Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { BackLink, WideScreen, wideType } from "../ui/wide";

/**
 * A page of short titled sections with a back arrow (Rules, Privacy policy).
 * Opened from a lobby, it goes back to the game when the game starts.
 */
export function DocPage({
  title,
  sections: content,
}: {
  title: string;
  sections: readonly RulesSection[];
}) {
  const router = useRouter();
  const layout = useLayout();
  useBackToGameOnStart();
  const { state } = useGame();
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const sections = content.map((section) => (
    <SectionBlock key={section.title} title={section.title} lines={section.lines} />
  ));
  if (layout === "wide") {
    return (
      <WideScreen
        right={<BackLink onPress={back} />}
        // The logo goes Home from here, but never out of a game (or its lobby).
        onLogoPress={state ? undefined : () => router.replace("/")}
      >
        <View style={styles.wideColumn}>
          <Txt accessibilityRole="header" style={wideType.pageTitle}>
            {title}
          </Txt>
          {sections}
        </View>
      </WideScreen>
    );
  }
  return (
    <Screen>
      <BackHeader title={title} onBack={back} />
      {sections}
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
  wideColumn: { maxWidth: 720 },
});
