import { RULES } from "../logic/rules-content";
import { DocPage } from "./DocPage";

/** Rules (docs/DESIGN.md Screens 9): every rule a player needs, from docs/SPEC.md. */
export function Rules() {
  return <DocPage title="Rules" sections={RULES} />;
}
