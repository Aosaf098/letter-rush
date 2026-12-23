import { PRIVACY } from "../logic/privacy-content";
import { DocPage } from "./DocPage";

/** Privacy policy (docs/DESIGN.md Screens 13), also linked from Google's sign-in screen. */
export function Privacy() {
  return <DocPage title="Privacy policy" sections={PRIVACY} />;
}
