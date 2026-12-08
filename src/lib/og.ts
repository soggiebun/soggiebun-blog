import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { getTopic, type TopicId } from './topics';

export type OgInput =
  | { kind: 'post'; topic: TopicId; coverText: string; title: string }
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

function postTree(input: Extract<OgInput, { kind: 'post' }>): El {
  const t = getTopic(input.topic);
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
      backgroundColor: t.coverBg,
      color: t.coverFg,
    },
    [
      el('div', { fontFamily: `${MONO}, ${SANS}`, fontWeight: 500, fontSize: 28, display: 'flex' }, `SOGGIEBUN · ${t.label}`),
      el(
        'div',
        {
          fontFamily: `${SERIF}, ${SANS}`,
          fontWeight: 700,
          fontSize: 96,
          lineHeight: 1.1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        },
        coverLines(input.coverText).map((line) => el('div', { display: 'flex', wordBreak: 'keep-all' }, line)),
      ),
      el('div', { display: 'flex', flexDirection: 'column' }, [
        el('div', { display: 'flex', height: 1, backgroundColor: t.coverFg, marginBottom: 24 }),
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
          input.title,
        ),
      ]),
    ],
  );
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
  const tree = input.kind === 'post' ? postTree(input) : defaultTree();
  const svg = await satori(tree as never, { width: WIDTH, height: HEIGHT, fonts: loadFonts() });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng();
  return new Uint8Array(png.buffer, png.byteOffset, png.byteLength);
}
