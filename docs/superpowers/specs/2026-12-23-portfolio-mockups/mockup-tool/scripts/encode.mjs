// 프레임 → mp4(H.264, 무음, 빠른 시작) + 포스터 webp
import {createRequire} from 'module';import {execFileSync} from 'child_process';import fs from 'fs';
const sharp=createRequire('C:/Users/user/Desktop/workspace/soggiebun-blog/package.json')('sharp');
for(const n of process.argv.slice(2)){const o=`../site/media/${n}.mp4`;
 execFileSync('../tools/node_modules/ffmpeg-static/ffmpeg.exe',['-y','-loglevel','error','-framerate','30','-i',`../mock/out/${n}-c/%04d.png`,'-vf','hqdn3d=1.5:1.5:4:4,format=yuv420p,scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','slow','-crf','18','-movflags','+faststart','-an',o]);
 await sharp(`../mock/out/${n}.png`).removeAlpha().webp({quality:90,smartSubsample:true}).toFile(`../site/media/${n}-poster.webp`);
 console.log(n,fs.readdirSync('../mock/out/'+n).length+'장',(fs.statSync(o).size/1e6).toFixed(2)+'MB','poster',Math.round(fs.statSync(`../site/media/${n}-poster.webp`).size/1024)+'KB')}
