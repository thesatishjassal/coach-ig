import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  { rules: { "no-undef": "error", "no-unused-vars": "warn", "prefer-const": "error" } },
  globalIgnores([".next/**", "node_modules/**", "public/**"]),
]);
