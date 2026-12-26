// Users and roles by NAME only. A password never appears in code: it comes from the environment (core/config.ts).
export const USERS = {
  FRONT_DESK_1: "frontdesk1",
  FRONT_DESK_2: "frontdesk2",
} as const;
export type UserName = (typeof USERS)[keyof typeof USERS];

export const DEFAULT_USER: UserName = USERS.FRONT_DESK_1;

export const ROLES = {
  FRONT_DESK: "front desk",
} as const;
