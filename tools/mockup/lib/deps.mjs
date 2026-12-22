// 블로그에 이미 있는 패키지는 블로그 것을 쓴다. 나머지는 이 폴더의 package.json에 있다
import { createRequire } from 'node:module';
import path from 'node:path';

const blog = createRequire(path.resolve(import.meta.dirname, '../../../package.json'));
const own = createRequire(path.resolve(import.meta.dirname, '../package.json'));
export const sharp = blog('sharp');
export const { chromium } = blog('playwright');
/** 설치하지 않았으면 부를 때 알려 준다. */
export const ffmpegPath = () => own('ffmpeg-static');
