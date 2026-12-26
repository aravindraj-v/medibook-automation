import type { Page } from "@playwright/test";
import { BasePage } from "../core/BasePage.ts";
import { tid } from "../core/test-ids.generated.ts";
import { ROUTES } from "../constants/routes.ts";
import type { Ref } from "../core/Ref.ts";

const IDS = {
  form: tid("login-form"),
  username: tid("input-username"),
  password: tid("input-password"),
  submit: tid("btn-login"),
  error: tid("login-error"),
  headerUser: tid("header-username"),
} as const;

/** SCR-01, the login screen. Only the login-screen test types a password here. */
export class LoginPage extends BasePage<typeof IDS> {
  constructor(page: Page) {
    super(page, IDS);
  }

  /** Opens the login screen and waits for its form. */
  async open(): Promise<void> {
    await this.goto(ROUTES.LOGIN);
    await this.waitForVisible("form");
  }

  /** Fills the form and presses the button. Only the login-screen test may use this: the password would be in the trace. */
  async submitCredentials(username: string, password: string): Promise<void> {
    await this.fill("username", username);
    await this.fill("password", password);
    await this.click("submit");
  }

  /** Signs in through the form and waits for the header. Only the login-screen test may use this. */
  async signIn(username: string, password: string): Promise<void> {
    await this.submitCredentials(username, password);
    await this.waitForVisible("headerUser");
  }

  /** The signed-in user's name in the header, for an assertion. */
  headerUserRef(): Ref {
    return this.ref("headerUser");
  }

  /** The login error, for an assertion. */
  errorRef(): Ref {
    return this.ref("error");
  }
}
