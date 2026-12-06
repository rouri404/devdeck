const LOGIN_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function normalizeLogin(raw: string): string {
  return raw.trim().replace(/^@/, "").toLowerCase();
}

export function isValidLogin(login: string): boolean {
  return LOGIN_RE.test(login);
}
