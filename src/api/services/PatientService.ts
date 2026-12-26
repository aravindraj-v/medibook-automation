import { ApiService } from "../ApiService.ts";
import { ENDPOINTS, HTTP } from "../ApiConstants.ts";
import type { PatientBuilder } from "../ApiBuilder.ts";
import type { ApiResponse, Patient } from "../types.ts";

export class PatientService {
  private readonly api: ApiService;
  constructor(api: ApiService) {
    this.api = api;
  }

  /** Creates a patient from a builder (documented fields only). */
  create(builder: PatientBuilder): Promise<ApiResponse<Patient>> {
    return this.api.request<Patient>(HTTP.POST, ENDPOINTS.PATIENTS, { body: builder.build() });
  }
}
