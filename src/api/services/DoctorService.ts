import { ApiService } from "../ApiService.ts";
import { ENDPOINTS, HTTP } from "../ApiConstants.ts";
import { DocumentedRuleError, FrameworkError } from "../../core/errors.ts";
import { isDate } from "../../utils/date.ts";
import type { ApiResponse, Doctor, Slot } from "../types.ts";

export interface Leaves {
  items: Array<{ startTime: string; endTime: string; fullDay: boolean }>;
}
export interface Slots {
  doctorId: number;
  date: string;
  closed: boolean;
  slots: Slot[];
}

export class DoctorService {
  private readonly api: ApiService;
  constructor(api: ApiService) {
    this.api = api;
  }

  /** Lists the doctors. */
  list(): Promise<ApiResponse<{ items: Doctor[] }>> {
    return this.api.request(HTTP.GET, ENDPOINTS.DOCTORS);
  }

  /** The leaves of one doctor. */
  leaves(doctorId: number): Promise<ApiResponse<Leaves>> {
    return this.api.request(HTTP.GET, ENDPOINTS.doctorLeaves(doctorId));
  }

  /** The slots of one doctor on one day (YYYY-MM-DD). */
  slots(doctorId: number, date: string): Promise<ApiResponse<Slots>> {
    if (!isDate(date)) throw new DocumentedRuleError("GET /doctors/:id/slots", "date must be YYYY-MM-DD");
    return this.api.request(HTTP.GET, ENDPOINTS.doctorSlots(doctorId, date));
  }

  /** The first active doctor who is not on leave today. Throws when the seed has none. */
  async firstActive(): Promise<Doctor> {
    const found = (await this.list()).data().items.find((d) => d.isActive && !d.onLeaveToday);
    if (!found) throw new FrameworkError("The seed has no active doctor who is not on leave");
    return found;
  }

  /** The first FREE, bookable slot of the doctor on the day. Throws when there is none. */
  async firstFreeSlot(doctorId: number, date: string): Promise<Slot> {
    const found = (await this.slots(doctorId, date)).data().slots.find((s) => s.state === "FREE" && s.bookable);
    if (!found) throw new FrameworkError(`Doctor ${doctorId} has no FREE slot on ${date}`);
    return found;
  }
}
