import type { Page } from "@playwright/test";
import { Dialog } from "../components/dialog.ts";
import { BasePage } from "../core/BasePage.ts";
import { tid } from "../core/test-ids.generated.ts";
import type { Ref } from "../core/Ref.ts";

const IDS = { note: tid("input-note"), noteError: tid("error-note"), dialogRoot: tid("dialog-complete") } as const;

/** SCR-06, the Complete dialog of the appointments list. */
export class CompleteDialog extends BasePage<typeof IDS> {
  private readonly dialog: Dialog;

  constructor(page: Page) {
    super(page, IDS);
    this.dialog = new Dialog(page, IDS.dialogRoot);
  }

  /** The dialog, for an assertion. */
  rootRef(): Ref {
    return this.dialog.rootRef();
  }

  /** The completion note field, for an assertion. */
  noteRef(): Ref {
    return this.ref("note");
  }

  /** The error under the note field, for an assertion. */
  noteErrorRef(): Ref {
    return this.ref("noteError");
  }

  /** The dialog's secondary (cancel) button, for an assertion. */
  cancelButtonRef(): Ref {
    return this.dialog.secondaryRef();
  }

  /** The dialog's primary (submit) button, for an assertion. */
  submitButtonRef(): Ref {
    return this.dialog.primaryRef();
  }

  /** Types the completion note. */
  async enterNote(text: string): Promise<void> {
    await this.fill("note", text);
  }

  /** Clicks "Mark completed" and returns the HTTP status of the complete request. */
  async submit(): Promise<number> {
    return this.dialog.confirmAndGetStatus("PATCH", /\/appointments\/\d+\/complete$/);
  }

  /** Closes the dialog with its cancel button. */
  async cancel(): Promise<void> {
    await this.dialog.dismiss();
  }
}
