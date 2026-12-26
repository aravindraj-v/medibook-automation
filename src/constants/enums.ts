// Allowed values, copied from the API reference. A value outside these lists is a finding, never a guess.
export const SEXES = ["MALE", "FEMALE", "OTHER"] as const;
export const CANCEL_REASONS = ["PATIENT_REQUESTED", "DOCTOR_REQUESTED", "DUPLICATE_BOOKING", "OTHER"] as const;
export const CLOSE_REASONS = ["PATIENT_NO_SHOW", "DOCTOR_NOT_AVAILABLE", "PATIENT_REQUESTED", "DOCTOR_REQUESTED"] as const;
export const APPOINTMENT_STATUSES = ["SCHEDULED", "COMPLETED", "CANCELLED", "CLOSED_NOT_COMPLETED"] as const;
export const SLOT_STATES = ["FREE", "BOOKED", "LEAVE", "PAST"] as const;
export const EVENT_TYPES = ["CREATED", "RESCHEDULED", "CANCELLED", "COMPLETED", "CLOSED"] as const;

export type Sex = (typeof SEXES)[number];
export type CancelReason = (typeof CANCEL_REASONS)[number];
export type CloseReason = (typeof CLOSE_REASONS)[number];
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export type SlotState = (typeof SLOT_STATES)[number];
export type EventType = (typeof EVENT_TYPES)[number];
