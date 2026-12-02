export function nowIso(): string {
  return new Date().toISOString();
}

export function isExpired(expiresAt: string, at: Date = new Date()): boolean {
  const expiresAtMs = Date.parse(expiresAt);
  return !Number.isFinite(expiresAtMs) || expiresAtMs <= at.getTime();
}

export function addMinutesIso(minutes: number, from: Date = new Date()): string {
  return new Date(from.getTime() + minutes * 60_000).toISOString();
}
