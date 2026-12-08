import { parse } from 'yaml';

type SeriesItem = { id: string; title: string };

/**
 * `series.yaml` 내용을 편집기의 시리즈 선택지로 바꾼다. 파일 순서 그대로.
 * "없음" 선택지는 넣지 않는다(편집기 설정에서 붙인다).
 * 편집기 브라우저 번들에서도 쓰이므로 파일을 직접 읽지 않고 텍스트를 받는다.
 */
export function seriesOptions(yamlText: string): { label: string; value: string }[] {
  const items = (parse(yamlText) ?? []) as SeriesItem[];
  return items.map((s) => ({ label: s.title, value: s.id }));
}
