import js from "@eslint/js";
import playwright from "eslint-plugin-playwright";
import tseslint from "typescript-eslint";

// The framework rules as lint (FRAMEWORK.md, framework-rules.md). The backend's spec_lint.py enforces the same
// boundaries without Node; tests-foundation/conformance/ holds the shared bad fixtures both must catch.

// No hard waits anywhere in this package. Wait on a visible result or on a response instead.
export const noHardWaits = [
  {
    selector: "CallExpression[callee.property.name='waitForTimeout']",
    message: "No hard waits: assert on a visible result or wait for a response instead of page.waitForTimeout.",
  },
  {
    selector: "CallExpression[callee.name='setTimeout']",
    message: "No hard waits: do not use setTimeout in specs, page objects or fixtures.",
  },
  {
    selector: "CallExpression[callee.property.name='setTimeout'][callee.object.name='globalThis']",
    message: "No hard waits: do not use setTimeout in specs, page objects or fixtures.",
  },
  {
    selector: "CallExpression[callee.name='sleep']",
    message: "No hard waits: do not sleep.",
  },
  {
    selector: "CallExpression[callee.property.name='waitForLoadState'][arguments.0.value='networkidle']",
    message: "No hard waits: networkidle is a guess. Wait for a visible result.",
  },
];

// A spec may import ONLY these (any import path that does not match is refused).
const SPEC_ALLOWED_REGEX = "^(?!(\\.\\./)+src/(fixtures/index|data/[a-z0-9-]+\\.data|constants/[a-z0-9-]+|api/types)\\.ts$).*$";

const EXPECT_ONLY_IN_ASSERTIONS = {
  paths: [
    {
      name: "@playwright/test",
      importNames: ["expect"],
      message: "Never import expect: assert through the Assertions methods (src/core/Assertions.ts is the only module that does).",
    },
  ],
};

const specSyntax = [
  ...noHardWaits,
  { selector: "Identifier[name='page']", message: "A spec never uses `page`: call a page object method." },
  { selector: "Identifier[name='expect']", message: "A spec never calls expect: use an Assertions method." },
  { selector: "MemberExpression[property.name='http']", message: "A spec never uses the HTTP wrapper: call a domain service (api.patients, api.appointments ...)." },
  { selector: "CallExpression[callee.name='fetch']", message: "A spec never calls fetch: use an API service." },
  {
    selector: "CallExpression[callee.property.name=/^(locator|getByTestId|getByRole|getByText|getByLabel|getByPlaceholder|getByAltText|getByTitle)$/]",
    message: "A spec holds no selectors or locators: a page object owns them.",
  },
  { selector: "IfStatement", message: "No conditionals in a spec: a test is a straight line." },
  { selector: "ConditionalExpression", message: "No conditionals in a spec: a test is a straight line." },
  { selector: "SwitchStatement", message: "No conditionals in a spec: a test is a straight line." },
  { selector: "ForStatement,ForInStatement,ForOfStatement,WhileStatement,DoWhileStatement", message: "No loops in a spec: a loop can hide a failure." },
  { selector: "NewExpression", message: "A spec never constructs objects: use the fixtures (pages.get(PageClass) for a page it was given)." },
  { selector: "TryStatement", message: "No try/catch in a spec: a failure is a finding, never swallowed." },
  { selector: "CallExpression[callee.property.name='retry']", message: "No retries: a failure is a finding." },
];

const restrict = (...patterns) => ({
  "no-restricted-imports": ["error", { ...EXPECT_ONLY_IN_ASSERTIONS, patterns }],
});

export default tseslint.config(
  { ignores: ["node_modules/**", "test-results/**", "playwright-report/**", ".scratch/**", "tests-foundation/conformance/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts"],
    rules: {
      "no-restricted-syntax": ["error", ...noHardWaits],
      ...restrict(),
    },
  },
  // the one module that may import expect
  { files: ["src/core/Assertions.ts", "tests-foundation/**/*.ts", "scripts/**/*.ts"], rules: { "no-restricted-imports": "off" } },

  // ---- specs: only fixtures, data, constants and types; no page, expect, selectors, fetch, logic
  {
    files: ["specs/**/*.ts", "tests-foundation/reference/**/*.ts", "tests-foundation/failing-sample/**/*.ts"],
    plugins: { playwright },
    rules: {
      ...playwright.configs["flat/recommended"].rules,
      "playwright/no-wait-for-timeout": "error",
      "playwright/no-focused-test": "error",
      "playwright/no-skipped-test": "error",
      "playwright/no-conditional-in-test": "error",
      "playwright/no-conditional-expect": "error",
      "playwright/valid-title": "off", // our step names start with "Step N:" on purpose
      "playwright/expect-expect": "off", // the assertions are Assertions methods, which this rule cannot see
      "playwright/no-standalone-expect": "off",
      "no-restricted-syntax": ["error", ...specSyntax],
      "no-restricted-imports": [
        "error",
        {
          ...EXPECT_ONLY_IN_ASSERTIONS,
          patterns: [{ regex: SPEC_ALLOWED_REGEX, message: "A spec imports only from src/fixtures, src/data, src/constants and src/api/types." }],
        },
      ],
    },
  },

  // ---- import boundaries between the folders of src/
  {
    files: ["src/core/**/*.ts"],
    rules: restrict({ group: ["**/pages/**", "**/components/**", "**/data/**", "**/fixtures/**", "**/api/**", "**/specs/**"], message: "core depends only on constants and utils." }),
  },
  {
    files: ["src/core/Assertions.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["src/components/**/*.ts"],
    rules: restrict({ group: ["**/pages/**", "**/data/**", "**/fixtures/**", "**/api/**", "**/specs/**"], message: "components depend only on core, constants and utils." }),
  },
  {
    files: ["src/pages/**/*.ts"],
    rules: restrict({ group: ["**/data/**", "**/fixtures/**", "**/api/**", "**/specs/**"], message: "page objects depend only on core, components, constants and utils (never on data, the API or fixtures)." }),
  },
  {
    files: ["src/api/**/*.ts"],
    rules: restrict({ group: ["**/pages/**", "**/components/**", "**/data/**", "**/fixtures/**", "**/specs/**"], message: "the API layer depends only on core, constants and utils." }),
  },
  {
    files: ["src/data/**/*.ts"],
    rules: restrict({ group: ["**/pages/**", "**/components/**", "**/fixtures/**", "**/core/**", "**/api/services/**", "**/api/ApiService.ts", "**/specs/**"], message: "data depends only on ApiBuilder, api types, constants and utils." }),
  },
  {
    files: ["src/constants/**/*.ts"],
    rules: restrict({ group: ["**/pages/**", "**/components/**", "**/data/**", "**/fixtures/**", "**/core/**", "**/api/services/**", "**/api/Api*.ts", "**/specs/**", "**/utils/**"], message: "constants hold values only: they may import only ./enums and the api types (types only)." }),
  },
  {
    files: ["src/utils/**/*.ts"],
    rules: restrict({ group: ["**/pages/**", "**/components/**", "**/data/**", "**/fixtures/**", "**/api/**", "**/core/**", "**/specs/**"], message: "utils are plain helpers: they import nothing from the framework." }),
  },
);
