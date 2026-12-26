import type { MediBookConfig } from "../../core/config.ts";
import { DEFAULT_USER, type UserName } from "../../constants/users.ts";
import { ApiService } from "../ApiService.ts";
import { AppointmentService } from "./AppointmentService.ts";
import { AuthService } from "./AuthService.ts";
import { DoctorService } from "./DoctorService.ts";
import { PatientService } from "./PatientService.ts";
import { TestControlService } from "./TestControlService.ts";

/** Every domain service over ONE session. A spec receives this as the `api` fixture. */
export class Services {
  readonly http: ApiService;
  readonly auth: AuthService;
  readonly patients: PatientService;
  readonly doctors: DoctorService;
  readonly appointments: AppointmentService;
  readonly testControl: TestControlService;

  constructor(config: MediBookConfig, fetchFn: typeof fetch = fetch) {
    this.http = new ApiService(config, fetchFn);
    this.auth = new AuthService(this.http, config);
    this.patients = new PatientService(this.http);
    this.doctors = new DoctorService(this.http);
    this.appointments = new AppointmentService(this.http);
    this.testControl = new TestControlService(this.http, async () => {
      // the clock moved: sign in again as the same user so the session is not idle past the timeout
      const who: UserName = this.auth.user ?? DEFAULT_USER;
      if (this.auth.user) await this.auth.login(who);
    }, () => this.auth.signedOut());
  }
}
