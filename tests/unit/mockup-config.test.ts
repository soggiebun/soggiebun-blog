import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { shotLayout, type SectionKey } from '../../src/lib/projects';
import { checkProject, loadProject, mixProblems, outputOf, playOf } from '../../tools/mockup/lib/project.mjs';
import { SLOTS, TYPES, project2d, sceneOf, screenCorners } from '../../tools/mockup/stage/scenes.js';
import { deltaE, worldOf } from '../../tools/mockup/stage/worlds.js';

const ROOT = join(process.cwd(), 'tools/mockup/projects');
const KINDS = ['web', 'mobile'] as const;
const BRANDS = ['#22a6aa', '#1d1d1f', '#3182f6', '#f0603f'];
const ratio = (text: string) => {
  const [w, h] = text.split('/').map(Number);
  return w / h;
};

/** 규칙을 모두 지키는 웹앱형 설정. */
const good = () => ({
  slug: 'demo',
  kind: 'web',
  color: '#22a6aa',
  lifts: { 'web-1': [{ kind: 'box', x: 10, y: 10, w: 100, h: 50, r: 8, z: 12, tap: true }] } as Record<string, any[]>,
  play: { problem: ['web-1', 'web-2'], choice1: ['phone-1', 'phone-2'] } as Record<string, any[]>,
  shots: {
    problem: { type: 'material' },
    goals: { type: 'object' },
    approach: { type: 'exploded' },
    choice1: { type: 'clay' },
    choice2: { type: 'macro' },
    gallery: { type: 'lineup' },
    result: { type: 'shadow' },
    objectImage: { type: 'object' },
  } as Record<string, any>,
});
const SCREENS = Object.fromEntries(
  ['web-1', 'web-2', 'phone-1', 'phone-2', 'phone-3'].map((n) => [
    n,
    n.startsWith('web') ? { w: 2880, h: 1800 } : { w: 1170, h: 2532 },
  ]),
);

