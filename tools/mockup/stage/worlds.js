// 대표색 하나에서 3D 세트의 색을 만든다. three를 쓰지 않는 순수 함수다(단위 테스트가 읽는다).
const HEX = /^#[0-9a-f]{6}$/i;
const PAPER = '#fff7f4';

/**
 * 점토 바닥의 재질 색. 빛을 받아 찍힌 밝은 바닥이 대표색이 되도록 재어서 정했다(README "바닥색 맞추기").
 * 없는 색은 floorGuess()로 어림한다.
 */
const FLOOR = {
  '#22a6aa': '#34a9ad',
  '#1d1d1f': '#1b1b1d',
  '#3182f6': '#2e8eff',
  '#f0603f': '#ff6a45',
};

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
/** a와 b를 섞는다. t는 b의 몫(0~1). */
export const mix = (a, b, t) => hex(rgb(a).map((v, i) => v * (1 - t) + rgb(b)[i] * t));

const toLinear = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const fromLinear = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export const linear = (h) => rgb(h).map(toLinear);
export const fromLinearRgb = (c) => hex(c.map((v) => fromLinear(Math.max(0, Math.min(1, v)))));

/** sRGB 색 코드 → CIELAB(D65). */
export function lab(h) {
  const [r, g, b] = linear(h);
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** 두 색(LAB 또는 색 코드)의 CIEDE2000 차이. */
export function deltaE(p, q) {
  const [L1, a1, b1] = typeof p === 'string' ? lab(p) : p;
  const [L2, a2, b2] = typeof q === 'string' ? lab(q) : q;
  const rad = Math.PI / 180;
  const cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 0.5 * (1 - Math.sqrt(cm ** 7 / (cm ** 7 + 25 ** 7)));
  const [A1, A2] = [a1 * (1 + g), a2 * (1 + g)];
  const [C1, C2] = [Math.hypot(A1, b1), Math.hypot(A2, b2)];
  const ang = (a, b) => (a || b ? (Math.atan2(b, a) / rad + 360) % 360 : 0);
  const [h1, h2] = [ang(A1, b1), ang(A2, b2)];
  let dh = C1 * C2 ? h2 - h1 : 0;
  if (dh > 180) dh -= 360;
  else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh / 2) * rad);
  const L = (L1 + L2) / 2;
  const C = (C1 + C2) / 2;
  let H = h1 + h2;
  if (C1 * C2) H = Math.abs(h1 - h2) <= 180 ? H / 2 : H < 360 ? (H + 360) / 2 : (H - 360) / 2;
  const T = 1 - 0.17 * Math.cos((H - 30) * rad) + 0.24 * Math.cos(2 * H * rad)
    + 0.32 * Math.cos((3 * H + 6) * rad) - 0.2 * Math.cos((4 * H - 63) * rad);
  const sl = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
  const sc = 1 + 0.045 * C;
  const sh = 1 + 0.015 * C * T;
  const rt = -2 * Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((H - 275) / 25) ** 2)) * rad);
  return Math.sqrt(((L2 - L1) / sl) ** 2 + ((C2 - C1) / sc) ** 2 + (dH / sh) ** 2 + rt * ((C2 - C1) / sc) * (dH / sh));
}

/** 재어 두지 않은 색의 바닥 재질을 어림한다(재어 둔 색들의 평균 배율). */
const floorGuess = (deep) => fromLinearRgb(linear(deep).map((v) => v * 1.08 + 0.004));

/** 대표색 → 3D 세트에 쓰는 색 묶음. given은 바닥색을 맞출 때 시험할 재질 색. */
export function worldOf(color, given) {
  if (!HEX.test(color ?? '')) throw new Error(`대표색은 #rrggbb로 적어야 해요: ${color}`);
  const deep = color.toLowerCase();
  const floor = given ?? FLOOR[deep] ?? floorGuess(deep);
  const pale = mix(PAPER, deep, 0.16);
  // 거의 검은 대표색: 기기와 자판을 바닥보다 밝게 해서 묻히지 않게 한다(대표색은 그대로)
  const dark = lab(deep)[0] < 20;
  return {
    deep,
    pale,
    dark,
    /** 실물 소품의 대표색. 거의 검은 색은 그대로 쓰면 결이 사라지고 새까맣게 찍혀 조금 밝힌다 */
    goods: dark ? mix(deep, '#ffffff', 0.13) : deep,
    measured: deep in FLOOR,
    /** 대표색 한 가지로 된 점토 */
    brand: {
      floor,
      device: mix(floor, '#ffffff', dark ? 0.2 : 0.05),
      key: mix(floor, '#ffffff', dark ? 0.36 : 0.13),
      // 검은 바닥에서는 하늘빛을 뒤쪽에 몰아 기기와 소품의 가장자리를 살린다
      sky: dark ? '#ffffff' : mix('#ffffff', deep, 0.14),
      ...(dark && { low: '#3c3c40' }),
      fill: dark ? 0.66 : 0.38,
      accent: mix(deep, '#ffffff', 0.72),
    },
    /** 밝은 점토. 대표색은 소품 끝(accent)에 */
    light: { floor: '#f0e8e4', device: '#e4dbd7', key: '#f3ece9', sky: '#fff6f2', fill: 0.62, accent: deep },
    /** 미색 바탕의 단독 오브제. finish가 바탕을 종이색으로 맞춘다 */
    paper: { floor: '#ffffff', device: mix(deep, '#000000', 0.12), key: mix(deep, '#ffffff', dark ? 0.16 : 0.04), sky: '#ffffff', fill: 0.62, accent: deep },
  };
}
