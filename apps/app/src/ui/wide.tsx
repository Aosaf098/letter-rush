import type { ComponentRef, ReactNode, RefObject } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTheme } from "../theme/theme";
import { ChevronLeft } from "lucide-react-native";
import { fonts } from "../theme/tokens";
import { TextLink } from "./controls";
import { Txt } from "./Txt";

/** The top bar's "Back" link (Rules, Settings). */
export function BackLink({ onPress, label = "Back" }: { onPress: () => void; label?: string }) {
  const { colors } = useTheme();
  return (
    <TextLink
      label={label}
      onPress={onPress}
      icon={<ChevronLeft size={16} color={colors.muted} />}
    />
  );
}

/** docs/DESIGN.md "Wide layout": content container width and side padding. */
export const WIDE = { maxWidth: 1180, padding: 32, topBar: 72, gap: 48 } as const;

/** Larger type for the wide layout (titles 26 to 52 px, answers 18 to 20 px). */
export const wideType = StyleSheet.create({
  display: { fontFamily: fonts.bold, fontSize: 48, lineHeight: 56, letterSpacing: -0.5 },
  pageTitle: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 44, letterSpacing: -0.3 },
  title: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 32 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26 },
  lead: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 26 },
  answer: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 24 },
});

/**
 * A wide-layout page: the 72 px top bar (logo, context line, `right` slot, 1 px line under
 * it), an optional 4 px progress line, and a scrolling body in the centred 1180 px container.
 */
export function WideScreen({
  context,
  right,
  progress,
  children,
  center,
  onLogoPress,
  scrollRef,
}: {
  context?: string;
  right?: ReactNode;
  /** 0 to 1: time left, drawn as the 4 px line under the top bar (Round). */
  progress?: number;
  children: ReactNode;
  /** Centre the body vertically (Reconnecting). */
  center?: boolean;
  /** Makes the logo a link to Home (Rules and Settings outside a game only). */
  onLogoPress?: () => void;
  /** The page's scroll view, for pages that scroll back to the top themselves (History). */
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      <View style={styles.barOuter}>
        <View
          style={[
            styles.bar,
            progress === undefined
              ? { borderBottomWidth: 1, borderBottomColor: colors.line }
              : null,
          ]}
        >
          <View style={styles.brand}>
            {onLogoPress ? (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Letter Rush, home"
                onPress={onLogoPress}
                style={styles.logoLink}
              >
                <Logo />
              </Pressable>
            ) : (
              <Logo />
            )}
            {context ? (
              <Txt variant="small" color="muted" numberOfLines={1} style={styles.context}>
                {context}
              </Txt>
            ) : null}
          </View>
          {right ? <View style={styles.right}>{right}</View> : null}
        </View>
        {progress !== undefined ? (
          <View style={[styles.track, { backgroundColor: colors.line }]}>
            <View
              style={[
                styles.progress,
                { backgroundColor: colors.accent, width: `${Math.round(progress * 1000) / 10}%` },
              ]}
            />
          </View>
        ) : null}
      </View>
      <ScrollView
        ref={scrollRef}
        style={styles.fill}
        contentContainerStyle={[styles.body, center ? styles.center : null]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>{children}</View>
      </ScrollView>
    </View>
  );
}

/** The top bar's logo tile and name. */
function Logo() {
  const { colors } = useTheme();
  return (
    <View style={styles.logoRow}>
      <View style={[styles.logo, { backgroundColor: colors.accent }]} aria-hidden>
        <Txt variant="section" weight="bold" color="onAccent">
          L
        </Txt>
      </View>
      <Txt variant="bodyMedium" weight="semibold">
        Letter Rush
      </Txt>
    </View>
  );
}

/** Columns side by side that wrap onto one column when the window narrows. */
export function Columns({
  children,
  gap = WIDE.gap,
  style,
}: {
  children: ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.columns, { gap }, style]}>{children}</View>;
}

/** One column: grows from `basis` px and never shrinks below `minWidth`. */
export function Column({
  basis,
  minWidth = Math.min(basis, 320),
  grow = 1,
  children,
  style,
}: {
  basis: number;
  minWidth?: number;
  grow?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexGrow: grow, flexShrink: 1, flexBasis: basis, minWidth }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  barOuter: {
    width: "100%",
    maxWidth: WIDE.maxWidth + 2 * WIDE.padding,
    alignSelf: "center",
    paddingHorizontal: WIDE.padding,
  },
  bar: {
    height: WIDE.topBar,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 24,
  },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoLink: { borderRadius: 8, minHeight: 44, justifyContent: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1, minWidth: 0 },
  logo: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  context: { marginLeft: 14, flexShrink: 1 },
  right: { flexDirection: "row", alignItems: "center", gap: 16, flexShrink: 0 },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  progress: { height: 4 },
  body: { flexGrow: 1, paddingTop: 40, paddingBottom: 56 },
  center: { justifyContent: "center", paddingTop: 24 },
  container: {
    width: "100%",
    maxWidth: WIDE.maxWidth + 2 * WIDE.padding,
    alignSelf: "center",
    paddingHorizontal: WIDE.padding,
  },
  columns: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start" },
});
