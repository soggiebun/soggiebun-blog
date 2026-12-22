import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {WebGLPathTracer,PhysicalCamera,GradientEquirectTexture} from 'three-gpu-pathtracer';
import {LIFTS} from './lifts.js';
import {SCENES} from './scenes.js';
const U=.01; // 화면 1px = 0.01
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
document.body.append(renderer.domElement);renderer.toneMapping=THREE.NeutralToneMapping;
const pt=new WebGLPathTracer(renderer);pt.renderScale=1;pt.tiles.set(1,1);pt.bounces=5;pt.filterGlossyFactor=.6;pt.textureSize.set(2048,2048);
pt.stableNoise=true;pt.dynamicLowRes=false;pt.rasterizeScene=false;pt.minSamples=0;pt.fadeDuration=0;pt.renderDelay=0;
const mat=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.82,metalness:0,...o});
const load=n=>new Promise((k,e)=>{const i=new Image();i.onload=()=>k(i);i.onerror=e;i.src=`screens/${n}.png`});
const imgs={};const getImg=async n=>imgs[n]??=await load(n);
const rr=(w,h,r)=>{const s=new THREE.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s};
const slab=(w,h,r,d,b=.04,seg=20)=>{const g=new THREE.ExtrudeGeometry(rr(w-2*b,h-2*b,r-b),{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:seg});g.translate(0,0,b);return g};
const mesh=(g,m,p=[0,0,0],r=[0,0,0])=>{const o=new THREE.Mesh(g,m);o.position.set(...p);o.rotation.set(...r.map(a=>a*Math.PI/180));return o};

