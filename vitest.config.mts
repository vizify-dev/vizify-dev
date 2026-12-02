import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    // Library tests run in Node; component tests opt into a DOM with "// @vitest-environment jsdom".
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    coverage: { provider: "v8", include: ["src/**"], reporter: ["text-summary", "lcov"] },
  },
});
