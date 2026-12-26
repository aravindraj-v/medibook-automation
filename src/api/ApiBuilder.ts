// Payload builders: documented fields only, sensible defaults, fluent overrides.
// `with()` throws on a field the API reference does not document; `build()` throws on a value that breaks a
// documented rule. A rule failure is a finding: nothing is repaired and nothing is sent.
import { DocumentedRuleError, UndocumentedFieldError } from "../core/errors.ts";
import { isOffsetTime } from "../utils/date.ts";
import { letters, phone } from "../utils/random.ts";
import { CANCEL_REASONS, CLOSE_REASONS, DOCUMENTED_FIELDS, SEXES } from "./ApiConstants.ts";
import type { AppointmentBody, CancelBody, CloseBody, CompleteBody, PatientBody, RescheduleBody } from "./types.ts";

export abstract class PayloadBuilder<T extends object> {
  private readonly values: Record<string, unknown>;
  private readonly endpoint: string;
  private readonly allowed: readonly string[];

  protected constructor(endpoint: string, allowed: readonly string[], defaults: Partial<T>) {
    this.endpoint = endpoint;
    this.allowed = allowed;
    this.values = { ...defaults };
  }

  /** Sets one documented field; throws UndocumentedFieldError for any other name. */
  with(field: keyof T & string, value: unknown): this {
    return this.set(field, value);
  }

  /** The same as with(), for a name that comes from outside the types. */
  set(field: string, value: unknown): this {
    if (!this.allowed.includes(field)) throw new UndocumentedFieldError(this.endpoint, [field]);
    this.values[field] = value;
    return this;
  }

  /** Removes a field (to test a missing required field). */
  without(field: keyof T & string): this {
    delete this.values[field];
    return this;
  }

  /** Checks the documented rules and returns the payload. */
  build(): T {
    const extra = Object.keys(this.values).filter((k) => !this.allowed.includes(k));
    if (extra.length) throw new UndocumentedFieldError(this.endpoint, extra);
    this.validate(this.values, this.endpoint);
    return { ...this.values } as T;
  }

  protected abstract validate(v: Record<string, unknown>, endpoint: string): void;
}

function needOneOf(endpoint: string, field: string, v: unknown, values: readonly string[]): void {
  if (typeof v !== "string" || !values.includes(v)) throw new DocumentedRuleError(endpoint, `${field} must be one of ${values.join(", ")}`);
}
function needOffsetTime(endpoint: string, field: string, v: unknown): void {
  if (!isOffsetTime(v)) throw new DocumentedRuleError(endpoint, `${field} must be an ISO 8601 time with an offset (for example 2026-12-02T09:00:00+05:30)`);
}

export class PatientBuilder extends PayloadBuilder<PatientBody> {
  constructor() {
    super("POST /patients", DOCUMENTED_FIELDS.patient, { firstName: letters(), lastName: letters(), phone: phone() });
  }
  protected validate(v: Record<string, unknown>, ep: string): void {
    if (v.sex !== undefined && v.sex !== null) needOneOf(ep, "sex", v.sex, SEXES);
  }
}

export class AppointmentBuilder extends PayloadBuilder<AppointmentBody> {
  constructor() {
    super("POST /appointments", DOCUMENTED_FIELDS.appointment, {});
  }
  protected validate(v: Record<string, unknown>, ep: string): void {
    needOffsetTime(ep, "startTime", v.startTime);
  }
}

export class RescheduleBuilder extends PayloadBuilder<RescheduleBody> {
  constructor() {
    super("PATCH /appointments/:id/reschedule", DOCUMENTED_FIELDS.reschedule, {});
  }
  protected validate(v: Record<string, unknown>, ep: string): void {
    needOffsetTime(ep, "startTime", v.startTime);
  }
}

export class CancelBuilder extends PayloadBuilder<CancelBody> {
  constructor() {
    super("PATCH /appointments/:id/cancel", DOCUMENTED_FIELDS.cancel, { reasonCode: "PATIENT_REQUESTED" });
  }
  protected validate(v: Record<string, unknown>, ep: string): void {
    needOneOf(ep, "reasonCode", v.reasonCode, CANCEL_REASONS);
    if (v.reasonCode === "OTHER" && !(typeof v.note === "string" && v.note.trim())) throw new DocumentedRuleError(ep, "note is required when reasonCode is OTHER");
  }
}

export class CloseBuilder extends PayloadBuilder<CloseBody> {
  constructor() {
    super("PATCH /appointments/:id/close", DOCUMENTED_FIELDS.close, { reasonCode: "PATIENT_NO_SHOW" });
  }
  protected validate(v: Record<string, unknown>, ep: string): void {
    needOneOf(ep, "reasonCode", v.reasonCode, CLOSE_REASONS);
  }
}

export class CompleteBuilder extends PayloadBuilder<CompleteBody> {
  constructor() {
    super("PATCH /appointments/:id/complete", DOCUMENTED_FIELDS.complete, {});
  }
  protected validate(): void {
    /* the note is validated by the app: an empty note is a case to test, not a payload to refuse */
  }
}

/** Entry points, so a spec reads `ApiBuilder.patient().with("age", 34)`. */
export const ApiBuilder = {
  patient: () => new PatientBuilder(),
  appointment: () => new AppointmentBuilder(),
  reschedule: () => new RescheduleBuilder(),
  cancel: () => new CancelBuilder(),
  close: () => new CloseBuilder(),
  complete: () => new CompleteBuilder(),
};
