// Reads the run settings from environment variables. A value is never printed, only the variable's name.

export type UserName = "frontdesk1" | "frontdesk2";

export interface MediBookConfig {
  baseUrl: string;
  apiUrl: string;
  password(user: UserName): string;
}

export class ConfigError extends Error {
  readonly variable: string;
  constructor(variable: string, reason: string) {
    super(`${variable} ${reason}`);
    this.variable = variable;
    this.name = "ConfigError";
  }
}

/** The environment variable that holds the password of a user. */
export function passwordVariable(user: UserName): string {
  return `MEDIBOOK_PASSWORD_${user.toUpperCase()}`;
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const v = env[name];
  if (v === undefined || v.trim() === "") throw new ConfigError(name, "is not set. Set it before running.");
  return v.trim();
}

function asUrl(name: string, value: string): string {
  try {
    const u = new URL(value);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("protocol");
    return u.toString().replace(/\/+$/, "");
  } catch {
    throw new ConfigError(name, "is not a valid http or https URL.");
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): MediBookConfig {
  const baseUrl = asUrl("MEDIBOOK_BASE_URL", required(env, "MEDIBOOK_BASE_URL"));
  // The API lives under /api on the same host in a production-style run; override when it does not.
  const apiRaw = env.MEDIBOOK_API_URL?.trim();
  const apiUrl = apiRaw ? asUrl("MEDIBOOK_API_URL", apiRaw) : `${baseUrl}/api`;
  return {
    baseUrl,
    apiUrl,
    // Read lazily so a run that never logs in does not need a password. No default exists for a secret.
    password: (user) => required(env, passwordVariable(user)),
  };
}

/** True for localhost and for the MediBook Render host pattern; any other host gets a warning. */
export function isExpectedHost(baseUrl: string): boolean {
  const h = new URL(baseUrl).hostname;
  return h === "localhost" || /^[a-z0-9-]+\.onrender\.com$/i.test(h);
}
