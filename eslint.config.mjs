//npx eslint . --ext .js,.jsx,.ts,.tsx
import reactPlugin from "eslint-plugin-react";
import tsParser from "@typescript-eslint/parser";

export default [
  {
    // Scans all JavaScript and TypeScript files
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      react: reactPlugin,
    },
    rules: {
      // Specifically catches comments like <View>// comment</View>
      "react/jsx-no-comment-textnodes": "error",
    },
  },
];
