import http from 'http';import fs from 'fs';import path from 'path';
const root=path.resolve(import.meta.dirname,'..');const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.json':'application/json'};
http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
const s=fs.statSync(f).size,h={'content-type':T[path.extname(f)]||'application/octet-stream','accept-ranges':'bytes','cache-control':'no-store'};const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');
if(m){const a=+m[1],b=m[2]?+m[2]:s-1;r.writeHead(206,{...h,'content-range':`bytes ${a}-${b}/${s}`,'content-length':b-a+1});return fs.createReadStream(f,{start:a,end:b}).pipe(r)}
r.writeHead(200,{...h,'content-length':s});fs.createReadStream(f).pipe(r)}).listen(4560,'127.0.0.1',()=>console.log('up',process.pid));
