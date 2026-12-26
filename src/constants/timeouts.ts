// Timeouts in milliseconds, and the one documented server rule about time.
export const TIMEOUTS = {
  /** One Playwright expectation. */
  EXPECT_MS: 7_000,
  /** The whole test. */
  TEST_MS: 30_000,
  /** One API request. */
  API_REQUEST_MS: 15_000,
} as const;

/** The MediBook session expires after this many idle minutes of APP time: moving the clock forward counts. */
export const SESSION_IDLE_MINUTES = 30;
