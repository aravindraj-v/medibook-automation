// The one HTTP wrapper. Base URL, session cookie, timeout, scrubbed logging, typed answers.
// It NEVER retries: an error answer is a finding. It never repairs a payload.
import { ApiError } from "../core/errors.ts";
import { scrub } from "../core/scrub.ts";
import { logStep } from "../core/logger.ts";
import type { MediBookConfig } from "../core/config.ts";
import { TIMEOUTS } from "../constants/timeouts.ts";
import { HEADERS, SESSION_COOKIE, type HttpMethod } from "./ApiConstants.ts";
import type { ApiResponse } from "./types.ts";

export interface RequestOptions {
  body?: object;
  /** Send the session cookie. Default true. */
  auth?: boolean;
}

export class ApiService {
  private readonly config: MediBookConfig;
  private readonly fetchFn: typeof fetch;
  private cookie: string | undefined;
  private calls = 0;

  constructor(config: MediBookConfig, fetchFn: typeof fetch = fetch) {
    this.config = config;
    this.fetchFn = fetchFn;
  }

  /** How many requests were sent (a test uses it to prove nothing was retried). */
  get requestCount(): number {
    return this.calls;
  }

  /** The value of the session cookie, for a browser context. */
  sessionCookie(): string | undefined {
    return this.cookie;
  }

  /** Forgets the session (after a reset every session has ended). */
  forgetSession(): void {
    this.cookie = undefined;
  }

  /** Sends one request and returns the typed answer. */
  async request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const endpoint = `${method} ${path.split("?")[0]}`;
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers[HEADERS.CONTENT_TYPE] = HEADERS.JSON;
    if ((options.auth ?? true) && this.cookie) headers[HEADERS.COOKIE] = `${SESSION_COOKIE}=${this.cookie}`;
    this.calls += 1;
    const res = await this.fetchFn(`${this.config.apiUrl}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(TIMEOUTS.API_REQUEST_MS),
    });
    const setCookie = res.headers.get(HEADERS.SET_COOKIE);
    const m = setCookie ? new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec(setCookie) : null;
    if (m) this.cookie = m[1];
    const text = await res.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : undefined;
    } catch {
      json = undefined;
    }
    logStep(`${endpoint} -> ${res.status}`);
    const error = res.ok ? undefined : (json as { error?: { code?: string; message?: string } } | undefined)?.error;
    const status = res.status;
    const ok = res.ok;
    return {
      status,
      ok,
      body: ok ? (json as T) : undefined,
      error,
      data(): T {
        if (!ok) throw new ApiError(endpoint, status, error?.code, scrub(error?.message ?? text.slice(0, 200)));
        return json as T;
      },
    };
  }
}
