import type { Locator } from "@playwright/test";

/** A named handle to one element, made only by a page object. Assertions take a Ref; a spec never holds a Locator. */
export class Ref {
  readonly locator: Locator;
  readonly name: string;
  constructor(locator: Locator, name: string) {
    this.locator = locator;
    this.name = name;
  }
}
