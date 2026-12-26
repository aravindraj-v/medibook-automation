import type { MediBookConfig } from "../../core/config.ts";
import type { UserName } from "../../constants/users.ts";
import { ApiService } from "../ApiService.ts";
import { ENDPOINTS, HTTP } from "../ApiConstants.ts";

export class AuthService {
  private readonly api: ApiService;
  private readonly config: MediBookConfig;
  private current: UserName | undefined;

  constructor(api: ApiService, config: MediBookConfig) {
    this.api = api;
    this.config = config;
  }

  /** The user the API session belongs to (undefined when nobody is signed in). */
  get user(): UserName | undefined {
    return this.current;
  }

  /** Signs the user in through the API. The password comes from the environment and is never logged. */
  async login(user: UserName): Promise<void> {
    const res = await this.api.request(HTTP.POST, ENDPOINTS.LOGIN, { body: { username: user, password: this.config.password(user) }, auth: false });
    res.data();
    this.current = user;
  }

  /** Forgets who is signed in (after a reset). */
  signedOut(): void {
    this.current = undefined;
    this.api.forgetSession();
  }

  /** The session cookie value, for the browser context. */
  sessionCookie(): string | undefined {
    return this.api.sessionCookie();
  }
}
