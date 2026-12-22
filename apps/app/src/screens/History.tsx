import { useRouter } from "expo-router";
import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import { GameAnswers, GameGraph, GameStandings } from "../history/GameDetail";
import {
  dateLabel,
  othersLine,
  placeLine,
  resultLine,
  type GameSummary,
  type SavedGame,
} from "../history/history-model";
import { useGameList, useSavedGame, useSignedInOnly, type Load } from "../history/useHistory";
import { useTheme } from "../theme/theme";
import { BackHeader } from "../ui/BackHeader";
import { Button, Segmented } from "../ui/controls";
import { Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { BackLink, WideScreen, wideType } from "../ui/wide";

/**
 * History (docs/DESIGN.md Screens 11): my saved games, newest first; one game shows
 * its standings, my answers per round and my game graph. Signed-in players only.
 */

const TEXT = {
  loading: "Loading your games…",
  error: "Can't load your history. Check your connection and try again.",
  empty: "No games yet. Games you finish while signed in appear here.",
  missing: "That game isn't in your history.",
};

/** `/history`: the list (phone), or the list with the newest game open (wide). */
export function HistoryList() {
  const signedIn = useSignedInOnly();
  const layout = useLayout();
  const list = useGameList(signedIn);
  if (layout === "wide") return <HistoryWide list={list} />;
  return <HistoryListPhone list={list} />;
}

/** `/history/[id]`: one game (phone), or the list with that game open (wide). */
export function HistoryGame({ id }: { id: string }) {
  const signedIn = useSignedInOnly();
  const layout = useLayout();
  const list = useGameList(signedIn && layout === "wide");
  const game = useSavedGame(id, signedIn);
  if (layout === "wide") return <HistoryWide list={list} selectedId={id} game={game} />;
  return <HistoryGamePhone game={game} />;
}

type ListLoad = ReturnType<typeof useGameList>;
type GameLoad = ReturnType<typeof useSavedGame>;

function useHistoryNav() {
  const router = useRouter();
  return {
    home: () => router.replace("/"),
    back: () => (router.canGoBack() ? router.back() : router.replace("/")),
    toList: () => (router.canGoBack() ? router.back() : router.replace("/history")),
    list: () => router.replace("/history"),
    open: (id: string) => router.push(`/history/${id}`),
    select: (id: string) => router.replace(`/history/${id}`),
  };
}

// ---- phone ----

function HistoryListPhone({ list }: { list: ListLoad }) {
  const nav = useHistoryNav();
  return (
    <Screen>
      <BackHeader title="History" onBack={nav.back} />
      <View style={styles.body}>
        <Loaded load={list.load} retry={list.retry} onHome={nav.home} onList={nav.toList}>
          {(games) => (
            <View style={styles.list}>
              {games.map((g) => (
                <GameCard key={g.id} game={g} onPress={() => nav.open(g.id)} />
              ))}
            </View>
          )}
        </Loaded>
      </View>
    </Screen>
  );
}

type Tab = "standings" | "answers" | "graph";
const TABS: readonly { value: Tab; label: string }[] = [
  { value: "standings", label: "Standings" },
  { value: "answers", label: "Answers" },
  { value: "graph", label: "Graph" },
];

function HistoryGamePhone({ game }: { game: GameLoad }) {
  const nav = useHistoryNav();
  const [tab, setTab] = useState<Tab>("standings");
  const title = game.load.kind === "ready" ? dateLabel(game.load.value.ended_at) : "History";
  return (
    <Screen>
      <BackHeader title={title} onBack={nav.toList} />
      <View style={styles.body}>
        <Loaded load={game.load} retry={game.retry} onHome={nav.home} onList={nav.list}>
          {(g) => (
            <>
              <Txt variant="small" color="muted">
                {resultLine(g)}
              </Txt>
              <View style={styles.tabs}>
                <Segmented label="Show" options={TABS} value={tab} onChange={setTab} />
              </View>
              {tab === "standings" ? <GameStandings game={g} /> : null}
              {tab === "answers" ? <GameAnswers game={g} /> : null}
              {tab === "graph" ? <GameGraph game={g} /> : null}
            </>
          )}
        </Loaded>
      </View>
    </Screen>
  );
}

// ---- wide ----

function HistoryWide({
  list,
  selectedId,
  game,
}: {
  list: ListLoad;
  selectedId?: string;
  game?: GameLoad;
}) {
  const nav = useHistoryNav();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { height } = useWindowDimensions();
  const newest = list.load.kind === "ready" ? list.load.value[0]?.id : undefined;
  // `/history` opens the newest game.
  const shownId = selectedId ?? newest;
  const newestGame = useSavedGame(selectedId ? undefined : newest, true);
  const detail = game ?? newestGame;
  const select = (id: string) => {
    nav.select(id);
    // The game opens at the top of the page, wherever the player had scrolled to.
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  return (
    <WideScreen right={<BackLink label="Back to home" onPress={nav.home} />} scrollRef={scroll}>
      <Txt accessibilityRole="header" style={wideType.pageTitle}>
        History
      </Txt>
      <View style={styles.wideBody}>
        <Loaded load={list.load} retry={list.retry} onHome={nav.home} onList={nav.list}>
          {(games) => (
            <View style={styles.wideColumns}>
              {/* The list stays in view and scrolls on its own, so a click always shows its game. */}
              <View style={[styles.wideList, STICKY]}>
                <ScrollView style={{ maxHeight: Math.max(240, height - LIST_OFFSET) }}>
                  <View style={styles.list}>
                    {games.map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        selected={g.id === shownId}
                        onPress={() => select(g.id)}
                      />
                    ))}
                  </View>
                </ScrollView>
              </View>
              <View style={styles.wideDetail}>
                <Loaded load={detail.load} retry={detail.retry} onHome={nav.home} onList={nav.list}>
                  {(g) => <WideGame game={g} />}
                </Loaded>
              </View>
            </View>
          )}
        </Loaded>
      </View>
    </WideScreen>
  );
}

