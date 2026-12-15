import type { Category } from "@letter-rush/game-core";
import { emojiFor, flagCode } from "@letter-rush/wordlists/pictures";
import { User } from "lucide-react-native";
import { Text, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { flagSvg } from "../logic/flags";
import { useTheme } from "../theme/theme";
import { seatColor } from "../theme/tokens";

/** A country flag image, 21 × 14 px with 2 px corners (docs/DESIGN.md). */
export function Flag({ code }: { code: string }) {
  const svg = flagSvg(code);
  if (!svg) return null;
  return (
    <View style={{ width: 21, height: 14, borderRadius: 2, overflow: "hidden" }}>
      <SvgXml xml={svg} width={21} height={14} preserveAspectRatio="xMidYMid slice" />
    </View>
  );
}

/**
 * The picture beside an answer in round results: a flag for countries, the
 * word list's emoji for flowers, fruits and animals, a person avatar in the
 * player's colour for names. `entry` is the matched list entry; invalid and
 * blank answers pass undefined and get no picture.
 */
export function AnswerPicture({
  category,
  entry,
  seatId,
}: {
  category: Category;
  entry: string | undefined;
  seatId: string;
}) {
  const { colors, scheme } = useTheme();
  let content = null;
  if (entry !== undefined) {
    if (category === "name") {
      content = (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: seatColor(scheme, seatId),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <User size={14} color={colors.card} strokeWidth={2.5} />
        </View>
      );
    } else if (category === "country") {
      const code = flagCode(entry);
      content = code ? <Flag code={code} /> : null;
    } else {
      const emoji = emojiFor(category, entry);
      content = emoji ? <Text style={{ fontSize: 20, lineHeight: 24 }}>{emoji}</Text> : null;
    }
  }
  return <View style={{ width: 26, alignItems: "center" }}>{content}</View>;
}
