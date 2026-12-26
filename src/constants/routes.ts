// Paths of the app (the browser side). The API paths are in api/ApiConstants.ts.
export const ROUTES = {
  LOGIN: "/login",
  APPOINTMENTS: "/appointments",
} as const;

/** The appointments list for one day (YYYY-MM-DD). */
export const appointmentsOn = (date: string): string => `${ROUTES.APPOINTMENTS}?date=${date}`;
