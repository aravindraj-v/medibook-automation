// Types of the MediBook API: bodies sent and answers received.
import type { AppointmentStatus, CancelReason, CloseReason, EventType, Sex, SlotState } from "../constants/enums.ts";

export interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  [k: string]: unknown;
}
export interface Appointment {
  id: number;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  statusNote: string | null;
  statusReason: { code: string; label: string } | null;
  visitReason: string | null;
  patient: { id: number; firstName: string; lastName: string; deleted: boolean };
  doctor: { id: number; firstName: string; lastName: string; department: string };
  actions: string[];
  needsUpdate: boolean;
}
export interface Doctor {
  id: number;
  firstName: string;
  lastName: string;
  isActive: boolean;
  onLeaveToday: boolean;
  [k: string]: unknown;
}
export interface Slot {
  time: string;
  startTime: string;
  state: SlotState;
  bookable: boolean;
}
export interface AppointmentEvent {
  id: number;
  eventType: EventType;
  at: string;
  note: string | null;
}

export interface PatientBody {
  firstName: string;
  lastName: string;
  phone: string;
  age?: number | string | null;
  sex?: Sex | null;
  address?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
}
export interface AppointmentBody {
  patientId: number;
  doctorId: number;
  startTime: string;
  visitReason?: string | null;
}
export interface RescheduleBody {
  startTime: string;
  reason?: string | null;
}
export interface CancelBody {
  reasonCode: CancelReason;
  note?: string | null;
}
export interface CloseBody {
  reasonCode: CloseReason;
  note?: string | null;
}
export interface CompleteBody {
  note: string;
}

/** One HTTP answer. It never throws for a non-2xx status: a test may want to assert it. `data()` throws instead. */
export interface ApiResponse<T> {
  readonly status: number;
  readonly ok: boolean;
  readonly body: T | undefined;
  readonly error: { code?: string; message?: string } | undefined;
  /** The answer's body; throws ApiError when the request did not succeed. */
  data(): T;
}
