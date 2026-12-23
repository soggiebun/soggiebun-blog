// 프레임 → mp4(H.264, 30fps, crf 18, 소리 없음, 빠른 시작)
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from './clean.mjs';

export function encode(dir, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const bt709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
  // 색 변환(scale)이 맨 앞에 있어야 한다. 뒤에 두면 다른 표로 한 번 더 바뀌어 프레임보다 어두워진다
  ffmpeg('-framerate', '30', '-i', path.join(dir, '%04d.png'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,hqdn3d=1.5:1.5:4:4',
    ...bt709, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', '-an', file);
}
