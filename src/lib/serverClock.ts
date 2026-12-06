// 서버 시계 맞추기. 타이머는 학생 기기 시계가 아니라 서버 시각을 기준으로 보여 준다 (명세 14.4절).

let offsetMs = 0;
let bestRoundTripMs = Number.POSITIVE_INFINITY;

/** 응답이 올 때마다 부른다. 왕복이 빨랐던 측정일수록 더 믿는다. */
export function recordServerTime(serverNow: number, sentAt: number, receivedAt: number): void {
  const roundTrip = receivedAt - sentAt;
  if (roundTrip > 5_000) return;
  // 가장 빠른 측정보다 많이 느리면 무시한다 (네트워크가 잠깐 느렸던 경우)
  if (roundTrip > bestRoundTripMs * 2 + 200) return;
  bestRoundTripMs = Math.min(bestRoundTripMs, roundTrip);
  offsetMs = serverNow - (sentAt + receivedAt) / 2;
}

/** 지금 서버 시각 (추정값) */
export function serverNow(): number {
  return Date.now() + offsetMs;
}
