// 정지 이미지 마감: 흰 바탕 장면은 바탕을 종이색으로 바꾸고, 나머지는 옅은 입자를 얹어 webp로 저장한다
import {createRequire} from 'module';import fs from 'fs';
const sharp=createRequire('C:/Users/user/Desktop/workspace/soggiebun-blog/package.json')('sharp');
const cut=/^(p\d-lay|next-\d)$/,P=[255,247,244];
for(const n of process.argv.slice(2)){let s=sharp(`../mock/out/${n}.png`).removeAlpha();
 const {data,info}=await s.raw().toBuffer({resolveWithObject:true});const {width:w,height:h}=info;
 if(cut.test(n)){// 네 귀퉁이 바탕 밝기를 흰색으로 맞추고 가장자리는 완전한 종이색으로 잇는다
  const at=(x,y)=>{let a=0,k=0;for(let j=0;j<24;j++)for(let i=0;i<24;i++){a+=data[((y+j)*w+x+i)*3+1];k++}return a/k};
  const c=[at(4,4),at(w-30,4),at(4,h-30),at(w-30,h-30)];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,b=(c[0]*(1-u)+c[1]*u)*(1-v)+(c[2]*(1-u)+c[3]*u)*v;const e=Math.min(1,Math.min(x,y,w-1-x,h-1-y)/(w*.09)),i=(y*w+x)*3;
   for(let k=0;k<3;k++){let q=Math.min(1,data[i+k]/(b-1.5));q=1-(1-q)*e;data[i+k]=Math.round(q*P[k])}}
 }else for(let i=0;i<data.length;i+=3){const g=(Math.random()+Math.random()-1)*5;for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,data[i+k]+g))}
 const f=`../site/media/${n}.webp`;await sharp(data,{raw:{width:w,height:h,channels:3}}).webp({quality:cut.test(n)?90:89,smartSubsample:true}).toFile(f);console.log(n,w+'x'+h,Math.round(fs.statSync(f).size/1024)+'KB')}
