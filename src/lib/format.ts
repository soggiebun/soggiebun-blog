const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** Asia/Seoul 기준 날짜를 늘 `yyyy.mm.dd`(예: `2026.12.05`)로 쓴다. 실행 환경 시간대와 무관. */
export function formatDate(d: Date): string {
  const [y, m, day] = toKstIso(d).slice(0, 10).split('-');
  return `${y}.${m}.${day}`;
}

/** 그 순간을 Asia/Seoul 시각으로 `YYYY-MM-DDTHH:mm:ss+09:00` 형태로 만든다. 실행 환경 시간대와 무관. */
export function toKstIso(d: Date): string {
  const shifted = new Date(d.getTime() + KST_OFFSET_MS);
  return shifted.toISOString().slice(0, 19) + '+09:00';
}
