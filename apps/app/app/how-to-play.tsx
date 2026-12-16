import { Redirect } from "expo-router";

/** The old How to play link now opens the Rules page. */
export default function HowToPlayRedirect() {
  return <Redirect href="/rules" />;
}
