
let offsetMs = 0;
let bestRoundTripMs = Number.POSITIVE_INFINITY;

export function recordServerTime(serverNow: number, sentAt: number, receivedAt: number): void {
  const roundTrip = receivedAt - sentAt;
  if (roundTrip > 5_000) return;
  if (roundTrip > bestRoundTripMs * 2 + 200) return;
  bestRoundTripMs = Math.min(bestRoundTripMs, roundTrip);
  offsetMs = serverNow - (sentAt + receivedAt) / 2;
}

export function serverNow(): number {
  return Date.now() + offsetMs;
}
