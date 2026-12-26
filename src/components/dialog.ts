import type { Page } from "@playwright/test";
import { BasePage } from "../core/BasePage.ts";
import { tid, type TestId } from "../core/test-ids.generated.ts";
import type { Ref } from "../core/Ref.ts";

const SHARED = { primary: tid("btn-dialog-primary"), secondary: tid("btn-dialog-secondary") } as const;
type Ids = typeof SHARED & { root: TestId };

/** A dialog of the app (SCR-00): its root element and the shared primary and secondary buttons. */
export class Dialog extends BasePage<Ids> {
  constructor(page: Page, root: TestId) {
    super(page, { ...SHARED, root });
  }

  /** The dialog itself, for an assertion. */
  rootRef(): Ref {
    return this.ref("root");
  }

  /** The primary button, for an assertion. */
  primaryRef(): Ref {
    return this.ref("primary");
  }

  /** The secondary button, for an assertion. */
  secondaryRef(): Ref {
    return this.ref("secondary");
  }

  /** Waits until the dialog is visible. */
  async waitUntilOpen(): Promise<void> {
    await this.waitForVisible("root");
  }

  /** Clicks the primary button and returns the HTTP status of the request it sends (method, path pattern). */
  async confirmAndGetStatus(method: string, path: RegExp): Promise<number> {
    return this.clickAndGetStatus(this.page.getByTestId(tid("btn-dialog-primary")), method, path);
  }

  /** Clicks the secondary button. */
  async dismiss(): Promise<void> {
    await this.click("secondary");
  }
}
