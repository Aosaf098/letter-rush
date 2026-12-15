import { defineConfig } from "vitest/config";

// Only plain TypeScript (logic, state, models) is unit-tested; screens are checked by running them.
export default defineConfig({
  test: {
    name: "app",
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
