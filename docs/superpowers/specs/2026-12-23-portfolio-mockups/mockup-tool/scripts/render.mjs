// 사용: node render.mjs still <장면> [spp] [축소배율]  |  node render.mjs video <장면> <spp> <fps> <시작프레임> <끝프레임>
import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('C:/Users/user/Desktop/workspace/soggiebun-blog/package.json')('playwright');
const [,,mode,name,spp='200',a,b0,c0]=process.argv;const t0=Date.now();
const b=await chromium.launchPersistentContext('../render/profile'+(process.env.P||''),{viewport:{width:800,height:600},channel:'chromium',args:['--use-angle='+(process.env.ANGLE||'d3d11'),'--enable-gpu','--force_high_performance_gpu','--force-high-performance-gpu','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
const pg=b.pages()[0]||await b.newPage();pg.on('console',m=>m.type()=='error'&&console.log('ERR',m.text().slice(0,400)));pg.on('pageerror',e=>console.log('PE',e.message));pg.setDefaultTimeout(540000);
await pg.goto('http://127.0.0.1:4560/mock/index.html');await pg.waitForFunction(()=>window.ready);
if(process.env.GPU)console.log(await pg.evaluate(()=>gpu()));
const save=async f=>fs.writeFileSync(f,Buffer.from((await pg.evaluate(()=>grab())).split(',')[1],'base64'));
if(mode==='still'){for(const n of name.split(',')){const k=+(a||1);const t=Date.now();const s=await pg.evaluate(async([n,k])=>{const m=await import('./scenes.js');const z=m.SCENES[n].size;return setup(n,Math.round(z[0]*k),Math.round(z[1]*k))},[n,k]);if(s.dur)await pg.evaluate(t=>seek(t),+(process.env.T||1.5));const r=await pg.evaluate(s=>trace(s),+spp);await save(`../mock/out/${n}.png`);console.log(n,s.w,s.h,r,((Date.now()-t)/1000).toFixed(1)+'s')}}
else if(mode==='hold'){// 멈춰 있는 구간만 높은 표본 수로 다시 렌더해 덮어쓴다
 for(const n of name.split(',')){const s=await pg.evaluate(n=>setup(n),n),N=Math.round(s.dur*30),d=`../mock/out/${n}/`;let first=null,k=0;for(let i=0;i<N;i++){const f=d+String(i).padStart(4,'0')+'.png';if(!await pg.evaluate(t=>seek(t),i/30)){first=null;continue}if(first)fs.copyFileSync(first,f);else{await pg.evaluate(s=>trace(s),+spp);await save(f);first=f;k++}}console.log('hold',n,k,((Date.now()-t0)/1000).toFixed(1)+'s')}}
else{const fps=+a,s=await pg.evaluate(n=>setup(n),name);const N=Math.round(s.dur*fps),d=`../mock/out/${name}`;fs.mkdirSync(d,{recursive:true});const F=i=>`${d}/${String(i).padStart(4,'0')}.png`;let done=0,last=null;
 for(let i=+b0;i<Math.min(N,+c0);i++){if(fs.existsSync(F(i)))continue;const still=await pg.evaluate(t=>seek(t),i/fps);if(still&&last!==null&&fs.existsSync(F(last))){fs.copyFileSync(F(last),F(i));last=i;continue}
  await pg.evaluate(s=>trace(s),+spp);await save(F(i));done++;last=still?i:null;if(Date.now()-t0>(+process.env.MAX||540)*1000){console.log('time, stopped at',i);break}}
 console.log(name,'frames',N,'rendered',done,((Date.now()-t0)/1000).toFixed(1)+'s')}
await b.close();