/* 화면 + 도드라진 조각 */
class Screen{
 constructor(kind,name,o){this.web=kind==='web';this.W=this.web?1440:390;this.H=this.web?900:844;this.o=o;
  this.cv=document.createElement('canvas');const s=this.web?1.42:2.4;this.cv.width=Math.round(this.W*s);this.cv.height=Math.round(this.H*s);this.s=s;this.cx=this.cv.getContext('2d',{willReadFrequently:true});
  this.tex=new THREE.CanvasTexture(this.cv);this.tex.colorSpace=THREE.SRGBColorSpace;this.g=new THREE.Group();
  this.mat=new THREE.MeshPhysicalMaterial({map:this.tex,roughness:.55,emissive:0xffffff,emissiveMap:this.tex,emissiveIntensity:o.glow??.12});
  const g=new THREE.ShapeGeometry(rr(this.W*U,this.H*U,(this.web?10:54)*U),24);const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(this.W*U)+.5,p.getY(i)/(this.H*U)+.5);
  this.g.add(new THREE.Mesh(g,this.mat));this.pieces={};this.name=name}
 async prep(names){for(const n of names)await getImg(n);for(const n of names)this.pieces[n]=this.build(n);await this.draw(this.name);this.show(this.name)}
 async draw(a,b,t=0){const c=this.cx,W=this.cv.width,H=this.cv.height;c.drawImage(imgs[a],-W*t*(b?1:0),0,W,H);if(b)c.drawImage(imgs[b],W*(1-t),0,W,H);this.tex.needsUpdate=true}
 build(n){const list=LIFTS[n.replace(/^p\d-/,'')]||[];this.cx.drawImage(imgs[n],0,0,this.cv.width,this.cv.height);const grp=new THREE.Group();const W=this.W,H=this.H,up=this.o.lift??1;
  const px=(x,y)=>{const d=this.cx.getImageData(Math.round(x*this.s),Math.round(y*this.s),1,1).data;return new THREE.Color().setRGB(d[0]/255,d[1]/255,d[2]/255,THREE.SRGBColorSpace)};
  // 조각은 자기 원본 그림을 쓴다(화면 전환 중에도 색이 바뀌지 않게)
  const c2=document.createElement('canvas');c2.width=this.cv.width;c2.height=this.cv.height;c2.getContext('2d').drawImage(this.cv,0,0);const t=new THREE.CanvasTexture(c2);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.MeshPhysicalMaterial({map:t,roughness:.42,emissive:0xffffff,emissiveMap:t,emissiveIntensity:(this.o.glow??.12)});
  const ps=list.map((l,i)=>{const cx=(l.x+l.w/2-W/2)*U,cy=(H/2-l.y-l.h/2)*U,z=l.z*U*up;let o;
   if(l.kind==='dome'){o=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),mat(px(l.x+l.w*(i==0&&/phone-2/.test(n)?.2:.5),l.y+l.h*.5),{roughness:.3,clearcoat:.5,clearcoatRoughness:.25,emissive:px(l.x+l.w*(i==0&&/phone-2/.test(n)?.2:.5),l.y+l.h*.5),emissiveIntensity:(this.o.glow??.12)}));o.userData.sc=[l.w/2*U,l.h/2*U,z]}
   else{const b=Math.min(.03,z*.3);const g=new THREE.ExtrudeGeometry(rr(l.w*U-2*b,l.h*U-2*b,Math.max(.01,l.r*U-b)),{depth:1-.12,bevelEnabled:true,bevelThickness:.12,bevelSize:b,bevelSegments:4,curveSegments:l.r>40?48:12});g.translate(0,0,.12);
    const p=g.attributes.position,uv=g.attributes.uv,ins=(a,L)=>a*(L*U-.05)/(L*U);for(let k=0;k<p.count;k++)uv.setXY(k,(cx+ins(p.getX(k),l.w))/(W*U)+.5,(cy+ins(p.getY(k),l.h))/(H*U)+.5);
    if(l.bar){g.translate(0,l.h*U/2,0);o=new THREE.Mesh(g,m);o.userData.bar=true;o.position.y=cy-l.h*U/2}
    else o=new THREE.Mesh(g,m);o.userData.sc=[1,1,z]}
   o.position.x=cx;if(!o.userData.bar)o.position.y=cy;o.userData.z=z;o.userData.l=l;grp.add(o);return o});
  grp.userData.ps=ps;grp.visible=false;this.g.add(grp);return grp}
 show(n,ks){for(const [k,g] of Object.entries(this.pieces)){g.visible=k===n;if(k!==n)continue;const K=[];g.userData.ps.forEach((o,i)=>{const k0=ks?ks[i]:1;K[i]=k0;const {sc,l,z,bar}=o.userData;const base=l.on!==undefined?K[l.on]*g.userData.ps[l.on].userData.z*0.98+(g.userData.ps[l.on].position.z||0):0;
   const v=Math.max(k0,.0005);o.visible=k0>.004;if(l.kind==='dome'){o.scale.set(sc[0],sc[1],Math.max(sc[2]*v,.0005))}else o.scale.set(1,bar?v:1,Math.max(sc[2]*(bar?Math.min(1,v*2):v),.0005));o.position.z=base+.002})}}
}
/* 기기 */
function phone(d,W){const g=new THREE.Group();const body=mat(d.body||'#0c0c0e',{roughness:.38,clearcoat:.35,clearcoatRoughness:.3});
 g.add(mesh(slab(4.16,8.70,.67,.44,.05,24),body));
 const btn=mat(d.body||'#17171a',{roughness:.4});for(const [y,h,s] of [[1.5,1,1],[2.1,.6,-1],[1.25,.6,-1],[2.95,.3,-1]])g.add(mesh(new RoundedBoxGeometry(.06,h,.14,3,.028),btn,[s*2.085,y,.22]));
 if(!d.screen&&!d.play){g.add(mesh(slab(3.86,8.4,.54,.05,.015),mat(d.face||'#ffe9a8',{roughness:.6}),[0,0,.42]));return {g,h:.44}}
 const s=new Screen('phone',d.screen,d);s.g.position.z=.444;g.add(s.g);return {g,s,h:.44}}
