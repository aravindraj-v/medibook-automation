// Typed errors of the framework. A rule failure is a finding: nothing here is retried or repaired.

export class FrameworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FrameworkError";
  }
}

/** A page object asked for a locator key it does not define. */
export class LocatorKeyError extends FrameworkError {
  readonly key: string;
  constructor(page: string, key: string) {
    super(`${page} has no locator "${key}"`);
    this.key = key;
    this.name = "LocatorKeyError";
  }
}

/** A payload field that the API reference does not document. Thrown before anything is sent. */
export class UndocumentedFieldError extends FrameworkError {
  readonly endpoint: string;
  readonly fields: string[];
  constructor(endpoint: string, fields: string[]) {
    super(`${endpoint}: not documented in the API reference: ${fields.join(", ")}`);
    this.endpoint = endpoint;
    this.fields = fields;
    this.name = "UndocumentedFieldError";
  }
}

/** A value that breaks a rule the API reference states (an enum, a format, a required note). */
export class DocumentedRuleError extends FrameworkError {
  readonly endpoint: string;
  constructor(endpoint: string, detail: string) {
    super(`${endpoint}: ${detail}`);
    this.endpoint = endpoint;
    this.name = "DocumentedRuleError";
  }
}

/** A non-2xx answer, raised only when a test asks for the data of a failed response. */
export class ApiError extends FrameworkError {
  readonly endpoint: string;
  readonly status: number;
  readonly code: string | undefined;
  constructor(endpoint: string, status: number, code: string | undefined, message: string) {
    super(`${endpoint} answered ${status}${code ? ` ${code}` : ""}: ${message}`);
    this.endpoint = endpoint;
    this.status = status;
    this.code = code;
    this.name = "ApiError";
  }
}
