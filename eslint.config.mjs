import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      "no-undef": "error",
      "no-unused-vars": "warn",
      "prefer-const": "error",
      /* useApi lists what its call depends on, like useEffect does */
      "react-hooks/exhaustive-deps": ["warn", { additionalHooks: "(useApi)" }],
    },
  },
  {
    files: ["src/components/**", "src/lib/**"],
    ignores: ["**/*.test.*"],
    rules: {
      /* every call to a server is in src/api, so there's one list of them */
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Add the call to src/api/index.js and use it from there." },
      ],
    },
  },
  globalIgnores([".next/**", "node_modules/**", "public/**"]),
]);
