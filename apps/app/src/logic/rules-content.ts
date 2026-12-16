import {
  CATEGORIES,
  CATEGORIES_PER_GAME,
  MIN_LETTERS_FOR_TYPO_HELP,
  POINTS_PER_ANSWER,
  ROUND_COUNT_OPTIONS,
  TIMER_SECONDS_OPTIONS,
} from "@letter-rush/game-core";
import {
  COUNTDOWN_SECONDS,
  HOST_FALLBACK_SECONDS,
  HOST_HANDOVER_SECONDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "@letter-rush/protocol";
import { CATEGORY_LABEL } from "./wording";

export type RulesSection = { title: string; lines: string[] };

/** "45 seconds", "1 minute", "1 minute 30 seconds". */
export function timerLabel(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const parts = [
    minutes > 0 ? `${minutes} minute${minutes === 1 ? "" : "s"}` : "",
    rest > 0 ? `${rest} seconds` : "",
  ];
  return parts.filter(Boolean).join(" ");
}

function joinOr(items: readonly (string | number)[]): string {
  const words = items.map(String);
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;
}

function joinAndAll(items: readonly string[]): string {
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

const PERFECT = POINTS_PER_ANSWER * CATEGORIES_PER_GAME;

/**
 * The Rules page: every rule a player needs, in plain sentences, from docs/SPEC.md. Numbers
 * come from the game's own settings so the page can't drift from the game.
 */
export const RULES: readonly RulesSection[] = [
  {
    title: "The game",
    lines: [
      `A game is played in a room of ${MIN_PLAYERS} to ${MAX_PLAYERS} players. The host creates the room and shares its code.`,
      "Each round a random letter is picked. Everyone writes one answer for each category, starting with that letter.",
      "Q, X and Z are never picked, and no letter comes up twice in a game.",
      `The host chooses ${joinOr(ROUND_COUNT_OPTIONS)} rounds, a timer of ${joinOr(TIMER_SECONDS_OPTIONS.map(timerLabel))}, the spelling mode and the categories.`,
    ],
  },
  {
    title: "Categories",
    lines: [
      `The host picks ${CATEGORIES_PER_GAME} of the ${CATEGORIES.length} categories: ${joinAndAll(CATEGORIES.map((c) => CATEGORY_LABEL[c]))}. They stay the same for the whole game.`,
    ],
  },
  {
    title: "Valid answers",
    lines: [
      'Every answer must start with the round\'s letter. A leading "The" is ignored: "The Netherlands" is an N answer.',
      'Name: any first name counts, even one that isn\'t on our list: "Aosaf" and "Namir" score.',
      "A name can only have letters, spaces, hyphens and apostrophes. It needs at least 2 letters and a vowel, and no long runs of one letter or of consonants.",
      'A word from the other categories isn\'t a name unless it\'s also a first name: "Mango" is not a name, "Rose" and "Jordan" are.',
      'Country: official names only. "Netherlands" counts, "Holland" doesn\'t; "Myanmar" counts, "Burma" doesn\'t. Initials like "USA" and "UK" don\'t count. Palestine counts; Israel doesn\'t.',
      'Flower and Fruit: any common English name. Fruits cooked as vegetables ("Tomato", "Eggplant") and nuts count. Varieties like "Granny Smith" don\'t.',
      'Animal: any common English name, including well-known extinct animals like "Dodo". Breeds like "Labrador" and mythical creatures don\'t count.',
    ],
  },
  {
    title: "How answers are compared",
    lines: [
      'Capital letters, extra spaces, accents, hyphens, apostrophes and full stops are ignored: "Côte d\'Ivoire" and "cote divoire" are the same answer.',
    ],
  },
  {
    title: "Spelling",
    lines: [
      "Strict: answers must be spelled exactly right.",
      'Lenient: one missing, extra, wrong or swapped letter is forgiven, and repeated letters are ignored. "Pinapple" is read as Pineapple, and "Nicaraguaaaa" as Nicaragua.',
      `Answers shorter than ${MIN_LETTERS_FOR_TYPO_HELP} letters must be spelled exactly right in both modes: "Fig" and "Cat" score, "Apl" doesn't.`,
      'An answer one letter away from two different words is too unclear and doesn\'t count. A real word from another list is never read as a typo: "Chile" is not read as "Chili".',
      'Names are never corrected: "Aosaf" and "Asaf" are different names.',
    ],
  },
  {
    title: "Scoring",
    lines: [
      `A valid answer that nobody else wrote scores ${POINTS_PER_ANSWER} points. ${CATEGORIES_PER_GAME} of them make a perfect round: ${PERFECT} points.`,
      "If two or more players write the same answer, none of them scores it. In Lenient mode a corrected answer counts as the word it was read as.",
      'The same word can score in two categories, like "Rose" as a Name and as a Flower.',
    ],
  },
  {
    title: "Finishing a round",
    lines: [
      "Press Done when every answer is filled in. It locks your answers.",
      `The first Done gives everyone else ${COUNTDOWN_SECONDS} more seconds. The round ends when that countdown or the timer runs out, or when everyone has pressed Done.`,
    ],
  },
  {
    title: "Between rounds",
    lines: [
      "After each round everyone sees the results. The host starts the next round when everyone is ready, and after the last round shows the final scores.",
      `If the host hasn't pressed it after ${HOST_FALLBACK_SECONDS} seconds, any player can.`,
    ],
  },
  {
    title: "Leaving and rejoining",
    lines: [
      "If you lose connection, your seat is kept and you can rejoin the game. Rounds you miss score 0.",
      "If you pressed Done before you dropped, your answers for that round still count.",
      `If the host is gone for ${HOST_HANDOVER_SECONDS} seconds, the earliest-joined player who is still connected takes over as host. If nobody is connected then, the next player to reconnect does.`,
      "If the host leaves during the game, the earliest-joined player who is still connected takes over at once.",
    ],
  },
  {
    title: "Winning",
    lines: [
      `The most points after the last round wins. A tie goes to the player with more ${PERFECT}-point rounds, then 30-point, then 20-point rounds. Players still tied share the win.`,
    ],
  },
];
