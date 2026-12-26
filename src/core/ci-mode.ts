// What a public CI log must not show. Self-contained: src/ imports nothing from outside src/.

/** True only on a GitHub Actions runner (GitHub sets GITHUB_ACTIONS=true there). */
export function isCi(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.GITHUB_ACTIONS === "true";
}

/** Every written form of a URL value: whole, without the trailing slash, without scheme, host:port, host. */
export function urlForms(value: string | undefined): string[] {
  const raw = (value ?? "").trim();
  if (raw.length < 4) return [];
  const forms = new Set<string>([raw, raw.replace(/\/+$/, "")]);
  const noScheme = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  forms.add(noScheme);
  forms.add(noScheme.replace(/\/+$/, ""));
  const hostPort = noScheme.split(/[/?#]/)[0] ?? "";
  forms.add(hostPort);
  forms.add(hostPort.split(":")[0] ?? "");
  return [...forms].filter((f) => f.length >= 4);
}

/** The values a CI log must not show (longest first so the whole URL goes before its host). */
export function maskedValues(env: NodeJS.ProcessEnv = process.env): string[] {
  const names = ["MEDIBOOK_BASE_URL", "MEDIBOOK_API_URL", "QUORUMQA_API_URL"];
  return [...new Set(names.flatMap((n) => urlForms(env[n])))].sort((a, b) => b.length - a.length);
}
