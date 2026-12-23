// 사용자가 확정한 웹 화면 3장(둥근 창, 단색 배경, 커서)을 그린다. 배포된 앱의 화면이 아니라 개선 UI다.
// 두 벌을 만든다. page-web-N: 배경과 둥근 창까지 있는 페이지용. web-N: 창 안쪽만 1440×900으로 채운 목업용(좌표는 이쪽 기준).
// 수치는 fake-data.mjs를 앱의 규칙대로 나눈 값이다. 검사에 걸리면 저장하지 않는다. 사용: node web-ui.mjs
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractResponse, tocResponse } from './fake-data.mjs';

const BG = '#E1E5EE';
const PRESETS = ["매일 60분", "평일만 60분", "평일 60분·주말 120분"];
const dur = (m) => { m = Math.round(m); return m < 60 ? `${m}분` : m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m / 60}시간`; };
const W = [...'일월화수목금토'], wd = (d) => W[(d - 1) % 7];
const all = extractResponse.curriculum.items, secs = all.filter((i) => i.level === 0), lessons = all.filter((i) => i.level === 1);
const DATES = [2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 23, 24], COUNT = [3, 3, 3, 3, 3, 3, 3, 3, 3, 1, 3, 3, 3, 3, 3, 2, 3];
let p = 0;
const course = DATES.map((d, i) => {
  const items = lessons.slice(p, p + COUNT[i]).map((l, k) => ({ no: p + k + 1, group: secs.find((s) => s.id === l.sectionId).title, title: l.title, play: l.durationSec / 60, min: (l.durationSec / 60) * 1.5 }));
  p += COUNT[i];
  const min = Math.round(items.reduce((a, l) => a + l.min, 0));
  return { d, items, min, out: min > 70 };
});
const total = lessons.reduce((a, l) => a + l.durationSec / 60, 0) * 1.5;
const ents = tocResponse.toc.entries, parts = ents.filter((e) => e.depth === 1);
const book = parts.map((e, i) => {
  const end = i < parts.length - 1 ? parts[i + 1].pageStart - 1 : 320;
  return { d: i + 2, n: end - e.pageStart + 1, items: [{ group: '백엔드 교과서 (예시)', title: e.title }] };
});
const pages = book.reduce((a, x) => a + x.n, 0);
const CT = extractResponse.curriculum.title, BT = '백엔드 교과서 (예시)';
const outs = course.filter((x) => x.out);
const facts = { total: dur(total), days: course.length, out: outs.map((x) => `${x.d}일 ${x.min}분`), lessons: lessons.length, pages, bookDays: book.length };

const ic = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${d.split('|').map((x) => x[0] === '<' ? x : `<path d="${x}"/>`).join('')}</svg>`;
const I = {
  course: 'M10 7.75a.75.75 0 0 1 1.142-.638l3.664 2.249a.75.75 0 0 1 0 1.278l-3.664 2.25a.75.75 0 0 1-1.142-.64z|M12 17v4|M8 21h8|<rect x="2" y="3" width="20" height="14" rx="2"/>',
  book: 'M12 7v14|M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z',
  plus: 'M5 12h14|M12 5v14', cal: '<rect x="3" y="4" width="18" height="18" rx="2"/>|M16 2v4|M8 2v4|M3 10h18', pen: 'M12 20h9|M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z',
  trash: 'M3 6h18|M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2|m19 6-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6|M10 11v6M14 11v6',
  l: 'm15 18-6-6 6-6', r: 'm9 18 6-6-6-6', down: 'm6 9 6 6 6-6', check: 'M20 6 9 17l-5-5', play: 'M7 4.5v15l12-7.5z', clock: '<circle cx="12" cy="12" r="9"/>|M12 7v5l3 2',
  board: '<rect x="3" y="3" width="18" height="18" rx="2"/>|M9 3v18|M15 3v18', list: 'M8 6h13|M8 12h13|M8 18h13|M3 6h.01|M3 12h.01|M3 18h.01', layers: 'm12 3 9 5-9 5-9-5z|m3 13 9 5 9-5', arrow: 'M5 12h14|m12 5 7 7-7 7',
};
const base = `
:root{--blue:#0066cc;--focus:#0071e3;--ink:#1d1d1f;--sub:#333;--dim:#626267;--canvas:#fff;--parch:#f5f5f7;--pearl:#fafafc;--chip:#d2d2d7;--tile:#272729;--line:#e0e0e0;--soft:#ececef}
*{box-sizing:border-box;min-width:0}html{color-scheme:light}
body{margin:0;width:1440px;height:900px;overflow:hidden;background:var(--canvas);color:var(--ink);font:400 15px/1.45 "Noto Sans KR",sans-serif;letter-spacing:-.2px;word-break:keep-all;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
button{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left}
h1,h2,h3,p,ol,ul,dl,dd{margin:0;padding:0;list-style:none}svg{display:block;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
h1{font-size:28px;line-height:36px;font-weight:600;letter-spacing:-.5px}
.brand{font-size:21px;font-weight:700;letter-spacing:-.4px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border-radius:99px;border:1px solid var(--blue);color:var(--blue);font-size:16px;white-space:nowrap}
.btn.p{background:var(--blue);color:#fff;font-weight:600}
.bdg{display:inline-block;background:var(--tile);color:#fff;font-weight:600;border-radius:99px;padding:1px 9px;white-space:nowrap}
.tabs{display:flex;gap:8px}.tabs button{height:40px;padding:0 17px;border:1px solid var(--line);border-radius:99px;font-weight:600}.tabs .on{border:2px solid var(--focus);padding:0 16px}
.now{background:var(--blue);color:#fff;border-radius:99px;font-weight:600}
.pg{display:flex;align-items:center;gap:4px}.pg button{width:40px;height:40px;display:grid;place-items:center}.pg b{font-weight:600;white-space:nowrap}`;
const LESS = lessons.slice(0, 6).map((l) => [l.title, `${l.durationSec / 60}분`]), TOC = ents.slice(0, 6).map((e) => [e.title, `${e.pageStart}쪽부터`, e.depth]);
const CSUB = '11월 2일 ~ 11월 24일', BSUB = '11월 2일 ~ 11월 19일';
I.x = 'M18 6 6 18|M6 6l12 12';
const css = `
body{position:relative;background:var(--bg)}
.win{position:absolute;left:44px;top:40px;width:1352px;height:812px;border-radius:18px;overflow:hidden;background:#fff;display:grid;grid-template-columns:276px 1fr}
.sh{position:absolute;left:44px;top:40px;width:1352px;height:812px;border-radius:18px;box-shadow:0 1px 3px rgba(10,20,40,.10),0 26px 46px -14px rgba(10,20,40,.30)}
.side{border-right:1px solid var(--line);padding:20px 18px 0;background:#fff}
.dots{display:flex;gap:8px;padding:0 6px}.dots i{width:12px;height:12px;border-radius:9px;background:#ff5f57}.dots i+i{background:#febc2e}.dots i+i+i{background:#28c840}
.side .brand{display:block;font-size:24px;line-height:32px;margin:20px 6px 14px}
.nav{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#f1f2f5;border-radius:12px;padding:4px}.nav button{height:40px;border-radius:9px;text-align:center;font-size:16px;color:var(--sub)}.nav .on{background:#fff;color:#0059b3;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.mc{margin-top:22px}.mh{display:flex;align-items:center;justify-content:space-between;padding:0 6px;font-size:16px;font-weight:600;margin-bottom:8px}
.g{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:15px;line-height:36px;border-radius:10px}.g.h{font-size:13px;line-height:26px;color:var(--dim)}.g.wk{background:#eef2f8}.g b{font-weight:600}.g span{color:var(--dim)}.g u{text-decoration:none;display:block;width:32px;height:32px;line-height:32px;margin:2px auto;border-radius:99px;font-weight:600}.g .t{background:var(--blue);color:#fff}.g .s{background:var(--ink);color:#fff}
.sv{border-top:1px solid var(--line);margin-top:18px;padding-top:18px}.sv h2{font-size:16px;font-weight:600;padding:0 6px;margin-bottom:8px}
.sv button{display:flex;gap:11px;width:100%;padding:10px 8px;border-radius:10px;align-items:flex-start}.sv strong{display:block;font-size:15px;line-height:21px;font-weight:600}.sv small{display:block;font-size:14px;line-height:20px;color:var(--sub);margin-top:2px;white-space:nowrap}.sv .on{background:#e8f1fb}.sv svg{color:var(--blue);margin-top:1px}
main{display:flex;flex-direction:column}
.cur{position:absolute;z-index:9;filter:drop-shadow(0 3px 5px rgba(0,0,0,.32))}`;
const cursor = (x, y) => `<svg class="cur" style="left:${x}px;top:${y}px" width="42" height="42" viewBox="0 0 42 42" aria-hidden="true"><path d="M5 5 36 16.5 22 22 16.5 36Z" fill="#1d1d1f" stroke="#fff" stroke-width="2.6"/></svg>`;
const by = new Map(course.map((x) => [x.d, x]));
const has = new Set([...course, ...book].map((x) => x.d));
const readDays = new Set(book.map((x) => x.d));
const mini = (sel, draft) => `<section class="mc"><div class="mh">${ic(I.l, 18)}<span>2026년 11월</span>${ic(I.r, 18)}</div><div class="g h">${[...'일월화수목금토'].map((x) => `<i style="font-style:normal">${x}</i>`).join('')}</div>${[0, 1, 2, 3, 4].map((w) => `<div class="g${sel && w === Math.floor((sel - 1) / 7) ? ' wk' : ''}">${Array.from({ length: 7 }, (_, i) => w * 7 + i + 1).filter((d) => d <= 30).map((d) => d === 2 ? `<u class="t">2</u>` : d === sel ? `<u class="s">${d}</u>` : (sel ? by : draft ? readDays : has).has(d) ? `<b style="line-height:36px">${d}</b>` : `<span>${d}</span>`).join('')}</div>`).join('')}</section>`;
const side = (n, sel, draft) => `<aside class="side"><div class="dots"><i></i><i></i><i></i></div><button class="brand">Currculator</button><nav class="nav" aria-label="주 메뉴">${['계획짜기', '계획확인'].map((t, i) => `<button${i === n ? ' class="on" aria-current="page"' : ''}>${t}</button>`).join('')}</nav>${mini(sel, draft)}<section class="sv"><h2>저장한 계획</h2>${[['course', CT, CSUB], ['book', BT, BSUB]].slice(draft ? 1 : 0).map(([k, t, s], i) => `<button${n && !i ? ' class="on"' : ''}>${ic(I[k], 20)}<span><strong>${t}</strong><small>${s}</small></span></button>`).join('')}</section></aside>`;
const page = (t, c, body) => `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${t}</title><meta name="viewport" content="width=1440"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;600;700&display=swap"><style>${base}${css}${c}:root{--bg:${BG}}</style></head><body><div class="sh"></div><div class="win">${body[0]}</div>${body[1]}</body></html>`;

