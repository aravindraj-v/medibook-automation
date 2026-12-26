// The fixtures every generated spec uses (the only module a spec imports `test` from).
//   api          the domain services over one session, already reset and signed in as the `user` option
//   pages        the page objects, built on first use
//   assertions   the only way to assert
//   signedInAs   gives the BROWSER the API session of a user (the password is never typed into the login form)
//   user, resetBefore   options: test.use({ user: USERS.FRONT_DESK_2 }) / test.use({ resetBefore: false })
// After each test the data AND the clock are reset (POST /test/reset restores both).
import { test as base } from "@playwright/test";
import { Services } from "../api/services/index.ts";
import { Assertions } from "../core/Assertions.ts";
import { loadConfig, type MediBookConfig } from "../core/config.ts";
import { DEFAULT_USER, type UserName } from "../constants/users.ts";
import { Pages } from "./pages.ts";

interface Options {
  /** The user the API signs in as. */
  user: UserName;
  /** Call POST /test/reset before the test. Default true. */
  resetBefore: boolean;
}
interface Fixtures {
  config: MediBookConfig;
  api: Services;
  pages: Pages;
  assertions: Assertions;
  /** Gives the browser the API session of this user (default: the `user` option). Call it after the last clock change. */
  signedInAs: (user?: UserName) => Promise<void>;
  /** Adds the case id (from the test title) to the report as an annotation. */
  caseInfo: void;
}

export const test = base.extend<Options & Fixtures>({
  user: [DEFAULT_USER, { option: true }],
  resetBefore: [true, { option: true }],
  // eslint-disable-next-line no-empty-pattern
  config: async ({}, use) => {
    await use(loadConfig());
  },
  baseURL: async ({ config }, use) => {
    await use(config.baseUrl);
  },
  caseInfo: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, testInfo) => {
      const id = /^(TC-[A-Z0-9]+-\d+-\d+)/.exec(testInfo.title)?.[1];
      if (id) testInfo.annotations.push({ type: "case", description: id });
      await use();
    },
    { auto: true },
  ],
  pages: async ({ page }, use) => {
    await use(new Pages(page));
  },
  assertions: async ({ page }, use) => {
    await use(new Assertions(page));
  },
  api: async ({ config, user, resetBefore }, use) => {
    const api = new Services(config);
    if (resetBefore) await api.testControl.reset();
    await api.auth.login(user);
    try {
      await use(api);
    } finally {
      // Always leave the server with the seed data and the default clock (a reset restores both).
      await new Services(config).testControl.reset();
    }
  },
  signedInAs: async ({ api, context, config, user }, use) => {
    await use(async (who) => {
      if (who && who !== api.auth.user) await api.auth.login(who);
      const value = api.auth.sessionCookie();
      if (!value) throw new Error(`No API session to give the browser (user ${who ?? user}): the API login did not run.`);
      await context.addCookies([{ name: "medibook_sid", value, url: config.baseUrl }]);
    });
  },
});
