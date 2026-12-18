import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([".refs/", ".spec-docs/", "out/"]),
  {
    files: ["**/*.{js,cjs,mjs,ts}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
]);
