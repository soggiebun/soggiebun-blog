import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('C:/Users/user/Desktop/workspace/soggiebun-blog/package.json')('playwright');
const b=await chromium.launch({channel:'chromium'});const pg=await b.newPage();await pg.goto('http://127.0.0.1:4560/mock/index.html');await pg.waitForFunction(()=>window.ready);const o={};
for(const n of ['p1-desk','p1-press','p2-desk','p2-graph'])o[n]=await pg.evaluate(async n=>{await setup(n);return quad()},n);fs.writeFileSync('../mock/out/quads.json',JSON.stringify(o));console.log(JSON.stringify(o));await b.close();
