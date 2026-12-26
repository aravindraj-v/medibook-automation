/** The text with `count` spaces before and after it (the app trims it before saving). */
export function padded(text: string, count = 3): string {
  const pad = " ".repeat(count);
  return `${pad}${text}${pad}`;
}

/** A text of exactly `length` characters made of one character. This is the repeat notation: repeatChar("A", 501). */
export function repeatChar(char: string, length: number): string {
  return char.repeat(length);
}

/** The text without spaces at both ends. */
export function trimmed(text: string): string {
  return text.trim();
}