/* 첫 화면. 겹친 휴대폰은 폭에 따라 x 1008 이후, y 333 이후를 덮는다. 선택지와 커서는 x 1008 안쪽에 둔다. */
const opt = (k, t, d, rows, cta, hov) => `<button class="opt${hov ? ' hov' : ''}"><i class="ico">${ic(I[k], 38)}</i><strong>${t}</strong><span class="ds">${d}</span><span class="toc">${rows.map(([a, b, dep]) => `<span${dep ? ' class="sub"' : ''}><em>${a}</em><em>${b}</em></span>`).join('')}</span><span class="cta">${cta}${ic(I.arrow, 20)}</span></button>`;
const today = [...course[0].items.map((l) => [l.group, l.title, dur(l.min)]), ...book.filter((x) => x.d === 2).map((x) => ['백엔드 교과서', x.items[0].title, `${x.n}쪽`])];
const screens = {};
screens['web-1'] = page('첫 화면', `
.hd{padding:34px 32px 0}.hd h1{font-size:40px;line-height:52px;font-weight:700;letter-spacing:-1.1px}.hd p{font-size:20px;line-height:30px;color:var(--sub);margin-top:4px}
.two{flex:1;display:grid;grid-template-columns:318px 318px 1fr;gap:16px;padding:26px 28px 30px 32px}
.opt{display:flex;flex-direction:column;border:1px solid #d3d5da;border-radius:18px;padding:26px 18px 24px;background:#fff}
.ico{width:76px;height:76px;border-radius:18px;background:#e8f1fb;color:var(--blue);display:grid;place-items:center}
.opt strong{font-size:31px;line-height:42px;font-weight:700;letter-spacing:-.9px;margin-top:18px}.ds{font-size:17px;line-height:26px;color:var(--sub);letter-spacing:-.4px;white-space:nowrap}
.toc{flex:1;display:grid;margin:18px 0 20px;border-top:1px solid var(--line)}.toc>span{display:flex;justify-content:space-between;align-items:center;font-size:17px;border-bottom:1px solid var(--line)}.toc em{font-style:normal}.toc em+em{color:var(--sub)}.toc .sub em:first-child{padding-left:16px}
.cta{height:58px;border-radius:99px;border:1px solid var(--blue);color:var(--blue);display:flex;align-items:center;justify-content:center;gap:9px;font-size:19px;font-weight:600}
.hov{background:#f0f6fd;border-color:var(--blue);box-shadow:0 0 0 2px var(--blue),0 18px 30px -12px rgba(0,70,150,.34)}.hov .ico,.hov .cta{background:var(--blue);color:#fff}.hov .toc,.hov .toc>span{border-color:#cbdcef}
.td h2{font-size:19px;line-height:28px;font-weight:600}.td>p{font-size:15px;line-height:22px;color:var(--sub);margin-bottom:12px}.td li{border-radius:10px;background:#eaf2fc;padding:12px 13px;margin-bottom:8px}.td li.bk{background:#eeebfb}.td small{display:flex;justify-content:space-between;font-size:14px;line-height:20px;color:var(--sub)}.td b{display:block;font-size:16px;line-height:24px;font-weight:600;white-space:nowrap}`,
[side(0, 0) + `<main><div class="hd"><h1>무엇으로 공부하나요?</h1><p>목차를 가져올 학습 자료를 고르세요.</p></div><div class="two">
${opt('course', '강의 커리큘럼', '온라인 강의 URL로 목차를 가져와요.', LESS.slice(0, 5), '강의로 계획 짜기', true)}${opt('book', '책 목차', '책 제목이나 ISBN으로 목차를 찾아요.', TOC.slice(0, 5), '책으로 계획 짜기')}
<aside class="td"><h2>오늘 할 공부</h2><p>11월 2일 (월)</p><ul>${today.map(([g, t, m], i) => `<li${i > 2 ? ' class="bk"' : ''}><small><span>${g}</span><span>${m}</span></small><b>${t}</b></li>`).join('')}</ul></aside></div></main>`, cursor(612, 768)]);