/** Top bar (72) and page padding above the list, so the list fits in the window. */
const LIST_OFFSET = 72 + 48;
/** Web only (the wide layout is web only): the list column sticks to the top while the game scrolls. */
const STICKY = (Platform.OS === "web"
  ? { position: "sticky", top: 24 }
  : {}) as unknown as ViewStyle;

function WideGame({ game }: { game: SavedGame }) {
  return (
    <View style={styles.wideGame}>
      <View>
        <Txt style={wideType.pageTitle}>{dateLabel(game.ended_at)}</Txt>
        <Txt color="muted" style={styles.wideResult}>
          {resultLine(game)}
        </Txt>
      </View>
      <GameStandings game={game} />
      <GameGraph game={game} wide />
      <Txt variant="section">Your answers</Txt>
      <GameAnswers game={game} wide />
    </View>
  );
}

// ---- shared ----

/** A saved game in the list: date, my total, place, the others' names. Whole card tappable. */
function GameCard({
  game,
  selected,
  onPress,
}: {
  game: GameSummary;
  selected?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dateLabel(game.ended_at)}, ${placeLine(game)}, ${game.my_total} points, ${othersLine(game)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: selected ? colors.soft : colors.card,
          borderColor: selected ? colors.accent : colors.line,
        },
        pressed ? { opacity: 0.85 } : null,
      ]}
    >
      <View style={styles.cardTop}>
        <Txt variant="label" color="muted">
          {dateLabel(game.ended_at)}
        </Txt>
        <Txt variant="title" weight="semibold" numbers>
          {game.my_total}
        </Txt>
      </View>
      <Txt variant="body">{placeLine(game)}</Txt>
      <Txt variant="label" color="muted" numberOfLines={1}>
        {othersLine(game)}
      </Txt>
    </Pressable>
  );
}

/** Loading / error (Try again) / not found / empty, else the content. */
function Loaded<T>({
  load,
  retry,
  onHome,
  onList,
  children,
}: {
  load: Load<T>;
  retry: () => void;
  onHome: () => void;
  /** "See your games" when a game isn't in your history. */
  onList: () => void;
  children: (value: T) => ReactNode;
}) {
  if (load.kind === "loading") {
    return (
      <Txt variant="small" color="muted">
        {TEXT.loading}
      </Txt>
    );
  }
  if (load.kind === "error") {
    return (
      <Message text={TEXT.error}>
        <Button kind="secondary" label="Try again" onPress={retry} />
      </Message>
    );
  }
  if (load.kind === "missing") {
    return (
      <Message text={TEXT.missing}>
        <Button kind="secondary" label="See your games" onPress={onList} />
      </Message>
    );
  }
  if (Array.isArray(load.value) && load.value.length === 0) {
    return (
      <Message text={TEXT.empty}>
        <Button label="Back to home" onPress={onHome} />
      </Message>
    );
  }
  return <>{children(load.value)}</>;
}

function Message({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <View style={styles.message}>
      <Txt variant="body" color="muted">
        {text}
      </Txt>
      {children ? <View style={styles.messageAction}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 16 },
  list: { gap: 12 },
  tabs: { marginTop: 16, marginBottom: 20 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 4 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  wideBody: { marginTop: 32 },
  wideColumns: { flexDirection: "row", alignItems: "flex-start", gap: 40 },
  wideList: { width: 340, flexShrink: 0 },
  wideDetail: { flex: 1, minWidth: 0 },
  wideGame: { gap: 24 },
  wideResult: { marginTop: 4 },
  message: { maxWidth: 460 },
  messageAction: { marginTop: 20, alignSelf: "flex-start", minWidth: 200 },
});
