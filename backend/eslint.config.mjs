
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules", "coverage"] },

  {
    files: ["**/*.{js,ts}"],

    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
    ],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.node,
    },

    rules: {
      // typescript-eslint za TS izklopi no-unreachable, zato ga vklopimo izrecno.
      "no-unreachable": "error",
      "@typescript-eslint/no-unused-vars": "error",
      complexity: ["error", 20],
    },
  }
);