/* 계획 화면. 11월 8일 ~ 14일. 카드 높이는 예상 시간에 비례한다. */
const PX = 7.3, SEL = 12, HOT = 26, col = { 데이터베이스: 'v', '인증과 보안': 'b' };
const week = [8, 9, 10, 11, 12, 13, 14], sd = by.get(SEL);
const TOP = 162, AX = 58;
screens['web-2'] = page('계획 화면', `
.hd{height:110px;padding:22px 24px 0 28px;display:flex;align-items:flex-start;gap:10px}.hd>div:first-child{flex:1}.hd h1{font-size:28px;line-height:38px;font-weight:700;white-space:nowrap}.hd p{font-size:16px;line-height:26px;color:var(--sub);white-space:nowrap}
.seg{display:flex;background:#f1f2f5;border-radius:12px;padding:4px}.seg button{height:38px;padding:0 18px;border-radius:9px;font-size:16px;color:var(--sub)}.seg .on{background:#fff;font-weight:600;color:#0059b3;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.ib{height:46px;padding:0 16px;border:1px solid #d3d5da;border-radius:12px;font-size:16px;display:flex;align-items:center;gap:7px;white-space:nowrap}
.dh{height:${TOP - 110}px;display:grid;grid-template-columns:${AX}px repeat(7,1fr);background:#f5f6f9;border-block:1px solid var(--line);align-items:center;text-align:center}.dh div{font-size:16px;display:flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap}.dh b{font-weight:600}.dh small{font-size:14px;color:var(--sub)}.dh .bdg{font-size:14px;padding:0 8px;line-height:23px}.dh .s{background:var(--ink);color:#fff;border-radius:99px;width:32px;height:32px;display:grid;place-items:center}.dh .off{color:var(--dim)}
.bd{position:relative;flex:1;display:grid;grid-template-columns:${AX}px repeat(7,1fr)}.ax{position:relative}.ax span{position:absolute;right:9px;font-size:14px;line-height:20px;color:var(--dim);white-space:nowrap}
.gl{position:absolute;left:${AX - 6}px;right:0;border-top:1px solid #e6e8ec}
.c{position:relative;border-left:1px solid var(--line);padding:14px 4px 0}.c.off{background:repeating-linear-gradient(45deg,#f1f2f5 0 7px,#fff 7px 14px)}
.k{border-radius:9px;padding:9px 10px;margin-bottom:4px;border:2px solid transparent}.k.v{background:#e5e0fb}.k.b{background:#d9eafc}.k h3{font-size:16px;line-height:22px;font-weight:600;letter-spacing:-.4px}.k p{font-size:14px;line-height:21px;color:var(--sub);white-space:nowrap}.k.hot{border-color:var(--blue);background:#c9e1fb}
.pop{position:absolute;z-index:5;width:272px;background:#fff;border-radius:16px;padding:18px 18px 10px;box-shadow:0 0 0 1px rgba(20,30,50,.07),0 18px 44px -6px rgba(15,25,50,.30)}
.ph{display:flex;justify-content:space-between;align-items:center}.ph h2{font-size:20px;line-height:28px;font-weight:700}.pop>p{font-size:15px;line-height:24px;color:var(--sub);margin-bottom:10px}
.pop li{display:flex;align-items:center;gap:10px;padding:10px 10px;border-radius:10px;margin:0 -4px 4px}.pop li.on{background:#e3effc}.pop li span{flex:1}.pop small{display:block;font-size:14px;line-height:19px;color:var(--sub)}.pop li b{font-size:16px;line-height:23px;font-weight:600;display:block;white-space:nowrap}.pop em{font-style:normal;font-size:16px;font-weight:600}`,
[side(1, SEL) + `<main><div class="hd"><div><h1>${CT}</h1><p>${CSUB} · 학습일 ${course.length}일 · 예상 ${dur(total)}</p></div><div class="seg"><button>목록</button><button class="on">달력</button></div><button class="ib">${ic(I.pen, 18)}수정</button><button class="ib">${ic(I.trash, 18)}삭제</button></div>
<div class="dh"><div></div>${week.map((d) => { const x = by.get(d); return `<div${x ? '' : ' class="off"'}>${wd(d)} <b${d === SEL ? ' class="s"' : ''}>${d}</b>${x ? (x.out ? `<span class="bdg">${x.min}분</span>` : `<small>${x.min}분</small>`) : ''}</div>`; }).join('')}</div>
<div class="bd"><div class="ax">${[20, 40, 60, 80].map((m) => `<span style="top:${14 + m * PX - 10}px">${m}분</span>`).join('')}</div>${[20, 40, 60, 80].map((m) => `<div class="gl" style="top:${14 + m * PX}px"></div>`).join('')}
${week.map((d) => { const x = by.get(d); return x ? `<div class="c">${x.items.map((l) => `<article class="k ${col[l.group]}${l.no === HOT ? ' hot' : ''}" style="height:${(l.min * PX - 4).toFixed(1)}px"><h3>${l.title}</h3><p>${dur(l.min)}</p></article>`).join('')}</div>` : '<div class="c off"></div>'; }).join('')}</div></main>`,
`<section class="pop" style="left:1106px;top:404px"><div class="ph"><h2>11월 ${SEL}일 (${wd(SEL)})</h2>${ic(I.x, 20)}</div><p>수업 ${sd.items.length}개 · 예상 ${dur(sd.min)}</p><ol>${sd.items.map((l) => `<li${l.no === HOT ? ' class="on"' : ''}><span><small>${l.group}</small><b>${l.title}</b></span><em>${dur(l.min)}</em></li>`).join('')}</ol></section>` + cursor(1040, 455)]);

