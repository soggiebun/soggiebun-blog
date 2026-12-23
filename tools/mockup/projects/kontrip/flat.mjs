// "접근"의 지도 화면과 첫 화면(web1)의 여행 코스 화면을 둥근 창에 담아 옅은 배경 위에 반듯하게 놓는다.
// 저장소 맨 위에서: node tools/mockup/projects/kontrip/flat.mjs
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const PUBLIC = '../../../../public/images/portfolio/kontrip/';

// cursor는 1440×900 화면 좌표다.
const PICTURES = [
  { out: 'approach/media/image.webp', screen: 'web-1', size: [1920, 1080], width: 1408, cursor: [974, 440] },
  { out: 'screens/web1/image.webp', screen: 'web-2', size: [1920, 1200], width: 1600, cursor: [528, 594] },
];

async function draw({ out, screen, size: [W, H], width: w, cursor: [cx, cy] }) {
  const h = (w * 900) / 1440;
  const [bar, r] = [44, 18]; // 창 윗줄 높이, 모서리
  const x = (W - w) / 2;
  const y = (H - h - bar) / 2 - 6;
  const k = w / 1440;

  const svg = (body, sw = W, sh = H) =>
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}">${body}</svg>`);
  const shadow = (dx, dy, blur, opacity) =>
    sharp(svg(`<rect x="${x + dx}" y="${y + dy}" width="${w - dx * 2}" height="${h + bar}" rx="${r}" fill="#26324a" fill-opacity="${opacity}"/>`))
      .blur(blur)
      .png()
      .toBuffer();

  const dots = ['#ed6a5e', '#f4bf4f', '#61c554']
    .map((c, i) => `<circle cx="${x + 28 + i * 24}" cy="${y + bar / 2}" r="7" fill="${c}"/>`)
    .join('');
  const frame = svg(
    `<path d="M${x} ${y + bar}V${y + r}a${r} ${r} 0 0 1 ${r} -${r}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + bar}z" fill="#fff"/>` +
      `<path d="M${x} ${y + bar - 0.5}H${x + w}" stroke="#e6e9ef"/>${dots}`,
  );
  const cursor = svg(
    `<path transform="translate(${x + cx * k} ${y + bar + cy * k}) scale(1.5)" d="M0 0L7.5 21L11.2 12.2L20 8.5z" fill="#20242c" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`,
  );
  const corners = svg(`<path d="M0 0H${w}V${h - r}a${r} ${r} 0 0 1 -${r} ${r}H${r}a${r} ${r} 0 0 1 -${r} -${r}z"/>`, w, h);

  const app = await sharp(at(`screens/${screen}.png`))
    .resize(w, h)
    .composite([{ input: corners, blend: 'dest-in' }])
    .png()
    .toBuffer();
  const file = at(PUBLIC + out);
  mkdirSync(dirname(file), { recursive: true });
  const info = await sharp({ create: { width: W, height: H, channels: 3, background: '#e1e5ee' } })
    .composite([
      { input: await shadow(60, 44, 40, 0.2) },
      { input: await shadow(0, 6, 14, 0.07) },
      { input: app, left: x, top: y + bar },
      { input: frame },
      { input: cursor },
    ])
    .webp({ quality: 88 })
    .toFile(file);
  console.log(`${out} ${info.width}×${info.height} ${Math.round(info.size / 1024)}KB`);
}

for (const picture of PICTURES) await draw(picture);
