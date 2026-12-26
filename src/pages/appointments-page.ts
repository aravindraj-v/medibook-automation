import type { Page } from "@playwright/test";
import { ActionsMenu, type RowAction } from "../components/actions-menu.ts";
import { DataTable } from "../components/data-table.ts";
import { BasePage } from "../core/BasePage.ts";
import { tid } from "../core/test-ids.generated.ts";
import type { Ref } from "../core/Ref.ts";
import { appointmentsOn } from "../constants/routes.ts";

const IDS = { status: tid("appt-status"), rowActions: tid("btn-row-actions"), headerUser: tid("header-username") } as const;

/** SCR-04, the appointments list. A row is found by the patient's full name and the start time (HH:mm). */
export class AppointmentsPage extends BasePage<typeof IDS> {
  private readonly table: DataTable;
  private readonly menu: ActionsMenu;

  constructor(page: Page) {
    super(page, IDS);
    this.table = new DataTable(page);
    this.menu = new ActionsMenu(page);
  }

  /** Opens the list for one day (YYYY-MM-DD) and waits for the table. */
  async openDay(date: string): Promise<void> {
    await this.goto(appointmentsOn(date));
    await this.table.waitUntilShown();
  }

  /** The status text of a row, for an assertion. */
  statusRef(patientFullName: string, startHHmm: string): Ref {
    const row = this.table.rowWith(patientFullName, startHHmm);
    return this.refOf(this.within(row, "status"), "status");
  }

  /** The whole row, for an assertion on its text. */
  rowRef(patientFullName: string, startHHmm: string): Ref {
    return this.refOf(this.table.rowWith(patientFullName, startHHmm), "row");
  }

  /** Opens the actions menu of a row. */
  async openActions(patientFullName: string, startHHmm: string): Promise<void> {
    const row = this.table.rowWith(patientFullName, startHHmm);
    await this.menu.openFrom(this.within(row, "rowActions"));
  }

  /** One action of the open menu, for an assertion. */
  actionRef(name: RowAction): Ref {
    return this.menu.actionRef(name);
  }

  /** Clicks one action of the open menu. */
  async chooseAction(name: RowAction): Promise<void> {
    await this.menu.choose(name);
  }

  /** The signed-in user's name in the header, for an assertion. */
  headerUserRef(): Ref {
    return this.ref("headerUser");
  }
}
