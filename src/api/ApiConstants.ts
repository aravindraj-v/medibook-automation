// Endpoints, methods, status codes, header names and enum values of the MediBook API (from the API reference).
// Nothing outside this file writes an endpoint path or a status number.
export { APPOINTMENT_STATUSES, CANCEL_REASONS, CLOSE_REASONS, SEXES, SLOT_STATES, EVENT_TYPES } from "../constants/enums.ts";

export const HTTP = { GET: "GET", POST: "POST", PATCH: "PATCH" } as const;
export type HttpMethod = (typeof HTTP)[keyof typeof HTTP];

export const STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
} as const;

export const HEADERS = {
  CONTENT_TYPE: "Content-Type",
  COOKIE: "Cookie",
  SET_COOKIE: "set-cookie",
  JSON: "application/json",
} as const;

export const SESSION_COOKIE = "medibook_sid";

export const ENDPOINTS = {
  LOGIN: "/auth/login",
  TEST_RESET: "/test/reset",
  TEST_CLOCK: "/test/clock",
  PATIENTS: "/patients",
  DOCTORS: "/doctors",
  doctorLeaves: (doctorId: number) => `/doctors/${doctorId}/leaves`,
  doctorSlots: (doctorId: number, date: string) => `/doctors/${doctorId}/slots?date=${date}`,
  APPOINTMENTS: "/appointments",
  appointment: (id: number) => `/appointments/${id}`,
  appointmentEvents: (id: number) => `/appointments/${id}/events`,
  reschedule: (id: number) => `/appointments/${id}/reschedule`,
  cancel: (id: number) => `/appointments/${id}/cancel`,
  close: (id: number) => `/appointments/${id}/close`,
  complete: (id: number) => `/appointments/${id}/complete`,
} as const;

/** The documented body fields of each write endpoint. ApiBuilder rejects anything else. */
export const DOCUMENTED_FIELDS = {
  patient: ["firstName", "lastName", "age", "sex", "phone", "address", "emergencyContactName", "emergencyContactPhone"],
  appointment: ["patientId", "doctorId", "startTime", "visitReason"],
  reschedule: ["startTime", "reason"],
  cancel: ["reasonCode", "note"],
  close: ["reasonCode", "note"],
  complete: ["note"],
  clock: ["now"],
} as const;