function laptop(d,W){const g=new THREE.Group(),shell=mat(d.shell||W.device,{roughness:.6}),deck=mat(d.deck||d.shell||W.device,{roughness:.7}),key=mat(d.key||W.key||W.device,{roughness:.75});
 g.add(mesh(slab(15.1,10,.42,.42,.06),shell,[0,-5.1,0]));
 const kw=.86,gap=.13;for(let r=0;r<5;r++){let x=-6.85;const row=r==4?[1.2,.86,.86,5.2,.86,.86,.86,.86,.86]:Array(13).fill(kw);const tot=row.reduce((a,b)=>a+b+gap,-gap),sc=13.4/tot;x=-6.7;for(const w of row){const ww=w*sc;g.add(mesh(new RoundedBoxGeometry(ww,.86,.1,3,.045),key,[x+ww/2,-1.35-r*.99,.45]));x+=(w+gap)*sc}}
 g.add(mesh(slab(5,2.9,.18,.03,.01),deck,[0,-8.1,.41]));
 const lid=new THREE.Group();lid.position.set(0,0,.34);lid.rotation.x=(180-(d.open??112))*Math.PI/180;
 lid.add(mesh(slab(15.1,9.8,.42,.2,.05),shell,[0,4.95,-.2]));lid.add(mesh(slab(14.96,9.66,.36,.02,.008),mat('#0b0b0d',{roughness:.45}),[0,4.95,0]));
 lid.add(mesh(new THREE.CylinderGeometry(.17,.17,9,32),shell,[0,0,-.1],[0,0,90]));
 const s=new Screen('web',d.screen,d);s.g.position.set(0,5.02,.026);lid.add(s.g);g.add(lid);return {g,s,h:.42}}