describe('색 세트', () => {
  test('대표색 하나로 대표색 세트와 밝은 세트를 만든다', () => {
    const w = worldOf('#22A6AA');
    expect(w.deep).toBe('#22a6aa');
    expect(w.brand.floor).toMatch(/^#[0-9a-f]{6}$/);
    expect(w.light.floor).toMatch(/^#[0-9a-f]{6}$/);
    expect(w.light.accent).toBe('#22a6aa');
    expect(w.pale).toBe('#dceae8');
  });
  test('잘못된 색은 받지 않는다', () => {
    expect(() => worldOf('teal')).toThrow('teal');
  });
  test('CIEDE2000을 표준 예제와 같게 계산한다', () => {
    expect(deltaE([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 3);
    expect(deltaE([60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387])).toBeCloseTo(1.2644, 3);
  });
});

describe('장면', () => {
  test('여덟 유형이 모두 있다', () => {
    expect([...TYPES].sort()).toEqual(
      ['clay', 'exploded', 'lineup', 'macro', 'material', 'object', 'reflection', 'shadow'],
    );
  });

  test.each(KINDS)('%s: 칸별 출력 비율이 상세 화면과 같다', (kind) => {
    for (const [slot, { size, video }] of Object.entries(SLOTS[kind]) as [string, any][]) {
      if (slot === 'objectImage') {
        expect(size[0]).toBe(size[1]);
        continue;
      }
      const layout = shotLayout(kind, slot as SectionKey)!;
      expect(size[0] / size[1], slot).toBeCloseTo(ratio(layout.ratio), 2);
      expect(size[0], slot).toBe(layout.width === 'full' ? 1920 : 1280);
      expect(video[0] / video[1], slot).toBeCloseTo(ratio(layout.ratio), 2);
    }
  });

  test('어느 유형을 어느 칸에 넣어도 기기 화면이 사진 안에 들어온다', () => {
    for (const kind of KINDS)
      for (const slot of Object.keys(SLOTS[kind]))
        for (const type of TYPES.filter((t) => t !== 'macro'))
          for (const screens of [['web-1'], ['phone-1'], ['web-1', 'phone-1'], ['phone-1', 'phone-2', 'phone-3']]) {
            if (type === 'object' && screens.length > 1) continue;
            const s = sceneOf({ ...good(), kind, play: {}, shots: { [slot]: { type, screens } } }, slot);
            // 첫 화면의 가운데와 위쪽 모서리는 늘 보인다(아래쪽은 일부러 잘라 내기도 한다)
            const quad = screenCorners(s.devices[0]).map((p) => project2d(s.cam, p, s.size[0] / s.size[1]));
            const cx = quad.reduce((a, p) => a + p[0], 0) / 4;
            const cy = quad.reduce((a, p) => a + p[1], 0) / 4;
            const where = `${kind} ${slot} ${type} ${screens}`;
            expect(Math.abs(cx), where).toBeLessThan(1);
            expect(Math.abs(cy), where).toBeLessThan(0.8);
          }
  });

  test('영상 화면은 첫 기기에서 이어지고 나머지 화면은 다른 기기에 놓인다', () => {
    const p = good();
    p.shots.problem = { type: 'material', screens: ['web-1', 'phone-1'] };
    const s = sceneOf(p, 'problem');
    expect(s.devices.map((d: any) => d.screen)).toEqual(['web-1', 'phone-1']);
    expect(s.devices[0].play.map((x: any) => x.screen)).toEqual(['web-1', 'web-2']);
    expect(s.dur).toBeCloseTo(7.2);
  });

  test.each([2, 3, 4])('서로 기댄 휴대폰 %i대는 옆 기기와 바닥에 닿고, 뜨거나 파고들지 않는다', (n) => {
    const screens = Array.from({ length: n }, (_, i) => `phone-${i + 1}`);
    const p = { ...good(), kind: 'mobile', play: {}, shots: { choice2: { type: 'lineup', arrange: 'lean', screens } } };
    const phones = sceneOf(p, 'choice2').devices.map((d: any) => ({ x: d.p[0], z: d.p[2], a: ((d.spin ?? 0) * Math.PI) / 180 }));
    phones.sort((a: any, b: any) => a.x - b.x);
    const [w, h, r] = [2.08, 4.35, 0.575]; // 기기 반폭, 반높이, 모서리 반지름(mock.js의 phone)
    // 기기 둘레의 점
    const edge = (d: any) =>
      Array.from({ length: 4000 }, (_, i) => {
        const t = (i / 4000) * Math.PI * 2;
        const far = (1 / Math.max(Math.abs(Math.cos(t)) / w, Math.abs(Math.sin(t)) / h)) * 1;
        const [cx, cy] = [Math.max(-(w - r), Math.min(w - r, Math.cos(t) * far)), Math.max(-(h - r), Math.min(h - r, Math.sin(t) * far))];
        const [dx, dy] = [Math.cos(t) * far - cx, Math.sin(t) * far - cy];
        const k = r / Math.hypot(dx, dy);
        const [x, y] = [cx + dx * k, cy + dy * k];
        return [d.x + x * Math.cos(d.a) - y * Math.sin(d.a), d.z + x * Math.sin(d.a) + y * Math.cos(d.a)];
      });
    // 점에서 기기 둘레까지의 거리(안쪽은 음수)
    const gap = (d: any, [px, pz]: number[]) => {
      const [X, Z] = [px - d.x, pz - d.z];
      const [x, y] = [Math.abs(X * Math.cos(d.a) + Z * Math.sin(d.a)) - (w - r), Math.abs(-X * Math.sin(d.a) + Z * Math.cos(d.a)) - (h - r)];
      return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - r;
    };
    for (const d of phones) expect(Math.abs(Math.min(...edge(d).map((q) => q[1])))).toBeLessThan(0.03);
    for (let i = 1; i < n; i++) expect(Math.abs(Math.min(...edge(phones[i]).map((q) => gap(phones[i - 1], q))))).toBeLessThan(0.015);
  });

  test('모르는 유형은 이름을 알려 준다', () => {
    expect(() => sceneOf({ ...good(), shots: { goals: { type: 'neon' } } }, 'goals')).toThrow('neon');
  });
});

describe('영상 길이', () => {
  test('글자만 쓰면 기본 시간, 객체로 쓰면 적은 시간을 쓴다', () => {
    const p = good();
    p.play = { choice1: ['phone-1', { screen: 'phone-2', seconds: 3 }] };
    expect(playOf(p, 'choice1')).toEqual([
      { screen: 'phone-1', t: 3.2 },
      { screen: 'phone-2', t: 3 },
    ]);
  });
  test('화면 분해는 한 장으로도 6초를 넘긴다', () => {
    const p = good();
    p.play = { approach: ['web-1'] };
    expect(playOf(p, 'approach')[0].t).toBeGreaterThanOrEqual(6);
  });
});

describe('섞는 규칙', () => {
  const mix = (types: string[]) =>
    mixProblems('web', Object.fromEntries(types.map((type, i) => [Object.keys(good().shots)[i], { type }]))).join('\n');

  test('같은 유형이 이어지면 칸 이름을 알려 준다', () => {
    expect(mix(['material', 'object', 'object', 'clay', 'macro', 'lineup', 'shadow'])).toMatch(/goals.*approach.*object/);
  });
  test('점토 세트는 한 번만 쓴다', () => {
    expect(mix(['clay', 'object', 'exploded', 'clay', 'macro', 'lineup', 'shadow'])).toContain('점토');
  });
  test('다섯 가지보다 적으면 알려 준다', () => {
    expect(mix(['material', 'object', 'material', 'object', 'macro', 'object', 'macro'])).toContain('3가지');
  });
  test('목업이 다섯 장보다 적으면 유형이 모두 달라야 한다', () => {
    const four = (...types: string[]) =>
      mixProblems('web', {
        ...Object.fromEntries(['goals', 'approach', 'choice1', 'gallery'].map((slot, i) => [slot, { type: types[i] }])),
        objectImage: { type: 'object' },
      });
    expect(four('shadow', 'lineup', 'clay', 'exploded')).toEqual([]);
    expect(four('shadow', 'lineup', 'shadow', 'exploded').join()).toMatch(/3가지.*4가지 이상/);
  });
  test('다섯 장이면 다섯 가지, 일곱 장이어도 다섯 가지면 된다', () => {
    expect(mix(['material', 'object', 'exploded', 'macro', 'object'])).toMatch(/4가지.*5가지 이상/);
    expect(mix(['material', 'object', 'exploded', 'macro', 'lineup', 'macro', 'object'])).toBe('');
  });
  test('다음 프로젝트용 이미지는 세지 않는다', () => {
    expect(mixProblems('web', { ...good().shots, result: { type: 'object' } })).toEqual([]);
  });
  test('견본은 규칙에서 뺀다', () => {
    const p = { ...good(), slug: 'sample-web' };
    p.shots.problem = { type: 'clay' };
    expect(checkProject(p, SCREENS)).toEqual([]);
  });
});

describe('설정 검사', () => {
  const errors = (edit: (p: ReturnType<typeof good>) => void, screens: Record<string, { w: number; h: number }> = SCREENS) => {
    const p = good();
    edit(p);
    return checkProject(p, screens).join('\n');
  };

  test('올바른 설정은 통과한다', () => {
    expect(errors(() => {})).toBe('');
  });
  test('없는 화면의 이름을 알려 준다', () => {
    const { 'web-2': _, ...rest } = SCREENS;
    expect(errors(() => {}, rest)).toContain('web-2');
    expect(errors((p) => (p.shots.result.screens = ['phone-9']))).toContain('phone-9');
    expect(errors((p) => (p.lifts['web-7'] = []))).toContain('web-7');
  });
  test('screens를 적지 않아 기본값으로 쓰이는 화면도 없으면 알려 준다', () => {
    const without = (name: string) => Object.fromEntries(Object.entries(SCREENS).filter(([n]) => n !== name));
    // lineup 기본값은 다섯 장, 모바일은 세 장
    expect(errors(() => {}, without('phone-3'))).toMatch(/shots\.gallery.*phone-3\.png/);
    // 나머지 유형은 web-1 또는 phone-1
    const noPlay = (p: ReturnType<typeof good>) => {
      p.play = {};
      p.lifts = {};
    };
    expect(errors(noPlay, without('web-1'))).toMatch(/shots\.goals.*web-1\.png/);
    expect(errors(noPlay, without('phone-1'))).toMatch(/shots\.choice1.*phone-1\.png/);
    const p = { ...good(), kind: 'mobile', play: {}, lifts: {}, shots: { choice2: { type: 'lineup' } } };
    expect(checkProject(p, without('phone-2')).join('\n')).toMatch(/shots\.choice2.*phone-2\.png/);
  });
  test('slug는 영문 소문자, 숫자, 붙임표만 받는다', () => {
    for (const slug of ['../demo', 'Demo', 'a/b', '']) expect(() => loadProject(slug), slug).toThrow('slug');
  });
  test('화면은 다섯 장보다 많아도 된다', () => {
    expect(
      errors((p) => (p.shots.result.screens = ['phone-5']), { ...SCREENS, 'phone-5': { w: 1170, h: 2532 } }),
    ).toBe('');
  });
  test('화면 밖 좌표는 화면 이름과 순서를 알려 준다', () => {
    expect(errors((p) => (p.lifts['web-1'][0].x = 1400))).toMatch(/web-1.*0번/);
  });
  test('받침 조각은 앞에 있어야 한다', () => {
    expect(errors((p) => (p.lifts['web-1'][0].on = 0))).toContain('on');
  });
  test('비율이 다르거나 작은 캡처를 알려 준다', () => {
    expect(errors(() => {}, { ...SCREENS, 'web-1': { w: 2880, h: 1600 } })).toContain('비율');
    expect(errors(() => {}, { ...SCREENS, 'web-1': { w: 1440, h: 900 } })).toContain('2배');
  });
  test('모르는 유형, 재질, 소품, 그림자, 칸 이름을 알려 준다', () => {
    expect(errors((p) => (p.shots.goals.type = 'neon'))).toContain('neon');
    expect(errors((p) => (p.shots.problem.surface = 'lava'))).toContain('lava');
    expect(errors((p) => (p.shots.problem.props = ['robot']))).toContain('robot');
    expect(errors((p) => (p.shots.result.shadow = 'cat'))).toContain('cat');
    expect(errors((p) => (p.shots.intro = { type: 'clay' }))).toContain('intro');
    expect(errors((p) => (p.shots.problem.sufrace = 'oak'))).toContain('sufrace');
  });
  test('그 유형에서 쓰지 않는 항목을 알려 준다', () => {
    expect(errors((p) => (p.shots.choice1.props = ['mug']))).toMatch(/choice1.*props.*clay/);
    expect(errors((p) => (p.shots.goals.shadow = 'leaves'))).toMatch(/goals.*shadow.*object/);
    expect(errors((p) => (p.shots.choice2.focus = [2000, 10]))).toMatch(/choice2.*focus.*화면 밖/);
  });
  test('화면 분해에서 띄울 조각을 고르면 받침 번호도 맞춰 옮긴다', () => {
    const p = good();
    p.lifts['web-1'].push({ kind: 'box', x: 200, y: 10, w: 100, h: 50, z: 12 }, { kind: 'dome', x: 210, y: 20, w: 20, h: 20, z: 40, on: 1 });
    p.shots.approach = { type: 'exploded', pieces: { 'web-1': [1, 2] } };
    expect(checkProject(p, SCREENS)).toEqual([]);
    expect(sceneOf(p, 'approach').lifts['web-1'].map((l: any) => [l.x, l.on])).toEqual([[200, undefined], [210, 0]]);
    expect(sceneOf(p, 'result').lifts['web-1']).toHaveLength(3);
    p.shots.approach.pieces = { 'web-1': [2] };
    expect(checkProject(p, SCREENS).join()).toMatch(/approach.*2번.*받침 1번/);
    p.shots.approach.pieces = { 'web-1': [9] };
    expect(checkProject(p, SCREENS).join()).toMatch(/approach.*9번/);
  });
  test('다른 유형에서도 pieces를 비워 그 칸의 화면만 평평하게 할 수 있다', () => {
    const p = good();
    p.shots.gallery.pieces = Object.fromEntries(Object.keys(SCREENS).map((n) => [n, []]));
    expect(checkProject(p, SCREENS)).toEqual([]);
    expect(Object.values(sceneOf(p, 'gallery').lifts).flat()).toEqual([]);
    expect(sceneOf(p, 'result').lifts['web-1']).toHaveLength(1);
  });
  test('pieces에 그 칸에 나오지 않는 화면을 적으면 이름과 나오는 화면을 알려 준다', () => {
    expect(errors((p) => (p.shots.approach.pieces = { 'phone-1': [0] }))).toMatch(/shots\.approach.*phone-1.*나오지 않는.*web-1/);
    expect(errors((p) => (p.shots.approach.pieces = { 'web-1': [0] }))).toBe('');
    // 영상에 나오는 화면은 모두 이 칸의 화면이다
    expect(
      errors((p) => {
        p.lifts['web-2'] = [{ ...p.lifts['web-1'][0] }];
        p.play = { approach: ['web-1', 'web-2'] };
        p.shots.approach.pieces = { 'web-2': [0] };
      }),
    ).toBe('');
  });
  test.each([[1], ['0'], [null], [{ 0: true }]])('pieces의 값이 배열이 아니면 적는 법을 알려 준다: %j', (value) => {
    expect(errors((p) => (p.shots.approach.pieces = { 'web-1': value }))).toMatch(/shots\.approach.*web-1.*\[0, 1\]/);
  });
  test.each([[[0]], ['web-1'], [3], [null]])('pieces 자체가 화면별 묶음이 아니면 적는 법을 알려 준다: %j', (value) => {
    expect(errors((p) => (p.shots.approach.pieces = value))).toMatch(/shots\.approach.*pieces.*"web-1": \[0, 1\]/);
  });
  test('쓰는 칸만 적어도 되고, 그 칸이 쓰는 화면만 있으면 된다', () => {
    const p = {
      slug: 'demo',
      kind: 'web',
      color: '#3182f6',
      shots: {
        goals: { type: 'shadow' },
        approach: { type: 'lineup', screens: ['web-1', 'phone-1'] },
        choice1: { type: 'clay' },
        gallery: { type: 'exploded' },
      } as Record<string, any>,
    };
    const { 'web-1': web, 'phone-1': phone } = SCREENS;
    expect(checkProject(p, { 'web-1': web, 'phone-1': phone })).toEqual([]);
    // 점토 세로 칸의 기본 화면은 phone-1이다. 그 칸이 있을 때만 필요하다
    p.shots.approach.screens = ['web-1'];
    expect(checkProject(p, { 'web-1': web }).join('\n')).toMatch(/shots\.choice1.*phone-1\.png/);
    delete p.shots.choice1;
    expect(checkProject(p, { 'web-1': web })).toEqual([]);
  });
  test('shots에 칸이 하나도 없으면 알려 준다', () => {
    for (const shots of [{}, undefined])
      expect(checkProject({ ...good(), play: {}, shots }, SCREENS).join('\n')).toMatch(/shots에 .*하나 이상/);
  });
  test('play에만 있고 shots에 없는 칸은 이름과 고치는 법을 알려 준다', () => {
    expect(errors((p) => delete p.shots.problem)).toMatch(/play\.problem.*shots에도 problem/);
    expect(errors((p) => (p.play.objectImage = ['web-1']))).toMatch(/play\.objectImage.*영상을 넣을 수 없는 칸/);
    expect(errors((p) => (p.play.intro = ['web-1']))).toMatch(/play\.intro.*영상을 넣을 수 없는 칸/);
  });
  test('영상은 6~10.2초이고, 화면 분해가 아니면 두 장이 필요하다', () => {
    expect(errors((p) => (p.play.problem = ['web-1']))).toContain('두 장');
    expect(errors((p) => (p.play.problem = ['web-1', { screen: 'web-2', seconds: 9 }]))).toContain('10.2');
    expect(errors((p) => (p.play.problem = ['web-1', 'phone-1']))).toContain('같은 종류');
    expect(errors((p) => (p.play = { approach: ['web-1'] }))).toBe('');
  });
});

test('출력 경로는 편집기와 같고 견본은 public에 넣지 않는다', () => {
  const at = (slug: string, slot: string, kind: 'image' | 'video') => outputOf(slug, slot, kind).replaceAll('\\', '/');
  expect(at('demo', 'problem', 'video')).toMatch(/\/public\/images\/portfolio\/demo\/problem\/media\/video\.mp4$/);
  expect(at('demo', 'goals', 'image')).toMatch(/\/public\/images\/portfolio\/demo\/goals\/media\/image\.webp$/);
  expect(at('demo', 'objectImage', 'image')).toMatch(/\/public\/images\/portfolio\/demo\/objectImage\.webp$/);
  expect(at('sample-web', 'problem', 'image')).toMatch(/\/tools\/mockup\/\.work\/out\/sample-web\/problem\/media\/image\.webp$/);
});

describe('대표색 바닥', () => {
  test('거의 검은 대표색에서는 기기와 자판이 바닥과 구분되고 가장자리 빛을 더한다', () => {
    const { brand } = worldOf('#1d1d1f');
    expect(deltaE(brand.device, brand.floor)).toBeGreaterThan(8);
    expect(deltaE(brand.key, brand.device)).toBeGreaterThan(5);
    // 뒤쪽(sky)이 앞쪽(low)보다 밝아 가장자리에 빛이 걸린다
    expect(deltaE(brand.sky, brand.low!)).toBeGreaterThan(40);
    expect(worldOf('#22a6aa').brand.low).toBeUndefined();
  });
  test.each(BRANDS)('%s: 재질 색을 따로 재어 두었다', (color) => {
    expect(worldOf(color).measured).toBe(true);
  });
});

describe('저장소에 있는 설정', () => {
  // project.json을 쓰기 전에 캡처나 시안만 먼저 넣은 앱은 건너뛴다
  const slugs = readdirSync(ROOT).filter((slug) => existsSync(join(ROOT, slug, 'project.json')));
  test('견본 설정이 있다', () => {
    expect(slugs).toEqual(expect.arrayContaining(['sample-web', 'sample-mobile']));
  });
  test.each(slugs)('%s', (slug) => {
    const { project, screens } = loadProject(slug);
    expect(checkProject(project, screens)).toEqual([]);
  });
});
