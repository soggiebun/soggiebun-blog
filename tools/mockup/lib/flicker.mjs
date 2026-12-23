// 영상 바탕이 깜빡이는지 본다: 네 귀퉁이 120px의 평균 밝기를 프레임마다 재고 이웃 프레임과 비교한다
import { execFileSync } from 'node:child_process';
import { ffmpegPath } from './deps.mjs';

const N = 120;

/**
 * 이웃한 프레임보다 limit 넘게 튄 프레임. 0번은 마지막 프레임과 비교한다(영상은 이어서 돈다).
 * 그림자가 지나가며 여러 프레임에 걸쳐 같은 쪽으로 변한 몫은 뺀다.
 */
export function flicker(rows, limit = 0.5) {
  const n = rows.length;
  const step = (i, k) => rows[(i + n) % n][k] - rows[(i - 1 + n) % n][k];
  return rows.flatMap((row, i) => {
    const by = Math.max(...row.map((_, k) => {
      const d = step(i, k);
      const flow = Math.max(0, step(i - 1, k) * Math.sign(d), step(i + 1, k) * Math.sign(d));
      return Math.abs(d) - flow;
    }));
    return by > limit ? [{ frame: i, by: Math.round(by * 100) / 100 }] : [];
  });
}

/** 프레임마다 네 귀퉁이의 평균 밝기(0~255). input은 mp4나 이미지, 또는 '%04d.png' 꼴의 경로. */
export function corners(input) {
  const cut = ['0:0', `iw-${N}:0`, `0:ih-${N}`, `iw-${N}:ih-${N}`];
  const graph = `split=4[a][b][c][d];${cut.map((c, i) => `[${'abcd'[i]}]crop=${N}:${N}:${c}[${'efgh'[i]}]`).join(';')};[e][f][g][h]hstack=4,format=rgb24`;
  const out = execFileSync(ffmpegPath(), ['-loglevel', 'error', '-i', input, '-vf', `format=rgb24,${graph}`, '-f', 'rawvideo', '-'], { maxBuffer: 2 ** 30 });
  const size = N * 4 * N * 3;
  return Array.from({ length: out.length / size }, (_, f) => {
    const sum = [0, 0, 0, 0];
    for (let i = 0; i < size; i++) sum[((i / 3 / N) | 0) % 4] += out[f * size + i];
    return sum.map((v) => v / (N * N * 3));
  });
}

/** 기기 화면(quads: 네 귀퉁이 좌표)이 걸치지 않은 귀퉁이의 번호. 순서는 corners와 같다. */
export function bare(quads, w, h) {
  const inside = (q, x, y) => {
    const side = q.map(([ax, ay], i) => {
      const [bx, by] = q[(i + 1) % q.length];
      return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    });
    return side.every((v) => v >= 0) || side.every((v) => v <= 0);
  };
  return [[0, 0], [w - N, 0], [0, h - N], [w - N, h - N]].flatMap(([x, y], k) => {
    for (let j = 0; j <= N; j += 5) for (let i = 0; i <= N; i += 5) if (quads.some((q) => inside(q, x + i, y + j))) return [];
    return [k];
  });
}

/** 튄 프레임을 한 줄로 적는다. 없으면 빈 글. */
export const report = (list) => (list.length ? `바탕이 튀는 프레임 ${list.length}개 → ${list.slice(0, 12).map((x) => `${x.frame}(${x.by})`).join(', ')}` : '');
