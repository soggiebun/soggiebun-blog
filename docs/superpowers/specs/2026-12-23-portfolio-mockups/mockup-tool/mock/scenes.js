// 장면 = 바닥색 세계 + 기기 + 소품 + 빛 + 카메라. 실제 프로젝트는 screen 이름과 lifts.js 좌표만 바꾸면 된다.
const NAVY={floor:'#434f9c',device:'#4b57a6',key:'#5a66b4',sky:'#cdd2ff',fill:.38,accent:'#8f97cf'};
const RED={floor:'#cf3119',sky:'#ffd9d0',fill:.36,accent:'#fbe3dc'};
const light=a=>({floor:'#f0e8e4',device:'#e4dbd7',key:'#f3ece9',sky:'#fff6f2',fill:.62,accent:a});
const WHITE={floor:'#ffffff',sky:'#ffffff',fill:.62,accent:'#d9381e',device:'#e9e4e2',key:'#f4f1f0'};
const top=(d,roll,at=[0,0,0],fov=20,tilt=.16,x={})=>({pos:[at[0],at[1]-d*tilt,d],at,fov,roll,...x});
const KEY={from:[-16,14,28],size:4.5,e:3.2};
export const SCENES={
 // ---------- 1. 웹앱 (남색) ----------
 'p1-desk':{size:[1280,720],dur:7.2,world:NAVY,key:{from:[-18,12,30],size:4.5,e:3.4},
  cam:{pos:[4.4,-20,30],at:[1.2,1.9,2.6],fov:26,roll:-11},
  devices:[{t:'laptop',open:128,p:[0,0],glow:.22,play:[{screen:'p1-web-1',t:3.6},{screen:'p1-web-2',t:3.6}]}],
  props:[{t:'box',s:[9,5,5],p:[-15,8],a:-8},{t:'tube',s:[1.3,1.3,.3],p:[12.5,-1.5]},{t:'marker',p:[11.5,-7],a:62},{t:'plate',s:[4,1.5,.35,.4],p:[14,6],a:35},{t:'cyl',s:[1.6,2.4],p:[-11,-3]},{t:'box',s:[1.6,1.6,1.6],p:[-12.2,-8],a:25}]},
 'p1-lay':{size:[1280,1280],exposure:1.1,world:WHITE,key:{from:[-15,13,26],size:4,e:4.1},cam:top(34,-16,[0,0,0],21,.1),
  devices:[{t:'phone',screen:'p1-phone-2',p:[0,0],glow:.1}]},
 'p1-room':{size:[1920,1080],wall:9,world:light('#2f3a8f'),key:{from:[-20,-16,26],to:[0,0,3],size:5,e:3.1},
  cam:{pos:[0,-36,8.2],at:[.6,0,4.6],up:[0,0,1],fov:25,f:.9,focus:[0,-1,5]},
  devices:[{t:'laptop',open:106,p:[-2.5,.5],screen:'p1-web-1',glow:.16},{t:'phone',screen:'p1-phone-1',rot:[84,0,-10],p:[9.6,-2.2,5.25],glow:.16}],
  props:[{t:'box',s:[7,5,.9],p:[9.6,-1.2]},{t:'arch',s:[6,10,1.4,1.3],p:[13.5,6.5]},{t:'box',s:[6,4,7],p:[-15.5,5]},{t:'ball',s:[1.5],p:[-15,4.6,7]},{t:'cyl',s:[1.5,3.2],p:[-13,-1]},{t:'tube',s:[2.4,1,.5],p:[4,8.6,12.2],rot:[90,0,0]},{t:'marker',p:[-13.5,-6.5],a:14},{t:'stairs',s:[3,4,.8],p:[-19,-2]},{t:'box',s:[1.3,1.3,1.3],p:[5.7,-6],a:30}]},
 'p1-press':{size:[720,900],dur:6.4,world:NAVY,key:KEY,cam:{pos:[2.2,-9.5,21],at:[.15,.75,.4],fov:22,roll:-17},
  devices:[{t:'phone',p:[0,0],glow:.2,play:[{screen:'p1-phone-1',t:3.2},{screen:'p1-phone-2',t:3.2}]}],
  props:[{t:'box',s:[4,4,2.6],p:[-6.4,3.5],a:14},{t:'tube',s:[.9,.9,.2],p:[4.4,-2.4]},{t:'pencil',p:[5,3.6],a:58}]},
 'p1-macro':{size:[1280,960],world:light('#2f3a8f'),key:{from:[-10,14,20],size:3.2,e:3.1},cam:{pos:[8.2,-9.2,11.4],at:[4.7,-.05,.3],fov:27,roll:9,f:.75,focus:[4.6,.4,.5]},
  devices:[{t:'panel',screen:'p1-web-2',p:[0,0],glow:.1,lift:.62}]},
 'p1-row':{size:[1920,800],world:NAVY,key:{from:[-20,16,30],size:5,e:3.4},cam:top(60,0,[0,0,0],11.2,.05),
  devices:[{t:'panel',screen:'p1-web-1',p:[-17.2,0],glow:.22},{t:'phone',screen:'p1-phone-1',p:[-6,0],glow:.22},{t:'phone',screen:'p1-phone-2',p:[0,0],glow:.22},{t:'phone',screen:'p1-phone-3',p:[6,0],glow:.22},{t:'panel',screen:'p1-web-2',p:[17.2,0],glow:.22}]},
 'p1-top':{size:[1920,1080],world:light('#2f3a8f'),key:{from:[-26,16,34],size:1.1,e:3.7},cam:{pos:[3,-17,52],at:[1.6,.6,0],fov:25,roll:-9},
  gobo:[{s:[8,3.6,.1],p:[-18.4,11.6,29.4],rot:[0,0,26]}],
  devices:[{t:'panel',screen:'p1-web-2',p:[0,-.5],a:0,glow:.12},{t:'phone',screen:'p1-phone-3',p:[12.6,-3.6],a:-18,glow:.12}],
  props:[{t:'box',s:[13,5,4],p:[-13,12.5],a:3},{t:'cyl',s:[2,1.6],p:[-2.5,10.5]},{t:'ball',s:[1.7],p:[4,11.5]},{t:'box',s:[6,4,2.4],p:[13.5,9],a:-28},{t:'marker',p:[-14,4.5],a:20},{t:'marker',p:[-15,-5.5],a:80,cap:'#d9381e'},{t:'pencil',p:[17.5,.5],a:62},{t:'plate',s:[7,1.6,.25,.35],p:[7,-9.6],a:-6},{t:'tube',s:[1.6,1,.3],p:[-10.5,-9]},{t:'box',s:[1,1,1],p:[19.6,-6.5],a:20},{t:'box',s:[.8,.8,.8],p:[-19,.4],a:40},{t:'stairs',s:[3,4,.7],p:[21.5,5.5],a:-20}]},
 // ---------- 2. 모바일앱 (빨강) ----------
 'p2-desk':{size:[1280,720],dur:10.2,world:RED,key:KEY,cam:{pos:[1.2,-7,26],at:[1.2,.4,0],fov:21,roll:-24},
  devices:[{t:'phone',p:[-1.6,.2],glow:.16,play:[{screen:'p2-phone-1',t:3.4},{screen:'p2-phone-2',t:3.4},{screen:'p2-phone-3',t:3.4}]}],
  props:[{t:'box',s:[7,5,3],p:[5,7.6],a:10},{t:'tube',s:[1.1,1,.25],p:[4.2,.4]},{t:'plate',s:[3,1.2,.3,.35],p:[8.6,-2],a:30},{t:'marker',p:[-7.6,1.6],a:70},{t:'box',s:[1,1,1],p:[4.6,-4],a:18},{t:'box',s:[.55,.55,.55],p:[6.4,-4.8],a:50}]},
 'p2-lay':{size:[1280,1600],exposure:1.1,world:WHITE,key:{from:[-13,15,24],size:3.4,e:4.1},cam:{pos:[0,-3.4,30],at:[0,-.1,0],fov:22},
  devices:[{t:'phone',screen:'p2-phone-1',p:[0,0],glow:.1}]},
 'p2-top':{size:[1920,1080],world:light('#d9381e'),key:{from:[-26,16,34],size:1.1,e:3.9},cam:{pos:[2,-11,40],at:[.4,.2,0],fov:25,roll:-14},
  gobo:[{s:[7,3,.1],p:[-19.8,12,29.2],rot:[0,0,24]}],
  devices:[{t:'phone',screen:'p2-phone-2',p:[0,-.6],glow:.12}],
  props:[{t:'box',s:[9,4,3.2],p:[-9.5,9.5],a:4},{t:'cyl',s:[1.5,1.6],p:[-2.5,8.4]},{t:'ball',s:[1.3],p:[3,9]},{t:'box',s:[4.6,3,2],p:[9.6,7],a:-30},{t:'marker',p:[-7.6,4],a:24},{t:'marker',p:[-11,-3.6],a:82,cap:'#2f3a8f'},{t:'marker',p:[-8.4,-4.6],a:74},{t:'pencil',p:[6.8,-.4],a:60},{t:'plate',s:[7,1.4,.25,.32],p:[11.6,-3.6],a:-76},{t:'tube',s:[1.3,.8,.25],p:[-5,-7.4]},{t:'box',s:[.8,.8,.8],p:[7.3,-6.6],a:20},{t:'box',s:[.5,.5,.5],p:[5.8,-7.4],a:55},{t:'stairs',s:[2.4,4,.6],p:[15.6,2.6],a:-20}]},
 'p2-graph':{size:[720,900],dur:6.4,world:RED,key:{from:[-13,12,20],size:3.6,e:3.2},cam:{pos:[-3.6,-9.6,14.6],at:[-.1,1.6,.3],fov:22,roll:14},
  devices:[{t:'phone',p:[0,0],glow:.16,lift:1.5,play:[{screen:'p2-phone-3',t:3.4},{screen:'p2-phone-2',t:3}]}],
  props:[{t:'box',s:[4,5,2.4],p:[6,5],a:-14},{t:'marker',p:[-4.4,2.4],a:76}]},
 'p2-macro':{size:[1280,960],world:light('#d9381e'),key:{from:[-9,8,15],size:2.8,e:3.1},cam:{pos:[4,-10.5,6.6],at:[.2,-2.9,.4],fov:25,roll:7,f:.7,focus:[.2,-3.2,.55]},
  devices:[{t:'phone',screen:'p2-phone-2',p:[0,0],glow:.1,lift:1.5}],props:[{t:'cyl',s:[1.6,2],p:[-5.5,6]},{t:'box',s:[4,3,2.6],p:[4.4,8.5],a:20}]},
 'p2-stage':{size:[1920,1080],wall:8,world:RED,key:{from:[-20,-18,24],to:[0,0,3],size:4.5,e:3.4},cam:{pos:[0,-42,7.4],at:[0,0,5.9],up:[0,0,1],fov:20,f:1,focus:[0,-1.5,6]},
  devices:[{t:'phone',screen:'p2-phone-1',rot:[88,0,10],p:[-6.4,-.3,5.96],glow:.18},{t:'phone',screen:'p2-phone-2',rot:[88,0,0],p:[0,-.9,7.36],glow:.18},{t:'phone',screen:'p2-phone-3',rot:[88,0,-10],p:[6.4,-.3,5.36],glow:.18}],
  props:[{t:'box',s:[5.2,4,1.6],p:[-6.4,0]},{t:'box',s:[5.2,4,3.0],p:[0,-.6]},{t:'box',s:[5.2,4,1.0],p:[6.4,0]},{t:'arch',s:[6.4,11,1.6,1.4],p:[-14.5,5.5]},{t:'ball',s:[1.5],p:[-11.6,-3.4]},{t:'stairs',s:[4,5,1],p:[13.6,-1]},{t:'cyl',s:[1.3,3.4],p:[11.2,3]},{t:'marker',p:[4.4,-7],a:12}]},
 // ---------- 다음 프로젝트 (오려 낸 물체) ----------
 'next-1':{size:[960,960],exposure:1.1,world:{...WHITE,device:'#2f3a8f',key:'#4450a6'},key:{from:[-15,13,26],size:4,e:4.1},cam:{pos:[8,-33,33],at:[.2,-1.1,1.6],fov:31,roll:0},devices:[{t:'laptop',open:118,a:14,p:[0,0],screen:'p1-web-1',glow:.12}]},
 'next-2':{size:[960,960],exposure:1.1,world:WHITE,key:{from:[-15,13,26],size:4,e:4.1},cam:top(34,18,[0,0,0],20,.22),devices:[{t:'phone',screen:'p2-phone-1',body:'#d9381e',p:[0,0],glow:.1}]},
 'next-3':{size:[960,960],exposure:1.1,world:WHITE,key:{from:[-15,13,26],size:4,e:4.1},cam:top(34,-18,[0,0,0],20,.22),devices:[{t:'phone',body:'#f2cf6b',p:[0,0]}]},
};
