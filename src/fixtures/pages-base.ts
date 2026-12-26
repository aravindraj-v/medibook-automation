import type { Page } from "@playwright/test";

/** What every registry of page objects shares: the page, and objects built on first use. Hand-written; the list of pages is generated (pages.generated.ts). */
export class PagesBase {
  protected readonly page: Page;
  private readonly made = new Map<string, unknown>();

  constructor(page: Page) {
    this.page = page;
  }

  /** Builds an object once per test and hands back the same one afterwards. */
  protected lazy<T>(key: string, make: (page: Page) => T): T {
    if (!this.made.has(key)) this.made.set(key, make(this.page));
    return this.made.get(key) as T;
  }

  /** Any page object by class, built on first use: `pages.get(SomePage)`. A spec does not import page classes (ESLint); it uses `pages.<name>`, which the generated registry provides for every file in src/pages. */
  get<T>(Page_: new (page: Page) => T): T {
    return this.lazy(`class:${Page_.name}`, (p) => new Page_(p));
  }
}
