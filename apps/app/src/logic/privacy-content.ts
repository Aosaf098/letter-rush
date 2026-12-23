import type { RulesSection } from "./rules-content";

export const PRIVACY_CONTACT = "aosafibad10@gmail.com";
export const PRIVACY_UPDATED = "23 December 2026";

/** The privacy policy (docs/DESIGN.md Screens 13), in short plain sections. */
export const PRIVACY: RulesSection[] = [
  {
    title: "About Letter Rush",
    lines: [
      `Last updated: ${PRIVACY_UPDATED}.`,
      "Letter Rush is a free word game to play with friends. It has no ads and no tracking, and we never sell your data.",
    ],
  },
  {
    title: "If you play as a guest",
    lines: [
      "Nothing about you is saved on our servers after the game.",
      "Your device keeps a random player ID, your nickname and your settings, so you can rejoin a game and skip setup next time.",
      "While you play, the game server keeps your nickname and answers in memory to run the game. They are gone soon after the game ends.",
    ],
  },
  {
    title: "If you sign in with Google",
    lines: [
      "We receive your name and email address from Google. We use them only to sign you in and to show your name in the app.",
      "We save the games you finish: the date, the players' nicknames, the final standings, your score and your answers.",
      "Only you can see your saved games. We never send you marketing emails.",
    ],
  },
  {
    title: "Who handles your data",
    lines: [
      "Supabase stores accounts and saved games.",
      "Render runs the game server, and Vercel hosts the website.",
      "Google handles Google sign-in.",
      "These services may keep short technical logs, such as IP addresses, to run and protect their systems.",
    ],
  },
  {
    title: "Deleting your data",
    lines: [
      "Signed in: open Settings and choose Delete account and history. Your account and all your saved games are deleted at once and can't be recovered.",
      "Guests: clear this site's data in your browser, or remove the app.",
    ],
  },
  {
    title: "Cookies and storage",
    lines: [
      "We don't use tracking cookies. The website keeps your sign-in and settings in your browser's storage.",
    ],
  },
  {
    title: "Questions",
    lines: [
      `Email ${PRIVACY_CONTACT} with any question or request about your data.`,
      "If this policy changes, the date at the top changes too.",
    ],
  },
];
