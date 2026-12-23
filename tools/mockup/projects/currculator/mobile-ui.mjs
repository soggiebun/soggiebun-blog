// 사용자가 확정한 휴대폰 개선 시안(2026.12.23)을 가짜 데이터로 그려 screens/ui-1~3.png로 찍는다. 앱 코드에는 적용하지 않았다.
// 앱 영역은 390×780이다. 주소창은 넣지 않는다(사용자가 정함). 사용: node mobile-ui.mjs
// 그다음 화면마다: node tools/mockup/phone-screen.mjs <ui-N.png> <phone-N.png> --bar '#000000' --nav <화면 바탕색>
import { chromium } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const D = join(import.meta.dirname, 'screens');
const TOP = 40; // 상태 표시줄
import { extractResponse, tocResponse } from './fake-data.mjs';
const screens = {};
const dur = (m) => (m < 60 ? `${m}분` : m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m / 60}시간`);

// 강의: 하루에 담긴 수업 수(지금 화면과 같음)
const all = extractResponse.curriculum.items, secs = all.filter((i) => i.level === 0), lessons = all.filter((i) => i.level === 1);
const DATES = [2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 23, 24], COUNT = [3, 3, 3, 3, 3, 3, 3, 3, 3, 1, 3, 3, 3, 3, 3, 2, 3];
let p = 0;
const course = DATES.map((d, i) => {
  const items = lessons.slice(p, (p += COUNT[i])).map((l) => ({ group: secs.find((s) => s.id === l.sectionId).title, title: l.title, min: (l.durationSec / 60) * 1.5 }));
  const min = Math.round(items.reduce((a, l) => a + l.min, 0));
  return { d, items, min, lines: [`${min}분`], out: min > 70 };
});
const total = Math.round(course.reduce((a, x) => a + x.items.reduce((b, l) => b + l.min, 0), 0));

// 책: 절 하나씩
const ents = tocResponse.toc.entries, parts = ents.filter((e) => e.depth === 1);
const book = parts.map((e, i) => {
  const end = i < parts.length - 1 ? parts[i + 1].pageStart - 1 : 320, n = end - e.pageStart + 1;
  return { d: i + 2, n, lines: [`${n}쪽`, e.title], items: [{ group: `${e.title.split('.')[0]}장`, title: e.title, range: `${e.pageStart}–${end}쪽 · ${n}쪽` }] };
});
const pages = book.reduce((a, x) => a + x.n, 0);

const icon = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const L = icon('m15 18-6-6 6-6'), R = icon('m9 18 6-6-6-6'), DOWN = icon('m6 9 6 6 6-6'), CHECK = icon('M20 6 9 17l-5-5');

const css = `
:root{--primary:#0066cc;--focus:#0071e3;--ink:#1d1d1f;--sub:#333;--canvas:#fff;--parchment:#f5f5f7;--pearl:#fafafc;--chip:#d2d2d7;--chip-t:rgba(210,210,215,.64);--tile:#272729;--line:#e0e0e0;--soft:#f0f0f0}
*{box-sizing:border-box;min-width:0}
html{color-scheme:light}
body{margin:0;width:390px;height:780px;display:flex;flex-direction:column;background:var(--parchment);color:var(--ink);font:400 15px/1.4 "Noto Sans KR",sans-serif;letter-spacing:-.2px;word-break:keep-all;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
button{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
h1,h2,h3,p,ol{margin:0;padding:0}
svg{display:block;flex:none}
.nav{height:44px;flex:none;background:#000;color:#fff;display:flex;gap:20px;padding:0 20px}
.nav button{height:44px;min-width:44px;font-size:14px;opacity:.6}.nav button.on{font-weight:600;opacity:1}
.nav .brand{font-weight:600;opacity:1}
.plan{flex:none;display:flex;align-items:center;gap:8px;width:100%;padding:11px 16px 11px 20px;text-align:left}
.plan span{flex:1}.plan strong{display:block;font-size:17px;line-height:23px;font-weight:600;letter-spacing:-.37px}
.plan small{display:block;font-size:13px;line-height:19px;color:var(--sub)}
.cal{flex:none;background:var(--canvas);border-block:1px solid var(--line);padding:6px 10px 0}
.bar{display:flex;align-items:center;justify-content:space-between;padding-right:4px}
.month{display:flex;align-items:center}.month h2{font-size:19px;font-weight:600;line-height:1;white-space:nowrap}
.month button{width:44px;height:44px;display:grid;place-items:center}
.tabs{display:flex;gap:6px}
.tabs button{height:44px;padding:0 15px;border:1px solid var(--line);border-radius:99px;font-size:14px;font-weight:600}
.tabs button.on{border:2px solid var(--focus);padding:0 14px}
.wd{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:12px;line-height:28px;color:var(--sub);border-bottom:2px solid var(--ink)}
.week{position:relative;display:grid;grid-template-columns:repeat(7,1fr);border-bottom:1px solid var(--soft)}
.week:last-child{border:0}
.day{display:flex;flex-direction:column;align-items:center;padding-top:3px;margin:2px 1px;border-radius:8px;font-size:12px;line-height:17px;color:var(--ink)}
.day b{height:23px;min-width:23px;display:grid;place-items:center;font-size:15px;font-weight:600;border-radius:99px}
.day.off{color:var(--sub);cursor:default}.day.off b{font-weight:400}
.day.today b{background:var(--primary);color:#fff;font-size:14px}
.day{position:relative;z-index:1;margin:0 1px;padding-top:5px}.day.sel::before{content:"";position:absolute;z-index:-1;inset:2px 0 28px;border-radius:8px;background:var(--parchment);box-shadow:inset 0 0 0 2px var(--focus)}
.day i{font-style:normal;white-space:nowrap}
.day.out i{background:var(--tile);color:#fff;font-weight:600;border-radius:99px;padding:0 7px}
.lane{position:absolute;left:0;right:0;bottom:5px;height:20px;pointer-events:none}
.lane span{position:absolute;top:0;height:20px;border-radius:5px;background:var(--chip)}
.lane span.rest{background:var(--parchment)}
.lane em{position:absolute;top:0;font:600 12px/20px "Noto Sans KR",sans-serif;white-space:nowrap}
.key{display:flex;align-items:center;gap:7px;font-size:13px;line-height:18px;color:var(--sub);padding:6px 10px 9px}
.key i{width:18px;height:10px;border-radius:99px;background:var(--tile)}
.detail{flex:1;padding:12px 20px 0}
.dh{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:9px}
.dh h3{font-size:19px;font-weight:600;line-height:26px}.dh p{font-size:14px;color:var(--sub)}
.list{list-style:none;background:var(--canvas);border:1px solid var(--line);border-radius:18px;overflow:hidden}
.list li{display:flex;align-items:center;gap:12px;padding:0 16px}
.list li+li{border-top:1px solid var(--soft)}
.list .t{flex:1;white-space:nowrap}.list small{display:block;font-size:12px;line-height:16px;color:var(--sub)}
.list .n{width:10px;color:var(--sub)}.list .a{font-size:14px;color:var(--sub);white-space:nowrap}
.btn{height:48px;border-radius:99px;font-size:17px;border:1px solid var(--primary);color:var(--primary);padding:0 26px;letter-spacing:-.37px}
.btn.p{background:var(--primary);color:#fff;flex:1}
.foot{display:flex;gap:10px}`;
const page = (title, body, extra = '') => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=390"><title>${title}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;600;700&display=swap">
<style>${css}${extra}</style></head><body>${body}</body></html>`;
const nav = (on) => `<nav class="nav" aria-label="주 메뉴"><button class="brand">Currculator</button>${['계획짜기', '계획확인'].map((m) => `<button${m === on ? ' class="on" aria-current="page"' : ''}>${m}</button>`).join('')}</nav>`;

function calendar({ days, title, sub, sizes, laneLabel }) {
  const by = new Map(days.map((x) => [x.d, x]));
  // 묶음(섹션, 장)마다 시작과 끝을 하루 안의 비율까지 계산한다
  const groups = [];
  for (const x of days) x.items.forEach((it, i) => {
    let g = groups.at(-1);
    if (g?.name !== it.group) groups.push((g = { name: it.group, seg: new Map() }));
    const s = g.seg.get(x.d) ?? [i / x.items.length, 0];
    s[1] = (i + 1) / x.items.length;
    g.seg.set(x.d, s);
  });
  const pct = (v) => `${((v / 7) * 100).toFixed(3)}%`;
  const G = 2; // 띠 양끝 여백(px)
  const weeks = [0, 1, 2, 3, 4].map((w) => {
    const ds = Array.from({ length: 7 }, (_, i) => w * 7 + i + 1).filter((d) => d <= 30);
    const cells = ds.map((d) => {
      const x = by.get(d);
      if (!x) return `<button class="day off" disabled><b>${d}</b></button>`;
      const c = ['day', d === 2 && 'today sel', x.out && 'out'].filter(Boolean).join(' ');
      return `<button class="${c}" aria-pressed="${d === 2}"${x.out ? ' aria-label="13일 78분, 허용 범위 밖"' : ''}><b>${d}</b>${x.lines.map((l) => `<i>${l}</i>`).join('')}</button>`;
    }).join('');
    const lane = groups.map((g) => {
      const keys = [...g.seg.keys()], a = keys[0], z = keys.at(-1);
      const inWeek = ds.filter((d) => d >= a && d <= z);
      if (!inWeek.length) return '';
      const runs = [];
      for (const d of inWeek) {
        const rest = !g.seg.has(d), [s, e] = g.seg.get(d) ?? [0, 1], col = (d - 1) % 7, r = runs.at(-1);
        if (r && r.rest === rest) r.e = col + e; else runs.push({ rest, s: col + s, e: col + e });
      }
      const first = runs.find((r) => !r.rest);
      const box = (s, e, c = '') => `<span${c} style="left:calc(${pct(s)} + ${G}px);width:calc(${pct(e - s)} - ${G * 2}px)"></span>`;
      return box(runs[0].s, runs.at(-1).e, ' class="rest"') + runs.filter((r) => !r.rest).map((r) => box(r.s, r.e)).join('') + (first ? `<em style="left:calc(${pct(first.s)} + 9px)">${laneLabel(g.name)}</em>` : '');
    }).join('');
    const h = ds.some((d) => by.has(d)) ? sizes[0] : sizes[1];
    return `<div class="week" style="height:${h}px;">${cells}${lane ? `<div class="lane" aria-hidden="true">${lane}</div>` : ''}</div>`;
  }).join('');
  const out = days.filter((x) => x.out).length;
  return `<button class="plan" aria-haspopup="listbox"><span><strong>${title}</strong><small>${sub}</small></span>${DOWN}</button>
<section class="cal"><div class="bar"><div class="month"><button aria-label="이전 달">${L}</button><h2>2026년 11월</h2><button aria-label="다음 달">${R}</button></div><div class="tabs"><button aria-pressed="false">목록</button><button class="on" aria-pressed="true">달력</button></div></div>
<div class="wd">${[...'일월화수목금토'].map((x) => `<span>${x}</span>`).join('')}</div>${weeks}${out ? `<p class="key"><i></i>허용 범위 밖 ${out}일</p>` : ''}</section>`;
}
const list = (items, h, amt) => `<ol class="list">${items.map((l, i) => `<li style="height:${h}px"><span class="n">${i + 1}</span><span class="t"><small>${l.group}</small>${l.title}</span><span class="a">${amt(l)}</span></li>`).join('')}</ol>`;

screens['phone-1'] = (page('강의 계획 달력', nav('계획확인') + calendar({
  days: course, title: extractResponse.curriculum.title, sub: `11월 2일 ~ 11월 24일 · 학습일 17일 · 예상 ${dur(total)}`, sizes: [77, 34], laneLabel: (n) => n,
}) + `<section class="detail"><div class="dh"><h3>11월 2일 (월)</h3><p>예상 ${dur(course[0].min)}</p></div>${list(course[0].items, 50, (l) => dur(l.min))}</section>`));

screens['phone-3'] = (page('책 계획 달력', nav('계획확인') + calendar({
  days: book, title: '백엔드 교과서 (예시)', sub: `11월 2일 ~ 11월 19일 · 학습일 18일 · 총 ${pages}쪽`, sizes: [98, 38], laneLabel: (n) => n,
}) + `<section class="detail"><div class="dh"><h3>11월 2일 (월)</h3><p>${book[0].n}쪽</p></div>${list(book[0].items, 58, (l) => l.range)}</section><div class="foot" style="padding:0 20px 16px"><button class="btn">계획 삭제</button><button class="btn" style="flex:1">계획 수정</button></div>`));

const STEPS = ['학습 자료', '책 검색', '나누는 방식', '목차 확인', '일정 설정'];
const seg = (ws, labels = [], gapAt = 0) => `<span class="fig" aria-hidden="true">${ws.map((w, i) => `<u style="flex:${w}${gapAt && i && i % gapAt === 0 ? ';margin-left:7px' : ''}">${labels[i] ?? ''}</u>`).join('')}</span>`;
const opt = (on, fig, label, detail) => `<button class="opt${on ? ' on' : ''}" aria-pressed="${on}">${fig}<span class="ol">${label}<span class="ck">${on ? CHECK : ''}</span></span><small>${detail}</small></button>`;
screens['phone-2'] = (page('책 나누는 방식', nav('계획짜기') + `<nav class="steps" aria-label="단계">${STEPS.map((s, i) => `<button${i === 2 ? ' class="now" aria-current="step"' : i < 2 ? ' class="past"' : ''}><b>${i + 1}</b>${s}</button>`).join('')}</nav>
<main><h1>어떻게 나눌까요?</h1><p class="bk">백엔드 교과서 (예시) · 320쪽</p>
<h2>하루 분량 기준</h2><div class="opts">${opt(true, seg([1, 1, 1, 1]), '쪽수로', '하루 몇 쪽씩')}${opt(false, seg([3, 1.4, 2.2, 1.2]), '장·절 개수로', '하루 몇 개씩')}</div>
<h2>계획에 담을 단위</h2><div class="opts">${opt(false, seg([1], ['1장']), '장 단위', `모두 ${ents.length - parts.length}개`)}${opt(true, seg([1, 1, 1], ['1.1절', '1.2절', '1.3절']), '절 단위', `모두 ${parts.length}개`)}</div></main>
<div class="foot act"><button class="btn">이전</button><button class="btn p">목차 확인</button></div>`, `
.steps{flex:none;display:grid;grid-template-columns:repeat(5,1fr);padding:10px 8px 8px;border-bottom:1px solid rgba(0,0,0,.08)}
.steps button{position:relative;height:48px;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:12px;line-height:17px;color:var(--sub);white-space:nowrap}
.steps b{position:relative;z-index:1;width:24px;height:24px;border-radius:99px;display:grid;place-items:center;font-size:12px;font-weight:400;background:var(--parchment);border:1px solid var(--chip)}
.steps .past b{background:var(--chip)}.steps .now{color:var(--ink);font-weight:600}.steps .now b{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:600}
.steps button+button::before{content:"";position:absolute;top:12px;right:50%;width:100%;height:1px;background:var(--chip)}
main{flex:1;padding:26px 20px 0}
h1{font-size:28px;line-height:36px;font-weight:600}.bk{font-size:15px;line-height:22px;color:var(--sub);margin-top:4px}
main h2{font-size:15px;line-height:20px;font-weight:600;margin:30px 0 10px}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.opt{display:block;text-align:left;background:var(--canvas);border:1px solid var(--line);border-radius:18px;padding:15px;height:152px}
.opt.on{border:2px solid var(--focus);padding:14px}
.fig{display:flex;gap:3px;height:48px;margin-bottom:16px}
.fig u{background:var(--parchment);border:1px solid var(--chip);border-radius:5px;display:grid;place-items:center;font-size:12px;text-decoration:none;white-space:nowrap}
.opt.on .fig u{background:var(--chip)}
.ol{display:flex;align-items:center;justify-content:space-between;font-size:16px;line-height:24px;font-weight:600;white-space:nowrap}
.ck{width:22px;height:22px;border-radius:99px;border:1px solid var(--chip);display:grid;place-items:center}
.on .ck{background:var(--primary);border-color:var(--primary);color:#fff}.ck svg{width:14px;height:14px;stroke-width:3}
.opt small{display:block;font-size:14px;line-height:20px;color:var(--sub);margin-top:2px}
.act{flex:none;padding:12px 20px 16px;background:var(--canvas);border-top:1px solid var(--line)}`));

const PARTS = {
  'phone-1': { days: '.day:not(.off)', lessons: '.list li', lanes: '.lane span:not(.rest)' },
  'phone-2': { options: '.opt', selected: '.opt.on', next: '.btn.p' },
  'phone-3': { days: '.day:not(.off)', lessons: '.list li', lanes: '.lane span:not(.rest)' },
};
const RECTS = join(D, 'rects.json');
const rects = existsSync(RECTS) ? JSON.parse(readFileSync(RECTS, 'utf8')) : {};
const browser = await chromium.launch();
try {
  for (const [name, html] of Object.entries(screens)) {
    const pg = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3 });
    await pg.setContent(html, { waitUntil: 'networkidle' });
    await pg.evaluate(() => document.fonts.ready);
    const problems = await pg.evaluate(() => {
      const out = [];
      if (!document.fonts.check('600 15px "Noto Sans KR"', '가')) out.push('글꼴을 받지 못함');
      const root = document.documentElement;
      if (root.scrollWidth > 390 || root.scrollHeight > 780) out.push(`넘침 ${root.scrollWidth}×${root.scrollHeight}`);
      for (const el of document.querySelectorAll('.detail, main, .week, .list li, .opt, .day, .btn, .plan')) {
        const kids = [...el.children].filter((k) => !k.matches('.lane'));
        const end = Math.max(...kids.map((k) => k.getBoundingClientRect().bottom), 0);
        if (end > el.getBoundingClientRect().bottom + 0.5) out.push(`${el.className || el.tagName} 안이 ${Math.ceil(end - el.getBoundingClientRect().bottom)}px 넘침`);
        if (el.scrollWidth > el.clientWidth + 1 && !el.matches('.week')) out.push(`${el.className || el.tagName} 가로 넘침`);
      }
      for (const w of document.querySelectorAll('.week')) {
        const lane = w.querySelector('.lane')?.getBoundingClientRect();
        for (const i of w.querySelectorAll('.day i')) if (lane && i.getBoundingClientRect().bottom > lane.top + 0.5) out.push(`${i.textContent}이 띠와 겹침`);
      }
      return out;
    });
    if (problems.length) throw new Error(`${name}: ${[...new Set(problems)].join(', ')}`);
    rects[name] = {};
    for (const [key, selector] of Object.entries(PARTS[name])) {
      rects[name][key] = await pg.locator(selector).evaluateAll((els, top) => els.map((el) => {
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.x), y: Math.round(b.y + top), width: Math.round(b.width), height: Math.round(b.height) };
      }), TOP);
    }
    await pg.screenshot({ path: join(D, name.replace('phone', 'ui') + '.png') });
    console.log(name, Object.entries(rects[name]).map(([k, v]) => `${k}:${v.length}`).join(' '));
    await pg.close();
  }
  writeFileSync(RECTS, `${JSON.stringify(rects, null, 1)}\n`);
} finally {
  await browser.close();
}
