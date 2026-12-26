// The base of every page object. All UI actions live here, each as a protected method that:
//   - takes a locator KEY of the page object (never a raw selector string),
//   - waits the Playwright web-first way (auto-waiting actions, no fixed sleeps),
//   - logs a plain step name.
// A spec never calls these: it calls the business methods of a page object, which call these.
import type { Locator, Page } from "@playwright/test";
import { LocatorKeyError } from "./errors.ts";
import { logStep } from "./logger.ts";
import { Ref } from "./Ref.ts";
import type { TestId } from "./test-ids.generated.ts";

export type LocatorMap = Readonly<Record<string, TestId>>;

export abstract class BasePage<L extends LocatorMap = LocatorMap> {
  protected readonly page: Page;
  private readonly ids: L;

  protected constructor(page: Page, ids: L) {
    this.page = page;
    this.ids = ids;
  }

  /** A handle to the element behind one locator key, for an Assertions method. */
  ref(key: keyof L & string): Ref {
    return new Ref(this.locator(key), `${this.constructor.name}.${key}`);
  }

  /** The element behind a locator key (data-testid only). */
  protected locator(key: keyof L & string): Locator {
    const id = this.ids[key];
    if (id === undefined) throw new LocatorKeyError(this.constructor.name, key);
    return this.page.getByTestId(id);
  }

  /** The element with a locator key inside another element of this page. */
  protected within(parent: Locator, key: keyof L & string): Locator {
    const id = this.ids[key];
    if (id === undefined) throw new LocatorKeyError(this.constructor.name, key);
    return parent.getByTestId(id);
  }

  /** A handle for an element a page object found by itself (a row, a menu inside a row). */
  protected refOf(locator: Locator, name: string): Ref {
    return new Ref(locator, `${this.constructor.name}.${name}`);
  }

  /** Opens a path of the app (a route constant). */
  protected async goto(path: string): Promise<void> {
    logStep(`Open ${path}`);
    await this.page.goto(path);
  }

  /** Clicks the element (waits until it can be clicked). */
  protected async click(key: keyof L & string): Promise<void> {
    logStep(`Click ${key}`);
    await this.locator(key).click();
  }

  /** Clicks an element a page object found by itself. */
  protected async clickLocator(locator: Locator, name: string): Promise<void> {
    logStep(`Click ${name}`);
    await locator.click();
  }

  /** Replaces the content of an input with the text. */
  protected async fill(key: keyof L & string, text: string): Promise<void> {
    logStep(`Fill ${key}`);
    await this.locator(key).fill(text);
  }

  /** Chooses an option of a select by its value. */
  protected async selectOption(key: keyof L & string, value: string): Promise<void> {
    logStep(`Select ${value} in ${key}`);
    await this.locator(key).selectOption(value);
  }

  /** Ticks a checkbox. */
  protected async check(key: keyof L & string): Promise<void> {
    logStep(`Check ${key}`);
    await this.locator(key).check();
  }

  /** Presses a keyboard key on the element (for example "Enter"). */
  protected async press(key: keyof L & string, keyName: string): Promise<void> {
    logStep(`Press ${keyName} on ${key}`);
    await this.locator(key).press(keyName);
  }

  /** Moves the pointer over the element. */
  protected async hover(key: keyof L & string): Promise<void> {
    logStep(`Hover ${key}`);
    await this.locator(key).hover();
  }

  /** Clicks a trigger and waits until its menu is visible. */
  protected async openMenu(triggerKey: keyof L & string, menuKey: keyof L & string): Promise<void> {
    logStep(`Open the menu ${menuKey}`);
    await this.locator(triggerKey).click();
    await this.locator(menuKey).waitFor({ state: "visible" });
  }

  /** The visible text of the element. */
  protected async getText(key: keyof L & string): Promise<string> {
    logStep(`Read ${key}`);
    return (await this.locator(key).innerText()).trim();
  }

  /** Waits until the element is visible. */
  protected async waitForVisible(key: keyof L & string): Promise<void> {
    logStep(`Wait for ${key}`);
    await this.locator(key).waitFor({ state: "visible" });
  }

  /** Clicks an element and returns the HTTP status of the request it sent (method and path pattern). */
  protected async clickAndGetStatus(locator: Locator, method: string, path: RegExp): Promise<number> {
    logStep(`Click and wait for ${method} ${path}`);
    const [response] = await Promise.all([
      this.page.waitForResponse((r) => r.request().method() === method && path.test(new URL(r.url()).pathname)),
      locator.click(),
    ]);
    return response.status();
  }
}
