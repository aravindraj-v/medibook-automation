// Test data of the "complete an appointment" feature. Factories add a unique suffix; repeat notation goes through
// helper calls. A spec imports from here and never holds a data literal.
import { ApiBuilder, type AppointmentBuilder, type PatientBuilder } from "../api/ApiBuilder.ts";
import { padded } from "../utils/string.ts";

export const BOOKING_DAY = "2026-12-02";
export const CLOCK_BEFORE_BOOKING = "2026-12-01T08:00:00+05:30";
export const VISIT_REASON = "Checkup";
export const COMPLETION_NOTE = "Reviewed BP, follow-up in 4 weeks";
export const COMPLETION_NOTE_PADDED = padded(COMPLETION_NOTE, 3);

/** A new patient for this feature's cases (unique names, a valid phone). */
export function newPatient(): PatientBuilder {
  return ApiBuilder.patient().with("age", 34).with("sex", "FEMALE");
}

/** The booking of a patient with a doctor at a slot's start time. */
export function bookingFor(patientId: number, doctorId: number, startTime: string): AppointmentBuilder {
  return ApiBuilder.appointment()
    .with("patientId", patientId)
    .with("doctorId", doctorId)
    .with("startTime", startTime)
    .with("visitReason", VISIT_REASON);
}

/** The patient's full name as the appointments list shows it. */
export function fullNameOf(patient: { firstName: string; lastName: string }): string {
  return `${patient.firstName} ${patient.lastName}`;
}
