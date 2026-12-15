/** Every category the host can choose from. A game uses CATEGORIES_PER_GAME of them. */
export const CATEGORIES = ["name", "country", "flower", "fruit", "animal"] as const;

export type Category = (typeof CATEGORIES)[number];

/** How many categories the host picks for a game. */
export const CATEGORIES_PER_GAME = 4;
