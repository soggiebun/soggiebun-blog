import { expect, test } from 'vitest';
import { seriesOptions } from '../../src/lib/series-options';

test('series.yaml 항목을 title/id 선택지로 바꾼다', () => {
  const yaml = '- id: a\n  title: "에이"\n  description: d\n  status: ongoing\n- id: b\n  title: 비\n  description: d\n  status: complete\n';
  expect(seriesOptions(yaml)).toEqual([{ label: '에이', value: 'a' }, { label: '비', value: 'b' }]);
});
