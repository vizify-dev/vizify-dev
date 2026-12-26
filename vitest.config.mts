import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(
        new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    // Library tests run in Node; component tests opt into a DOM with "// @vitest-environment jsdom".
    environment: "node",
    testTimeout: 30_000,
    maxWorkers: 8,
    minWorkers: 1,
    setupFiles: ["./vitest.setup.ts"],
    exclude: [...configDefaults.exclude, "tests/e2e/**"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx,js,jsx,mjs,cjs}"],
      exclude: [
        "**/*.generated.txt",
        "**/*.runtime.generated.txt",
        "**/*.html",
        "**/*.css",
        "**/*.scss",
      ],
      reporter: ["text-summary", "lcov"],
    },
  },
});
