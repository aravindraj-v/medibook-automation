# MediBook automation (Playwright)

**This repository is public: no secrets are stored here; CI runs only with repository secrets; never commit traces or reports.**

This repository holds the Playwright framework and the generated test scripts for MediBook. The scripts are
written by QuorumQA, approved by a person there, and arrive here as pull requests. QuorumQA never merges and
never writes to `main`: review and merge on GitHub.

## What is here

| Folder or file | What it is |
|---|---|
| `specs/` | One spec per approved test case (`TC-...spec.ts`). Starts empty. |
| `src/pages/`, `src/components/` | Page objects and small components (the only place for selectors). |
| `src/data/`, `src/constants/` | Test data and constants. |
| `src/api/` | The API services and builders used for setup. |
| `src/core/`, `src/fixtures/`, `src/utils/` | The framework core. Do not edit by hand: it must stay identical to QuorumQA's. |
| `FRAMEWORK.md`, `framework-rules.md` | The layers and the rules (F1-F17). |
| `FRAMEWORK_HASH` | One hash over the framework core. CI refuses a run when it does not match. |
| `.github/workflows/playwright.yml` | The CI workflow. |

## CI

The workflow runs on pull requests that touch `specs/`, `src/` or the package files, and by hand
(`workflow_dispatch`). One run at a time across all pull requests (the MediBook server holds one database and one
clock). It needs repository **secrets** (names only here): `MEDIBOOK_BASE_URL`, `MEDIBOOK_API_URL`,
`MEDIBOOK_USERNAME`, `MEDIBOOK_PASSWORD`, `QUORUMQA_API_URL`, `QUORUMQA_API_KEY`, and the repository
**variable** `MEDIBOOK_ALLOWED_HOST`. A pull request from a fork gets no secrets, so the workflow ends green with
"skipped".

QuorumQA and MediBook sleep when idle (free hosting), so the first run after a long quiet can take several minutes:
the workflow waits for MediBook and wakes QuorumQA (each up to 3 minutes) and tries the report up to 4 times. If the
report still did not arrive, press **Refresh from GitHub** on the script in QuorumQA, or re-run the failed jobs here.

Because the repository is public, every log line is world-readable: the workflow masks the MediBook addresses,
prints no host name, uploads no traces, screenshots or reports, and posts only a short scrubbed result to
QuorumQA.

## Commands

```
npm ci
npx playwright install chromium
npm run check          # hash, typecheck, lint, locators, pages
npm run run-spec -- specs/<file>.spec.ts   # needs MEDIBOOK_BASE_URL and the passwords in your environment
```

Never put a password, token or e-mail address in a file. Use `example.com` for addresses.