/* 일정 설정. 배포된 앱의 문구를 쓴다. 목업 영상에만 쓴다. */
const inp = (v, w, off) => `<span class="in${off ? ' off' : ''}" style="width:${w}">${v}</span>`;
const rest = [0, 1, 2, 3, 4].flatMap((w) => Array.from({ length: 7 }, (_, i) => w * 7 + i + 1)).filter((d) => d <= 30);
screens['web-3'] = page('일정 설정', `
.hd{padding:34px 32px 0}.hd h1{font-size:40px;line-height:52px;font-weight:700;letter-spacing:-1.1px}.hd p{font-size:20px;line-height:30px;color:var(--sub);margin-top:4px}
.set{flex:1;display:grid;grid-template-columns:1fr 372px;gap:20px;padding:24px 32px 0}
.card{border:1px solid #d3d5da;border-radius:18px;padding:22px 24px}.card h2{font-size:18px;line-height:26px;font-weight:600}.card p{font-size:15px;line-height:23px;color:var(--sub)}
.chips{display:flex;gap:8px;margin:14px 0 20px}.chips button{height:44px;padding:0 18px;border-radius:99px;border:1px solid #d3d5da;font-size:16px;white-space:nowrap}.chips .on{border:2px solid var(--blue);background:#e8f1fb;color:#0059b3;font-weight:600}
.wd{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;text-align:center;font-size:16px}.wd b{display:block;font-weight:400;line-height:24px;margin-bottom:6px;color:var(--sub)}
.in{display:grid;place-items:center;height:50px;border:1px solid #c6c9cf;border-radius:10px;font-size:19px;font-weight:600;background:#fff}.in.off{background:#f1f2f5;color:var(--dim);font-weight:400}
.row{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:20px;border-top:1px solid var(--line);margin-top:26px;padding-top:22px}.row div>div{display:flex;align-items:center;gap:8px;font-size:16px;margin-top:10px;white-space:nowrap}
.rm{display:flex;justify-content:space-between;align-items:center;font-size:17px;font-weight:600;margin:16px 4px 6px}.rg{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:16px;line-height:44px}.rg small{font-size:14px;line-height:28px;color:var(--dim)}.rg span{color:var(--dim)}.rg .now2{border:1px solid var(--ink);border-radius:99px;line-height:42px}
.ft{display:flex;justify-content:flex-end;padding:20px 32px 30px}.make{height:60px;padding:0 34px;border-radius:99px;background:#0059b3;color:#fff;font-size:20px;font-weight:600;box-shadow:0 14px 26px -10px rgba(0,70,150,.55)}`,
[side(0, 0, true) + `<main><div class="hd"><h1>일정 설정</h1><p>${CT}</p></div><div class="set">
<section class="card"><h2>요일별 가용 시간 (분, 0 = 쉬는 요일)</h2><div class="chips">${PRESETS.map((t) => `<button${t === '평일만 60분' ? ' class="on"' : ''}>${t}</button>`).join('')}</div>
<div class="wd">${[...'월화수목금토일'].map((x, i) => `<div><b>${x}</b>${inp(i < 5 ? 60 : 0, '100%', i > 4)}</div>`).join('')}</div>
<div class="row"><div><h2>허용 오차</h2><div>하루 ± ${inp(10, '60px')} 분까지 괜찮아요</div></div><div><h2>예상 학습시간</h2><div>재생시간 × ${inp('1.5', '60px')}</div></div><div><h2>시작일</h2><div>${inp('2026. 11. 02.', '100%')}</div></div></div></section>
<section class="card"><h2>휴식일</h2><p>날짜를 눌러 휴식일로 지정하거나 해제하세요.</p><div class="rm">${ic(I.l)}<span>2026년 11월</span>${ic(I.r)}</div><div class="rg">${[...'일월화수목금토'].map((x) => `<small>${x}</small>`).join('')}${rest.map((d) => d === 1 || [0, 6].includes((d - 1) % 7) ? `<span>${d}</span>` : `<b style="font-weight:400"${d === 2 ? ' class="now2"' : ''}>${d}</b>`).join('')}</div></section></div>
<div class="ft"><button class="make">계획 만들기</button></div></main>`, cursor(1318, 806)]);

