import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { getTopic, type TopicId } from './topics';
import { paletteOf, type Hex } from './project-colors';
import { nameBesideHeadline, widestEms } from './projects';

export type OgInput =
  | { kind: 'post'; topic: TopicId; coverText: string; title: string }
  | { kind: 'project'; color: Hex; lines: string[]; title: string; label: string }
  | { kind: 'default' };

const WIDTH = 1200;
const HEIGHT = 630;
const PAPER = '#fff7f4';
const INK = '#121212';

const SERIF = 'Literata';
const MONO = 'DM Mono';
const SANS = 'SUIT';

// satori는 woff2·가변 폰트를 못 읽으므로 static woff/ttf를 쓴다. 빌드 때만 읽는다.
const fontFile = (rel: string) => readFileSync(resolve(process.cwd(), 'node_modules', rel));

let fontsCache: Parameters<typeof satori>[1]['fonts'] | undefined;
function loadFonts() {
  fontsCache ??= [
    { name: SERIF, data: fontFile('@fontsource/literata/files/literata-latin-700-normal.woff'), weight: 700, style: 'normal' },
    { name: MONO, data: fontFile('@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff'), weight: 500, style: 'normal' },
    { name: SANS, data: fontFile('@sun-typeface/suit/fonts/static/ttf/SUIT-Bold.ttf'), weight: 700, style: 'normal' },
  ];
  return fontsCache;
}

type El = { type: string; props: { style?: Record<string, unknown>; children?: unknown } };
const el = (type: string, style: Record<string, unknown>, children?: unknown): El => ({
  type,
  props: { style, children },
});

// 줄마다 별도 요소로 쌓기 위해 \n으로 나눈다. 빈 줄은 높이를 유지하려 공백 한 칸으로 둔다.
export function coverLines(text: string): string[] {
  return text.split(/\r?\n/).map((l) => (l === '' ? ' ' : l));
}

type Card = {
  bg: string;
  fg: string;
  label: string;
  lines: string[];
  fontSize: number;
  title: string | null; // null이면 아래 선만 남긴다
};

/** 글과 프로젝트가 함께 쓰는 배치: 위 글자, 가운데 큰 표제, 선 아래 제목. */
function cardTree(card: Card): El {
  return el(
    'div',
    {
      width: WIDTH,
      height: HEIGHT,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      boxSizing: 'border-box',
      padding: 64,
      backgroundColor: card.bg,
      color: card.fg,
    },
    [
      el('div', { fontFamily: `${MONO}, ${SANS}`, fontWeight: 500, fontSize: 28, display: 'flex' }, `SOGGIEBUN · ${card.label}`),
      el(
        'div',
        {
          fontFamily: `${SERIF}, ${SANS}`,
          fontWeight: 700,
          fontSize: card.fontSize,
          lineHeight: 1.1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        },
        card.lines.map((line) => el('div', { display: 'flex', wordBreak: 'keep-all' }, line)),
      ),
      el('div', { display: 'flex', flexDirection: 'column' }, [
        el('div', { display: 'flex', height: 1, backgroundColor: card.fg, marginBottom: 24 }),
        card.title !== null &&
          el(
            'div',
            {
              fontFamily: SANS,
              fontWeight: 700,
              fontSize: 36,
              lineHeight: 1.3,
              wordBreak: 'keep-all',
              lineClamp: 2,
              display: 'block',
            },
            card.title,
          ),
      ]),
    ],
  );
}

function postCard(input: Extract<OgInput, { kind: 'post' }>): Card {
  const t = getTopic(input.topic);
  return { bg: t.coverBg, fg: t.coverFg, label: t.label, lines: coverLines(input.coverText), fontSize: 96, title: input.title };
}

/** 프로젝트 표제의 글자 크기: 가장 긴 줄은 폭(1072)에, 모든 줄은 표제 자리 높이(300)에 들어간다. */
export function projectFontSize(lines: string[]): number {
  // widestEms는 자간 -0.04em을 뺀 값이라, 자간이 없는 여기서는 글자 수만큼 다시 더한다.
  const widest = Math.max(...lines.map((line) => widestEms([line]) + 0.04 * [...line].length));
  return Math.floor(Math.min(96, (WIDTH - 2 * 64) / widest, 300 / (lines.length * 1.1)));
}

function projectCard({ color, lines, title, label }: Extract<OgInput, { kind: 'project' }>): Card {
  const { deep, onDeep } = paletteOf(color);
  return {
    bg: deep,
    fg: onDeep,
    label,
    lines,
    fontSize: projectFontSize(lines),
    title: nameBesideHeadline({ title, headline: lines.join('\n') }),
  };
}

function defaultTree(): El {
  return el(
    'div',
    {
      width: WIDTH,
      height: HEIGHT,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: PAPER,
      color: INK,
    },
    [
      el('div', { fontFamily: `${SERIF}, ${SANS}`, fontWeight: 700, fontSize: 120, display: 'flex' }, 'soggiebun'),
      el('div', { fontFamily: `${MONO}, ${SANS}`, fontWeight: 500, fontSize: 32, marginTop: 24, display: 'flex' }, 'DEV NOTES · SINCE 2026'),
    ],
  );
}

export async function renderOg(input: OgInput): Promise<Uint8Array> {
  const tree =
    input.kind === 'default' ? defaultTree() : cardTree(input.kind === 'post' ? postCard(input) : projectCard(input));
  const svg = await satori(tree as never, { width: WIDTH, height: HEIGHT, fonts: loadFonts() });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng();
  return new Uint8Array(png.buffer, png.byteOffset, png.byteLength);
}
