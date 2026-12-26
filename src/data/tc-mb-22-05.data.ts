// Test data of TC-MB-22-05: the values of its setup lines and what its steps need.
import { ApiBuilder } from "../api/ApiBuilder.ts";
import { letters } from "../utils/random.ts";
import { phone } from "../utils/random.ts";

export const CLOCK_1 = "2026-12-01T08:00:00+05:30";
/** A new patient for this case (unique names unless the case fixes them). */
export function newPatient() {
  return ApiBuilder.patient().with("age", 34).with("sex", "OTHER");
}
export const DAY_1 = "2026-12-07";
/** The booking of a patient with a doctor at a slot's start time. */
export function bookingFor(patientId: number, doctorId: number, startTime: string) {
  return ApiBuilder.appointment().with("patientId", patientId).with("doctorId", doctorId).with("startTime", startTime).with("visitReason", "Checkup");
}
export const CLOCK_1 = "2026-12-01T08:00:00+05:30";
export const DAY_1 = "2026-12-07";
export const VISIT_REASON = "Checkup";

/** A new patient for this case (unique letters-only names, a valid phone). */
export function newPatient() {
  return ApiBuilder.patient()
    .with("firstName", letters())
    .with("lastName", letters())
    .with("age", 34)
    .with("sex", "OTHER")
    .with("phone", phone());
}

/** The booking of a patient with a doctor at a slot's start time. */
export function bookingFor(patientId: number, doctorId: number, startTime: string) {
  return ApiBuilder.appointment()
    .with("patientId", patientId)
    .with("doctorId", doctorId)
    .with("startTime", startTime)
    .with("visitReason", VISIT_REASON);
}

/** The patient's full name as the appointments list shows it. */
export function fullNameOf(patient: { firstName: string; lastName: string }) {
  return `${patient.firstName} ${patient.lastName}`;
}
