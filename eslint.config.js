import javascript from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import typescript from "typescript-eslint";

export default typescript.config(
  { ignores: ["dist", "android"] },
  javascript.configs.recommended,
  ...typescript.configs.recommended,
  reactHooks.configs.flat["recommended-latest"],
  { languageOptions: { globals: { ...globals.browser } } },
  { files: ["scripts/**", "data/**", "*.config.*"], languageOptions: { globals: { ...globals.node } } },
);
