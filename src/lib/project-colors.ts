// 대표색 하나에서 지면 색을 계산한다.
// 편집기 브라우저 번들에도 들어갈 수 있어 이 파일은 아무것도 import하지 않는다.

export type Hex = string; // '#rrggbb'
export type Palette = { deep: Hex; pale: Hex; onDeep: Hex; title: Hex };

const PAPER = '#fff7f4';
const INK = '#121212';

const channels = (hex: Hex): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(hex: Hex): number {
  const [r, g, b] = channels(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const gray = (ink: number) => `color-mix(in srgb, var(--ink) ${ink}%, var(--paper))`;

/** 대표색이 없는 초안과 공개 예정에 쓰는 무채색. CSS 안에서만 쓴다. */
export const GRAY_PALETTE: Palette = { deep: gray(30), pale: gray(14), onDeep: 'var(--ink)', title: 'var(--ink)' };

/** WCAG 대비(1~21). */
export function contrast(a: Hex, b: Hex): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** 대표색 `ratio` + 나머지는 `base`. */
function mix(color: Hex, base: Hex, ratio: number): Hex {
  const under = channels(base);
  const mixed = channels(color).map((v, i) => Math.round(v * ratio + under[i] * (1 - ratio)));
  return '#' + mixed.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** 거의 검정인 대표색 면에서는 앱의 검은 화면이 바탕에 붙는다. 그때만 화면 테두리 색(바탕과 3:1 이상)을 준다. */
export function screenLine(deep: Hex): Hex | null {
  const color = deep.toLowerCase();
  return contrast(color, '#000000') < 1.4 ? mix(color, PAPER, 0.55) : null;
}

export function paletteOf(deep: Hex): Palette {
  const color = deep.toLowerCase();
  return {
    deep: color,
    pale: mix(color, PAPER, 0.16),
    // 흰색과 검정 중 하나는 어떤 색에서도 4.5:1 이상이다.
    onDeep: ['#ffffff', INK, '#000000'].find((c) => contrast(c, color) >= 4.5)!,
    title: contrast(color, PAPER) >= 3 ? color : INK,
  };
}