function panel(d,W){const g=new THREE.Group();g.add(mesh(slab(15,9.6,.36,.34,.05),mat('#0b0b0d',{roughness:.4,clearcoat:.3})));const s=new Screen('web',d.screen,d);s.g.position.z=.344;g.add(s.g);return {g,s}}
/* 소품: 모두 같은 색 점토 */
const holed=(w,h,d,hr)=>{const s=rr(w,h,.12);const p=new THREE.Path();p.absarc(w*.22,0,hr,0,Math.PI*2);s.holes.push(p);return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:3,curveSegments:40})};
const PROPS={
 box:(p,m)=>mesh(new RoundedBoxGeometry(...p.s,4,p.r??.06),m,[0,0,p.s[2]/2]),
 cyl:(p,m)=>mesh(new THREE.LatheGeometry([[0,0],[p.s[0]-.05,0],[p.s[0],.05],[p.s[0],p.s[1]-.05],[p.s[0]-.05,p.s[1]],[0,p.s[1]]].map(a=>new THREE.Vector2(...a)),96),m,[0,0,0],[90,0,0]),
 tube:(p,m)=>{const [R,h,t]=p.s;return mesh(new THREE.LatheGeometry([[R-t,0],[R,0],[R,h-.05],[R-.05,h],[R-t+.05,h],[R-t,h-.05],[R-t,0]].map(a=>new THREE.Vector2(...a)),96),m,[0,0,0],[90,0,0])},
 ball:(p,m)=>mesh(new THREE.SphereGeometry(p.s[0],72,48),m,[0,0,p.s[0]]),
 plate:(p,m)=>mesh(holed(p.s[0],p.s[1],p.s[2],p.s[3]??.4),m),
 marker:(p,m,W)=>{const g=new THREE.Group(),L=p.s?.[0]??4.4,R=p.s?.[1]??.36,cap=mat(p.cap||W.accent,{roughness:.6});g.add(mesh(new THREE.CylinderGeometry(R,R,L,48),m,[0,0,R],[0,0,90]),mesh(new THREE.CylinderGeometry(R*1.03,R*1.03,.34,48),cap,[L/2-.9,0,R],[0,0,90]),mesh(new THREE.CylinderGeometry(R*.99,R*.99,.12,48),cap,[-L/2-.05,0,R],[0,0,90]));return g},
 pencil:(p,m,W)=>{const g=new THREE.Group(),L=p.s?.[0]??5;g.add(mesh(new THREE.CylinderGeometry(.2,.2,L,6),m,[0,0,.18],[0,0,90]),mesh(new THREE.ConeGeometry(.2,.7,24),mat(p.cap||W.accent),[L/2+.35,0,.18],[0,0,-90]));return g},
 stairs:(p,m)=>{const g=new THREE.Group();const [w,n,s]=p.s;for(let i=0;i<n;i++)g.add(mesh(new RoundedBoxGeometry(w,s,s*(i+1),3,.04),m,[0,i*s,s*(i+1)/2]));return g},
 arch:(p,m)=>{const [w,h,d,t]=p.s,s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h-w/2);s.absarc(0,h-w/2,w/2,Math.PI,0,true);s.lineTo(w/2,0);s.lineTo(w/2-t,0);s.lineTo(w/2-t,h-w/2);s.absarc(0,h-w/2,w/2-t,0,Math.PI,false);s.lineTo(-w/2+t,0);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:3,curveSegments:48});return mesh(g,m,[0,d/2,0],[90,0,0])},
};
let cur;
window.setup=async(name,W0,H0)=>{
 const S=SCENES[name],W={accent:'#d9381e',...S.world};const scene=new THREE.Scene();const w=W0||S.size[0],h=H0||S.size[1];renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMappingExposure=S.exposure??1;
 const env=new GradientEquirectTexture(64);env.topColor.set(W.sky||'#ffffff');env.bottomColor.set(W.low||W.sky||'#ffffff');env.update();scene.environment=env;scene.environmentIntensity=W.fill??.5;scene.background=new THREE.Color(W.floor);
 const clay=mat(W.clay||W.floor),fl=mat(W.floor,{roughness:.9});
 scene.add(mesh(new THREE.PlaneGeometry(400,400),fl));
 if(S.wall!==undefined){scene.add(mesh(new RoundedBoxGeometry(400,1,200,2,.2),mat(W.wall||W.floor,{roughness:.9}),[0,S.wall+.5,60]))}
 for(const p of S.props||[]){const m=p.color?mat(p.color,{roughness:.6}):clay;const g=new THREE.Group();g.add(PROPS[p.t](p,m,W));g.position.set(...p.p.length==2?[...p.p,0]:p.p);g.rotation.set(...(p.rot||[0,0,p.a||0]).map(a=>a*Math.PI/180));scene.add(g)}
 const screens=[];
 for(const d of S.devices||[]){const o=({laptop,panel,phone})[d.t](d,W);const names=d.play?[...new Set(d.play.map(x=>x.screen))]:[d.screen];if(o.s){o.s.name=names[0];await o.s.prep(names);o.s.play=d.play;o.s.ofs=d.ofs||0;screens.push(o.s)}
  const g=new THREE.Group();g.add(o.g);g.position.set(...d.p.length==2?[...d.p,0]:d.p);g.rotation.order='ZXY';g.rotation.set(...(d.rot||[0,0,d.a||0]).map(a=>a*Math.PI/180));scene.add(g)}
 for(const k of [S.key,...(S.lights||[])]){const D=new THREE.Vector3(...k.from).distanceTo(new THREE.Vector3(...(k.to||[0,0,0])));const L=new THREE.RectAreaLight(k.color||'#fff',k.e*D*D/(k.size*k.size),k.size,k.size);L.position.set(...k.from);L.lookAt(new THREE.Vector3(...(k.to||[0,0,0])));scene.add(L)}
 for(const b of S.gobo||[])scene.add(mesh(new THREE.BoxGeometry(...b.s),mat('#000'),b.p,b.rot||[0,0,0]));
 const c=S.cam,cam=new PhysicalCamera(c.fov||22,w/h,.1,500);cam.up.set(...(c.up||[0,1,0]));cam.position.set(...c.pos);cam.lookAt(new THREE.Vector3(...c.at));if(c.roll)cam.rotateZ(c.roll*Math.PI/180);
 cam.fStop=c.f||1e6;cam.focusDistance=c.focus?new THREE.Vector3(...c.focus).distanceTo(cam.position):cam.position.distanceTo(new THREE.Vector3(...c.at));if(c.shift)cam.setViewOffset(w,h,c.shift[0]*w,c.shift[1]*h,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 cur={S,scene,cam,screens,w,h};scene.updateMatrixWorld(true);return {w,h,dur:S.dur||0}};
/* 영상: 눌림 → 조각이 가라앉음 → 화면이 옆으로 넘어감 → 새 조각이 솟음 */
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x),back=x=>{if(x<=0)return 0;if(x>=1)return 1;const c=1.4;return 1+(c+1)*(x-1)**3+c*(x-1)**2};
const SINK=.34,SLIDE=.46,RISE=.5,STG=.045,PRESS=.42;
window.seek=async t=>{let still=true;for(const s of cur.screens){if(!s.play)continue;const P=s.play,tot=P.reduce((a,p)=>a+p.t,0);let u=(t+s.ofs+tot)%tot,i=0;while(u>=P[i].t){u-=P[i].t;i++}
 const a=P[i],b=P[(i+1)%P.length],end=a.t-(PRESS+SINK+SLIDE),n=s.pieces[a.screen].userData.ps.length,ps=s.pieces[a.screen].userData.ps;
 if(u<end){const ks=ps.map((o,j)=>back((u-j*STG)/RISE));if(u<RISE+n*STG)still=false;await s.draw(a.screen);s.show(a.screen,ks)}
 else if(u<end+PRESS+SINK){still=false;const v=u-end;await s.draw(a.screen);s.show(a.screen,ps.map((o)=>{let k=1;if(o.userData.l.tap||(o.userData.l.on!==undefined&&ps[o.userData.l.on].userData.l.tap&&0))k=1-.72*Math.sin(Math.PI*Math.min(1,v/PRESS));return k*(1-ease((v-PRESS)/SINK))}))}
 else{still=false;await s.draw(a.screen,b.screen,ease((u-end-PRESS-SINK)/SLIDE));s.show('none')}}
 cur.scene.updateMatrixWorld(true);return still};
