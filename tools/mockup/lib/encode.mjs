// 프레임 → mp4(H.264, 30fps, crf 18, 소리 없음, 빠른 시작)
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from './clean.mjs';

export function encode(dir, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const bt709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
  ffmpeg('-framerate', '30', '-i', path.join(dir, '%04d.png'), '-vf', 'hqdn3d=1.5:1.5:4:4,format=yuv420p,scale=out_color_matrix=bt709:out_range=tv',
    ...bt709, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', '-an', file);
}
