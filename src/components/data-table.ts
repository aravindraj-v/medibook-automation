import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../core/BasePage.ts";
import { tid, tidPrefix } from "../core/test-ids.generated.ts";

const IDS = { table: tid("appointments-table") } as const;
const ROW_PREFIX = tidPrefix("appt-row-");

/** The rows of a data table. A row is found by texts it contains, never by position. */
export class DataTable extends BasePage<typeof IDS> {
  constructor(page: Page) {
    super(page, IDS);
  }

  /** Waits until the table is visible. */
  async waitUntilShown(): Promise<void> {
    await this.waitForVisible("table");
  }

  /** The row that contains every one of the texts. */
  rowWith(...texts: string[]): Locator {
    let rows = this.page.locator(`[data-testid^="${ROW_PREFIX}"]`);
    for (const t of texts) rows = rows.filter({ hasText: t });
    return rows;
  }
}