const raf=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});
window.trace=async(spp)=>{const t0=performance.now();
 // 보이지 않는 조각은 광선에서도 빼야 하므로 장면에서 잠시 뗀다
 const off=[];cur.scene.traverse(o=>{if(!o.visible)off.push([o,o.parent])});off.forEach(([o,p])=>p.remove(o));
 pt.setScene(cur.scene,cur.cam);off.forEach(([o,p])=>p.add(o));const t1=performance.now();pt.renderSample();while(pt.samples>1.5){await raf();pt.renderSample()}
 while(pt.samples<spp){pt.renderSample();if(pt.isCompiling)await new Promise(r=>setTimeout(r,60));else if(Math.floor(pt.samples)%8==0){renderer.getContext().finish();await raf()}}
 return [Math.round(t1-t0),Math.round(performance.now()-t1)]};
window.preview=()=>{renderer.shadowMap.enabled=false;renderer.render(cur.scene,cur.cam)};
window.quad=()=>cur.screens.map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const v=new THREE.Vector3(a*s.W*U/2,b*s.H*U/2,0);s.g.localToWorld(v);v.project(cur.cam);return [(v.x+1)/2*cur.w,(1-v.y)/2*cur.h]}));
window.grab=()=>renderer.domElement.toDataURL('image/png');
window.gpu=()=>{const g=renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)};
window.ready=true;
