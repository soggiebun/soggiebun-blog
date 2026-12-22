// 카메라 고정 장면: 변하지 않는 픽셀은 고품질 정지 렌더(판)로 바꾸고, 변하는 픽셀만 프레임에서 가져온다. 프레임 밝기는 판에 맞춘다
import {createRequire} from 'module';import fs from 'fs';import crypto from 'crypto';import {execFileSync} from 'child_process';
const sharp=createRequire('C:/Users/user/Desktop/workspace/soggiebun-blog/package.json')('sharp');
const raw=(x,b)=>{let s=sharp(x).removeAlpha();if(b)s=s.blur(b);return s.raw().toBuffer({resolveWithObject:true})};
for(const n of process.argv.slice(2)){const d=`../mock/out/${n}/`,o=`../mock/out/${n}-c/`;fs.rmSync(o,{recursive:true,force:true});fs.mkdirSync(o,{recursive:true});
 const P=(await raw(`../mock/out/${n}.png`)),{width:w,height:h}=P.info,L=w*h*3,PB=(await raw(`../mock/out/${n}.png`,4)).data;
 const files=fs.readdirSync(d).sort(),uniq=new Map(),key=new Map();for(const f of files){const k=crypto.createHash('md5').update(fs.readFileSync(d+f)).digest('hex');key.set(f,k);if(!uniq.has(k))uniq.set(k,f)}
 // 움직이는 프레임만 노이즈를 줄인다(같은 프레임이 이어지는 멈춤 구간은 이미 고품질)
 const nl=`../mock/out/${n}-n/`;fs.mkdirSync(nl,{recursive:true});execFileSync('../tools/node_modules/ffmpeg-static/ffmpeg.exe',['-y','-loglevel','error','-i',d+'%04d.png','-start_number','0','-vf',`nlmeans=s=${n==='p1-desk'?8:4.5}:p=5:r=11`,nl+'%04d.png']);
 const cnt={};for(const k of key.values())cnt[k]=(cnt[k]||0)+1;const src=(k,f)=>(cnt[k]>1?d:nl)+f;
 // 밝기 배율: 판과 비율이 가장 흔한 값(중앙값)
 const gain=new Map(),B=new Float32Array(L),Q=new Float32Array(L);let N=0;
 for(const [k,f] of uniq){const b=(await raw(src(k,f),4)).data,r=[];for(let i=0;i<L;i+=37)if(b[i]>70&&b[i]<235)r.push(PB[i]/b[i]);r.sort((a,z)=>a-z);const u=r[r.length>>1]||1,g=[u,u,u];gain.set(k,g);for(let i=0;i<L;i++){const v=b[i]*g[i%3];B[i]+=v;Q[i]+=v*v}N++}
 const sd=new Float32Array(w*h);for(let p=0;p<w*h;p++){let v=0;for(let c=0;c<3;c++){const i=p*3+c,a=B[i]/N;v=Math.max(v,Q[i]/N-a*a)}sd[p]=Math.sqrt(Math.max(0,v))}
 const so=Float32Array.from(sd).sort(),q=x=>+so[Math.floor(so.length*x)].toFixed(2);const T=+(process.env.T||.9),m=Buffer.alloc(w*h);for(let p=0;p<w*h;p++)m[p]=Math.max(0,Math.min(255,(sd[p]-T)/T*255));
 const quads=JSON.parse(fs.readFileSync('../mock/out/quads.json'))[n],scr=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/>${quads.map(q=>`<polygon fill="#fff" points="${q.join(' ')}"/>`).join('')}</svg>`)).extractChannel(0).raw().toBuffer();for(let p=0;p<w*h;p++)m[p]=Math.max(m[p],scr[p]); // 화면 안은 늘 프레임 값을 쓴다
 const mask=await sharp(m,{raw:{width:w,height:h,channels:1}}).dilate(3).blur(5).extractChannel(0).raw().toBuffer();await sharp(mask,{raw:{width:w,height:h,channels:1}}).png().toFile(`../render/mask-${n}.png`);let st=0;for(const v of mask)st+=v<8;
 for(const [k,f] of uniq){const {data}=await raw(src(k,f)),g=gain.get(k);for(let p=0;p<w*h;p++){const a=mask[p]/255;for(let c=0;c<3;c++){const i=p*3+c;data[i]=Math.min(255,Math.round(data[i]*g[c]*a+P.data[i]*(1-a)))}}await sharp(data,{raw:{width:w,height:h,channels:3}}).png({compressionLevel:2}).toFile(o+f)}
 for(const f of files)if(uniq.get(key.get(f))!==f)fs.copyFileSync(o+uniq.get(key.get(f)),o+f);
 const gs=[...gain.values()].map(g=>g[0]);console.log(n,'서로 다른 프레임',N,'편차 분위',q(.1),q(.5),q(.7),q(.9),'고정',(st/w/h*100).toFixed(0)+'%','배율',Math.min(...gs).toFixed(3),Math.max(...gs).toFixed(3))}
