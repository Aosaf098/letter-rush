import { useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { Avatar } from "./badges";
import { Txt } from "./Txt";

/** The signed-in player's avatar (and name, wide layout). Opens Settings, where the account is. */
export function AccountButton({ name, showName }: { name: string; showName?: boolean }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Account: ${name}`}
      onPress={() => router.push("/settings")}
      style={({ pressed }) => [styles.button, pressed ? { opacity: 0.7 } : null]}
    >
      <Avatar name={name} size={32} />
      {showName ? (
        <Txt variant="small" weight="medium" numberOfLines={1} style={styles.name}>
          {name}
        </Txt>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 44, height: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  name: { maxWidth: 160 },
});
