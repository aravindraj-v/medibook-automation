import type { Page } from "@playwright/test";
import { BasePage } from "../core/BasePage.ts";
import { tid } from "../core/test-ids.generated.ts";
import type { Ref } from "../core/Ref.ts";

const IDS = {
  success: tid("toast-success"),
  error: tid("toast-error"),
  warning: tid("toast-warning"),
  info: tid("toast-info"),
} as const;

/** The toasts of the app (SCR-00). */
export class Toast extends BasePage<typeof IDS> {
  constructor(page: Page) {
    super(page, IDS);
  }

  /** The success toast, for an assertion. */
  success(): Ref {
    return this.ref("success");
  }

  /** The error toast, for an assertion. */
  error(): Ref {
    return this.ref("error");
  }

  /** The text of the success toast. */
  readSuccess(): Promise<string> {
    return this.getText("success");
  }
}
