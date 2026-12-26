// The ONLY module that imports `expect`. Specs and page objects assert through these methods, each with a
// plain message that is used in reports. `soft` collects the failure and lets the test go on.
import { expect, type Page } from "@playwright/test";
import { logStep } from "./logger.ts";
import type { Ref } from "./Ref.ts";

export interface AssertOptions {
  /** Record the failure and continue (expect.soft). */
  soft?: boolean;
}
export type ToastKind = "success" | "error" | "warning" | "info";

export class Assertions {
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private on(message: string, options?: AssertOptions) {
    logStep(`Check: ${message}`);
    return options?.soft ? expect.soft : expect;
  }

  /** The element is visible. */
  async assertVisible(target: Ref, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toBeVisible();
  }

  /** The element is hidden or absent. */
  async assertHidden(target: Ref, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toBeHidden();
  }

  /** The element's text is exactly the expected text. */
  async assertText(target: Ref, expected: string, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toHaveText(expected);
  }

  /** The element's text contains the expected text. */
  async assertContainsText(target: Ref, expected: string, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toContainText(expected);
  }

  /** The input's value is exactly the expected value. */
  async assertValue(target: Ref, expected: string, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toHaveValue(expected);
  }

  /** The input is empty. */
  async assertEmpty(target: Ref, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toBeEmpty();
  }

  /** The element has the attribute with exactly this value. */
  async assertAttribute(target: Ref, name: string, expected: string, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toHaveAttribute(name, expected);
  }

  /** The element is enabled. */
  async assertEnabled(target: Ref, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toBeEnabled();
  }

  /** The element is disabled. */
  async assertDisabled(target: Ref, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toBeDisabled();
  }

  /** The number of matching elements is exactly the expected count (0 means none). */
  async assertCount(target: Ref, expected: number, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(target.locator, message).toHaveCount(expected);
  }

  /** The browser is at the path (the path of the URL, no host). */
  async assertUrl(path: string, message: string, options?: AssertOptions): Promise<void> {
    await this.on(message, options)(this.page, message).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\?.*)?$`));
  }

  /** A toast of this kind is visible and contains the text. */
  async assertToast(kind: ToastKind, expected: string, message: string, options?: AssertOptions): Promise<void> {
    const toast = this.page.getByTestId(`toast-${kind}`);
    const check = this.on(message, options);
    await check(toast, message).toBeVisible();
    await check(toast, message).toContainText(expected);
  }

  /** Two plain values are equal. */
  assertEqual(actual: unknown, expected: unknown, message: string, options?: AssertOptions): void {
    this.on(message, options)(actual, message).toEqual(expected);
  }

  /** An HTTP status code is the expected one. */
  assertStatusCode(actual: number, expected: number, message: string, options?: AssertOptions): void {
    this.on(message, options)(actual, message).toBe(expected);
  }

  /** A field of a JSON answer (a dotted path such as `statusNote`) has exactly this value. */
  assertJsonField(body: unknown, field: string, expected: unknown, message: string, options?: AssertOptions): void {
    const value = field.split(".").reduce<unknown>((o, k) => (o === null || o === undefined ? undefined : (o as Record<string, unknown>)[k]), body);
    this.on(message, options)(value, message).toEqual(expected);
  }

  /** The value is the same as before (nothing changed). */
  assertNotChanged(before: unknown, after: unknown, message: string, options?: AssertOptions): void {
    this.on(message, options)(after, message).toEqual(before);
  }

  /** The list has exactly this many items. */
  assertLength(list: readonly unknown[], expected: number, message: string, options?: AssertOptions): void {
    this.on(message, options)(list, message).toHaveLength(expected);
  }
}
