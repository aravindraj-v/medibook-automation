import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../core/BasePage.ts";
import { tid } from "../core/test-ids.generated.ts";
import type { Ref } from "../core/Ref.ts";

const IDS = {
  menu: tid("row-actions-menu"),
  reschedule: tid("action-reschedule"),
  cancel: tid("action-cancel"),
  complete: tid("action-complete"),
  close: tid("action-close"),
  history: tid("action-history"),
} as const;
export type RowAction = "reschedule" | "cancel" | "complete" | "close" | "history";

/** The row actions menu of the appointments list (SCR-04). It is opened from a row's own button. */
export class ActionsMenu extends BasePage<typeof IDS> {
  constructor(page: Page) {
    super(page, IDS);
  }

  /** One action of the open menu, for an assertion. */
  actionRef(name: RowAction): Ref {
    return this.ref(name);
  }

  /** Clicks an action of the open menu. */
  async choose(name: RowAction): Promise<void> {
    await this.click(name);
  }

  /** Waits for the menu opened by this trigger. */
  async openFrom(trigger: Locator): Promise<void> {
    await this.clickLocator(trigger, "the row actions button");
    await this.waitForVisible("menu");
  }
}
