module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2022: true,
    jest: true,
  },
  extends: [
    "next/core-web-vitals",
    "next/typescript",
    "plugin:jest/recommended",
  ],
  plugins: ["jest"],
  rules: {
    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-unused-vars": [
      "warn",
      {
        argsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
      },
    ],
    "react/no-unescaped-entities": "off",
    "@next/next/no-html-link-for-pages": "off",
    "prefer-const": "warn",
  },
  ignorePatterns: [".next/", "node_modules/", "public/", "artifacts/"],

  overrides: [
    {
      files: [
        "__tests__/**/*.ts",
        "__tests__/**/*.tsx",
        "tests/**/*.ts",
        "tests/**/*.tsx",
      ],
      env: {
        jest: true,
      },
    },
    {
      // Outsource components are third-party generated code — relax rules
      files: ["**/outsource/**/*.{ts,tsx}"],
      rules: {
        "@typescript-eslint/no-unused-vars": "off",
        "@typescript-eslint/no-explicit-any": "off",
        "react-hooks/exhaustive-deps": "off",
        "prefer-const": "off",
      },
    },
    {
      // Page and component files — keep exhaustive-deps as warning only
      files: ["pages/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
      rules: {
        "react-hooks/exhaustive-deps": "warn",
      },
    },
  ],
};
