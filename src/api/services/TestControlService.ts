import { ApiService } from "../ApiService.ts";
import { ENDPOINTS, HTTP } from "../ApiConstants.ts";
import { DocumentedRuleError } from "../../core/errors.ts";
import { isOffsetTime } from "../../utils/date.ts";

export class TestControlService {
  private readonly api: ApiService;
  private readonly afterClock: () => Promise<void>;
  private readonly afterReset: () => void;

  /** `afterClock` runs after the clock moved: the idle timeout is measured in app time, so a session older than
   *  30 minutes of app time has expired and the fixture signs in again. */
  constructor(api: ApiService, afterClock: () => Promise<void>, afterReset: () => void) {
    this.api = api;
    this.afterClock = afterClock;
    this.afterReset = afterReset;
  }

  /** Resets the data AND the clock (POST /test/reset). Every session ends. */
  async reset(): Promise<void> {
    (await this.api.request("POST", ENDPOINTS.TEST_RESET, { auth: false })).data();
    this.afterReset();
  }

  /** Moves the app clock to a time with an offset (POST /test/clock), then renews the session if there was one. */
  async setClock(now: string): Promise<void> {
    if (!isOffsetTime(now)) throw new DocumentedRuleError("POST /test/clock", "now must be an ISO 8601 time with an offset (for example 2026-12-02T09:00:00+05:30)");
    (await this.api.request(HTTP.POST, ENDPOINTS.TEST_CLOCK, { body: { now }, auth: false })).data();
    await this.afterClock();
  }
}
