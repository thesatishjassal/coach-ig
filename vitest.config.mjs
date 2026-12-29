import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = (path) => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

/** *.test.js run in Node, *.test.jsx in a pretend browser. tests/ needs the finished build, see package.json. */
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: [
      { find: "server-only", replacement: src("test/server-only.js") },
      { find: /^@\//, replacement: src("") },
    ],
  },
  test: {
    /* only there to stop a test that hangs: a busy build machine can be ten times slower than yours */
    testTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: { name: "code", environment: "node", include: ["src/**/*.test.js"] },
      },
      {
        extends: true,
        test: {
          name: "components",
          environment: "jsdom",
          include: ["src/**/*.test.jsx"],
          setupFiles: [src("test/browser.js")],
        },
      },
      {
        extends: true,
        test: { name: "app", environment: "node", include: ["tests/**/*.test.js"] },
      },
    ],
  },
});
