import { StyleSheet } from "react-native";
import { useTheme } from "../theme/theme";
import { Txt } from "./Txt";

/** A form error under a field, read out when it appears. */
export function ErrorLine({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <Txt
      variant="label"
      color={colors.status.invalid.text}
      style={styles.error}
      accessibilityLiveRegion="polite"
    >
      {text}
    </Txt>
  );
}

const styles = StyleSheet.create({ error: { marginTop: 6 } });
