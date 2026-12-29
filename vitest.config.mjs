import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = (path) => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: "server-only", replacement: src("test/server-only.js") },
      { find: /^@\//, replacement: src("") },
    ],
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.js"],
  },
});
