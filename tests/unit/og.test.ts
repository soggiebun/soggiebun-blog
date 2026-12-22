import { describe, expect, test } from 'vitest';
import { renderOg, coverLines, projectFontSize } from '../../src/lib/og';
import { widestEms } from '../../src/lib/projects';
import { projectOgPath } from '../../src/lib/urls';

describe('coverLines', () => {
  test('\\n 개수만큼 줄이 생긴다', () => {
    expect(coverLines('Effect\n없이.')).toEqual(['Effect', '없이.']);
    expect(coverLines('한 줄')).toEqual(['한 줄']);
    expect(coverLines('a\nb\nc')).toHaveLength(3);
  });
  test('빈 줄은 유지하고 \\r\\n도 처리한다', () => {
    expect(coverLines('a\r\n\nb')).toEqual(['a', ' ', 'b']);
  });
});

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const size = (png: Uint8Array) => {
  const v = new DataView(png.buffer, png.byteOffset);
  return [v.getUint32(16), v.getUint32(20)];
};
const expectPng = (png: Uint8Array) => {
  expect(Array.from(png.slice(0, 8))).toEqual(SIGNATURE);
  expect(size(png)).toEqual([1200, 630]);
};

// 폰트를 읽고 PNG로 그리는 작업이라 컴퓨터가 바쁘면 기본 5초를 넘길 때가 있다.
describe('renderOg', { timeout: 30_000 }, () => {
  test('글 이미지는 1200×630 PNG', async () => {
    const png = await renderOg({
      kind: 'post',
      topic: 'translation',
      coverText: 'You Might Not\nNeed an Effect',
      title: 'Effect가 정말 필요한지 먼저 물어보기',
    });
    expectPng(png);
  });

  test('기본 이미지도 1200×630', async () => {
    expectPng(await renderOg({ kind: 'default' }));
  });

  test('긴 제목(100자)·줄바꿈 있는 표지 문구·한글만 있는 문구에서도 오류 없이 만든다', async () => {
    expectPng(
      await renderOg({ kind: 'post', topic: 'devlog', coverText: '한 줄\n두 줄\n세 줄', title: '아주 긴 제목 '.repeat(15).slice(0, 100) }),
    );
    expectPng(await renderOg({ kind: 'post', topic: 'essay', coverText: '생각', title: '짧은 제목' }));
    expectPng(await renderOg({ kind: 'post', topic: 'study', coverText: '가나다라마바사아자차카타파하', title: '한글만 있는 제목입니다' }));
  });
});

test('projectOgPath', () => {
  expect(projectOgPath('kontrip')).toBe('/og/portfolio/kontrip.png');
});

describe('projectFontSize: 1200×630 안(폭 1072, 표제 높이 300)에 들어가는 글자 크기', () => {
  test('짧은 표제는 글 이미지와 같은 96', () => {
    expect(projectFontSize(['짧은 표제', '두 번째 줄'])).toBe(96);
  });
  test('긴 줄은 폭에 맞게 줄인다', () => {
    const line = '예시로만든아주긴표제열네글자';
    const size = projectFontSize([line]);
    expect(size).toBeLessThan(96);
    expect(size * widestEms([line])).toBeLessThanOrEqual(1072);
  });
  test('3~4줄은 높이에 맞게 줄인다', () => {
    for (const lines of [['가', '나', '다'], ['가', '나', '다', '라']]) {
      expect(projectFontSize(lines) * 1.1 * lines.length).toBeLessThanOrEqual(300);
    }
  });
});

describe('renderOg 프로젝트', { timeout: 30_000 }, () => {
  test.each(['#22a6aa', '#0066cc', '#3182f6', '#f0603f'])('대표색 %s는 1200×630 PNG', async (color) => {
    expectPng(
      await renderOg({ kind: 'project', color, lines: ['예시 큰 표제', '두 번째 줄'], title: '예시 프로젝트', label: '예시 웹' }),
    );
  });
  test('표제가 제목과 같아도 만든다', async () => {
    expectPng(await renderOg({ kind: 'project', color: '#0066cc', lines: ['예시 웹앱'], title: '예시 웹앱', label: '예시 웹' }));
  });
});
