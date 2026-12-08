const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** Asia/Seoul 기준 날짜. long `2026.12.05`, short `26.12.05`, md `12.05`. 실행 환경 시간대와 무관. */
export function formatDate(d: Date, style: 'long' | 'short' | 'md'): string {
  const [y, m, day] = toKstIso(d).slice(0, 10).split('-');
  if (style === 'long') return `${y}.${m}.${day}`;
  if (style === 'short') return `${y.slice(2)}.${m}.${day}`;
  return `${m}.${day}`;
}

/** 그 순간을 Asia/Seoul 시각으로 `YYYY-MM-DDTHH:mm:ss+09:00` 형태로 만든다. 실행 환경 시간대와 무관. */
export function toKstIso(d: Date): string {
  const shifted = new Date(d.getTime() + KST_OFFSET_MS);
  return shifted.toISOString().slice(0, 19) + '+09:00';
}
