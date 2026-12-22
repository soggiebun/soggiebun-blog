// 예시 화면 SVG를 SUIT 글꼴로 PNG 캡처한다. 실제 프로젝트에서는 이 PNG 자리에 앱 캡처를 넣는다.
import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('C:/Users/user/Desktop/workspace/soggiebun-blog/package.json')('playwright');
const src='../../app-mockup/screens/';const b=await chromium.launch({channel:'chromium'});
for(const f of fs.readdirSync(src)){const web=f.includes('web');const [w,h]=web?[1440,900]:[390,844];
const pg=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:web?1.42:2.4});
await pg.setContent(`<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@sun-typeface/suit@2/fonts/variable/woff2/SUIT-Variable.css"><style>body{margin:0}svg{display:block}</style>`+fs.readFileSync(src+f,'utf8'),{waitUntil:'networkidle'});await pg.evaluate(()=>document.fonts.ready);
await pg.screenshot({path:'../mock/screens/'+f.replace('svg','png')});await pg.close()}
await b.close();