const OUT = join(import.meta.dirname, 'screens'), RECTS = join(OUT, 'rects.json');
const PARTS = {
  'web-1': { cards: '.opt', cta: '.cta' },
  'web-2': { days: '.c:not(.off)', lessons: '.k', popup: '.pop' },
  'web-3': { create: '.make', days: '.wd .in' },
};
// 목업용: 창(폭 1352)을 화면에 꽉 채우고 1440으로 키운다. 커서는 영상에서 멈춰 보이므로 숨긴다. 자리는 검사에만 쓴다.
const VIEW = { page: { width: 1440, height: 900 }, mock: { width: 1352, height: 845 } };
const K = 1440 / VIEW.mock.width;
const FILL = (n) => `body{width:1352px;height:845px}.sh{display:none}.win{left:0;top:0;height:845px;border-radius:0}.pop{transform:translate(-44px,-40px)}.cur{visibility:hidden;transform:translate(-44px,${n === 'web-2' ? -40 : -7}px)}`;
const shots = {};
let fail = 0;
const b = await chromium.launch();
try { for (const [n, html] of Object.entries(screens)) for (const kind of ['page', 'mock']) {
  const mock = kind === 'mock', file = mock ? n : `page-${n}`;
  const pg = await b.newPage({ viewport: VIEW[kind], deviceScaleFactor: mock ? 2 * K : 2 });
  await pg.setContent(html, { waitUntil: 'networkidle' }); if (mock) await pg.addStyleTag({ content: FILL(n) });
  await pg.evaluate(() => document.fonts.ready);
  const bad = await pg.evaluate(([name, mock]) => {
    const first = name === 'web-1';
    const out = [], lum = (c) => { const v = c.map((x) => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, num = (s) => s.match(/[\d.]+/g).map(Number);
    const hit = (a, z, m = 1) => Math.min(a.right, z.right) - Math.max(a.left, z.left) > m && Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top) > m;
    const root = document.documentElement; if (root.scrollWidth > innerWidth || document.body.scrollHeight > innerHeight) out.push(`넘침 ${root.scrollWidth}x${document.body.scrollHeight}`);
    for (const e of document.querySelectorAll('.win,.side,main,.opt,.k,.pop,.two,.bd,.td,.set,.card')) if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) out.push(`안쪽 넘침 ${e.className || e.tagName} ${e.scrollWidth}x${e.scrollHeight}/${e.clientWidth}x${e.clientHeight}`);
    if (!document.fonts.check('600 15px "Noto Sans KR"', '가')) out.push('글꼴 없음');
    const pop = document.querySelector('.pop'), P = pop?.getBoundingClientRect(), cur = document.querySelector('.cur').getBoundingClientRect(), win = document.querySelector('.win').getBoundingClientRect(), phone = mock ? { left: 9999, top: 9999, right: 9999, bottom: 9999 } : { left: 1440 * .70, top: 900 * .37, right: 1440, bottom: 1200 };
    if (P && (P.right > win.right || P.bottom > win.bottom)) out.push('뜬 창이 창 밖');
    const w = document.createTreeWalker(document.body, 4), rs = [];
    while (w.nextNode()) { const t = w.currentNode; if (!t.data.trim()) continue; const e = t.parentElement, s = getComputedStyle(e), r = document.createRange(); r.selectNodeContents(t); const q = r.getBoundingClientRect(), inP = pop?.contains(e);
      if (parseFloat(s.fontSize) < 13) out.push('작은 글자 ' + t.data); if (q.right > win.right || q.bottom > win.bottom) out.push('창 밖 ' + t.data);
      if (hit(q, cur)) out.push('커서가 글자를 덮음 ' + t.data);
      if (P && !inP && hit(q, P)) out.push('뜬 창에 덮인 글자 ' + t.data);
      if (first && e.closest('.opt,.hd') && hit(q, phone)) out.push('휴대폰에 가림 ' + t.data);
      let p = e, c; while (p) { const v = num(getComputedStyle(p).backgroundColor); if (v.length < 4 || v[3] > 0) { c = v; break; } p = p.parentElement; }
      const a = lum(num(s.color).slice(0, 3)), z = lum((c ?? [255, 255, 255]).slice(0, 3)), x = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (x < 4.5) out.push(`대비 ${x.toFixed(2)} ${t.data}`);
      for (let c = e; c && c !== document.body; c = c.parentElement) { const x = c.getBoundingClientRect(); if (q.right > x.right + 1 || q.bottom > x.bottom + 3) { out.push(`삐짐 ${t.data} < ${c.className || c.tagName}`); break; } }
      for (const o of rs) if (o.inP === inP && Math.min(o.q.right, q.right) - Math.max(o.q.left, q.left) > 1 && Math.min(o.q.bottom, q.bottom) - Math.max(o.q.top, q.top) > 5) out.push(`겹침 ${o.t} / ${t.data}`);
      rs.push({ q, t: t.data, inP }); }
    if (first) { for (const e of document.querySelectorAll('.opt')) if (hit(e.getBoundingClientRect(), phone)) out.push('선택지가 휴대폰에 가림'); if (hit(cur, phone)) out.push('커서가 휴대폰에 가림'); if (!hit(cur, document.querySelector('.hov').getBoundingClientRect())) out.push('커서가 강의 밖'); }
    else if (!hit(cur, document.querySelector('.hot,.make').getBoundingClientRect())) out.push('커서가 카드 밖');
    return [...new Set(out)];
  }, [n, mock]);
  fail += bad.length; console.log(file, bad.length ? bad : 'OK');
  const rects = {};
  for (const [key, css] of Object.entries(PARTS[n])) {
    rects[key] = await pg.locator(css).evaluateAll((all, k) => all.map((e) => { const r = e.getBoundingClientRect(); return Object.fromEntries(['x', 'y', 'width', 'height'].map((k0) => [k0, Math.round(r[k0] * k)])); }), mock ? K : 1);
    if (!rects[key].length) throw new Error(`${n}: "${key}"가 없음`);
  }
  shots[file] = { png: await pg.screenshot(), rects }; await pg.close();
} } finally { await b.close(); }
if (process.argv[2]) for (const [n, s] of Object.entries(shots)) writeFileSync(join(process.argv[2], n + '.png'), s.png); // 검사에 걸린 화면을 볼 때
if (fail) { console.error(`문제 ${fail}건. 저장하지 않음`); process.exit(1); }
const saved = JSON.parse(readFileSync(RECTS, 'utf8'));
for (const [n, s] of Object.entries(shots)) { writeFileSync(join(OUT, n + '.png'), s.png); if (!n.startsWith('page-')) saved[n] = s.rects; }
writeFileSync(RECTS, JSON.stringify(saved, null, 1) + '\n');
