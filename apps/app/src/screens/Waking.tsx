import { Hourglass, WifiOff } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { Button } from "../ui/controls";
import { Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { WideScreen, wideType } from "../ui/wide";

const TEXT = {
  waking: { title: "Waking up the server", body: "This can take up to a minute…" },
  unreachable: {
    title: "Can't reach the server",
    body: "Check your connection and try again.",
  },
} as const;

/**
 * Shown while the app's first connection to the game server is under way: the
 * free server sleeps when nobody is playing and takes about a minute to wake.
 */
export function Waking({ screen, retry }: { screen: "waking" | "unreachable"; retry: () => void }) {
  const { colors } = useTheme();
  const layout = useLayout();
  const { title, body } = TEXT[screen];
  const Icon = screen === "waking" ? Hourglass : WifiOff;
  const icon = (
    <View style={[styles.icon, { backgroundColor: colors.soft }]}>
      <Icon size={28} color={colors.softText} />
    </View>
  );
  const button = screen === "unreachable" ? <Button label="Try again" onPress={retry} /> : null;

  if (layout === "wide") {
    return (
      <WideScreen center>
        <View style={styles.wideColumn}>
          {icon}
          <Txt accessibilityRole="header" center style={[wideType.pageTitle, styles.title]}>
            {title}
          </Txt>
          <Txt
            color="muted"
            center
            style={[wideType.lead, styles.body]}
            accessibilityLiveRegion="polite"
          >
            {body}
          </Txt>
          {button ? <View style={styles.wideButtons}>{button}</View> : null}
        </View>
      </WideScreen>
    );
  }

  return (
    <Screen center footer={button ?? undefined}>
      {icon}
      <Txt variant="headline" center accessibilityRole="header" style={styles.title}>
        {title}
      </Txt>
      <Txt
        variant="small"
        color="muted"
        center
        style={styles.body}
        accessibilityLiveRegion="polite"
      >
        {body}
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignSelf: "center",
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { marginTop: 20 },
  body: { marginTop: 8 },
  wideColumn: { width: "100%", maxWidth: 460, alignSelf: "center" },
  wideButtons: { flexDirection: "row", justifyContent: "center", gap: 12, marginTop: 28 },
});
