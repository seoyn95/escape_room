// 교사 화면 시간 표기: 240 → "4분", 210 → "3분 30초"
export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}분 ${s}초` : `${m}분`;
}
