import { ApiService } from "../ApiService.ts";
import { ENDPOINTS, HTTP } from "../ApiConstants.ts";
import type { AppointmentBuilder, CancelBuilder, CloseBuilder, CompleteBuilder, RescheduleBuilder } from "../ApiBuilder.ts";
import type { ApiResponse, Appointment, AppointmentEvent } from "../types.ts";

export class AppointmentService {
  private readonly api: ApiService;
  constructor(api: ApiService) {
    this.api = api;
  }

  /** Books an appointment from a builder. */
  create(builder: AppointmentBuilder): Promise<ApiResponse<Appointment>> {
    return this.api.request(HTTP.POST, ENDPOINTS.APPOINTMENTS, { body: builder.build() });
  }

  /** Reads one appointment. */
  get(id: number): Promise<ApiResponse<Appointment>> {
    return this.api.request(HTTP.GET, ENDPOINTS.appointment(id));
  }

  /** The events of one appointment, newest first. */
  events(id: number): Promise<ApiResponse<{ appointment: Appointment; items: AppointmentEvent[] }>> {
    return this.api.request(HTTP.GET, ENDPOINTS.appointmentEvents(id));
  }

  /** Reschedules an appointment. */
  reschedule(id: number, builder: RescheduleBuilder): Promise<ApiResponse<Appointment>> {
    return this.api.request(HTTP.PATCH, ENDPOINTS.reschedule(id), { body: builder.build() });
  }

  /** Cancels an appointment. */
  cancel(id: number, builder: CancelBuilder): Promise<ApiResponse<Appointment>> {
    return this.api.request(HTTP.PATCH, ENDPOINTS.cancel(id), { body: builder.build() });
  }

  /** Closes an appointment without completing it. */
  close(id: number, builder: CloseBuilder): Promise<ApiResponse<Appointment>> {
    return this.api.request(HTTP.PATCH, ENDPOINTS.close(id), { body: builder.build() });
  }

  /** Completes an appointment with a note. */
  complete(id: number, builder: CompleteBuilder): Promise<ApiResponse<Appointment>> {
    return this.api.request(HTTP.PATCH, ENDPOINTS.complete(id), { body: builder.build() });
  }
}
