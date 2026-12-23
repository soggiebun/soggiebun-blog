// 떡집 대목 장부의 웹 화면 시안 2장(주문표, 출고계산)을 그린다. 배포된 앱의 화면이 아니라 개선 UI다.
// 숫자는 모두 ORDERS에서 앱의 규칙대로 계산하고, 확정된 휴대폰 시안(../ui)과 맞는지 확인한다.
// 검사에 걸리면 저장하지 않는다.
//   node web-ui.mjs [폴더]            페이지에 싣는 확정본(web-1.png, web-2.png). 폴더를 주면 검사에 걸린 화면도 거기에 저장한다
//   node web-ui.mjs --mockup [폴더]   3D 목업용. 창 안쪽만 1440×900으로 채워 ../screens/web-*.png에, 조각 좌표를 lifts.json에 저장한다
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const HERE = import.meta.dirname, ROOT = resolve(HERE, '../../../../..');
const BG = '#E1E5EE';

/* ---------- 주문 ---------- */
// 떡, 크기, 개수(xN), 포장 수(p는 전부, pN은 N개). 지금 화면을 찍을 때 쓴 예시와 같다.
const DOE = ['송편', '완두송편', '시루', '백시루', '꿀백시루', '호박시루', '모듬시루', '찹쌀시루', '팥시루', '삼색시루', '약밥', '기증편'];
const BUNDLE = ['기름떡'];
const DOE_PER_MAL = 4, BITS_PER_DOE = 4;
const ORDERS = [
  ['09:00', '김하늘', 'unpaid', ['송편 2되 p', '시루 1되 p', '기름떡 10개']],
  ['09:00', '박서준', 'transfer', ['완두송편 1되 p', '약밥 1되 p'], { memo: '보자기 포장' }],
  ['09:00', '이도윤', 'paid', ['송편 1되', '꿀백시루 1되'], { picked: true }],
  ['09:30', '정민서', 'later', ['백시루 2되 p', '송편 1되', '기름떡 20개']],
  ['09:30', '최지우', 'unpaid', ['모듬시루 1되 p', '송편 2빗 p']],
  ['10:00', '강유진', 'paid', ['호박시루 2되', '송편 3되'], { picked: true }],
  ['10:00', '윤서아', 'unpaid', ['팥시루 1되 p', '약밥 2빗'], { memo: '전화 후 방문' }],
  ['10:30', '장시우', 'transfer', ['송편 1되 x3 p1', '삼색시루 1되']],
  ['10:30', '조은우', 'unpaid', ['찹쌀시루 2되 p', '기증편 1되 p']],
  ['11:00', '임수아', 'unpaid', ['송편 5되', '시루 2되 p', '호박시루 1되']],
  ['11:00', '한지호', 'later', ['꿀백시루 2되', '기름떡 30개 p'], { memo: '상자 하나로' }],
  ['11:30', '오예린', 'paid', ['완두송편 2되 p', '송편 1되 p']],
  ['13:00', '서지안', 'unpaid', ['모듬시루 2되', '약밥 1되 p']],
  ['13:00', '신도현', 'transfer', ['시루 3되', '송편 2되 p', '백시루 1되']],
  ['13:30', '권하린', 'unpaid', ['기증편 2되', '삼색시루 2되']],
  ['14:00', '황준서', 'unpaid', ['송편 2되', '팥시루 2되'], { memo: '아드님이 오심' }],
  ['14:00', '안소율', 'paid', ['호박시루 1되', '완두송편 3빗']],
  ['14:30', '송이안', 'later', ['찹쌀시루 1되', '기름떡 10개']],
  ['15:00', '전유나', 'unpaid', ['약밥 2되', '송편 1되']],
  ['15:00', '홍지후', 'transfer', ['꿀백시루 1되', '모듬시루 1되']],
  ['15:30', '문채원', 'unpaid', ['시루 2빗', '삼색시루 1되', '송편 3되']],
  ['16:00', '양시윤', 'unpaid', ['백시루 1되', '팥시루 1되']],
  ['16:30', '손다은', 'paid', ['기증편 1되', '호박시루 2빗']],
  ['17:00', '배건우', 'unpaid', ['완두송편 1되', '송편 2되']],
].map(([time, name, pay, specs, more = {}], i) => {
  const lines = specs.map((s) => {
    const [cake, size, ...rest] = s.split(' '), m = /^(\d+)(되|빗|개)$/.exec(size);
    if (!m || !(m[2] === '개' ? BUNDLE : DOE).includes(cake)) throw new Error(`떡을 읽지 못함: ${s}`);
    const count = Number(rest.find((w) => w[0] === 'x')?.slice(1) ?? 1), p = rest.find((w) => w[0] === 'p');
    // 가져간 주문은 모두 포장된 상태다
    return { cake, size, n: Number(m[1]), unit: m[2], count, packed: more.picked || p === 'p' ? count : Number(p?.slice(1) ?? 0) };
  });
  const packed = lines.reduce((a, l) => a + l.packed, 0), total = lines.reduce((a, l) => a + l.count, 0);
  return { no: i + 1, time, name, pay, lines, packed, total, ready: packed === total, picked: !!more.picked, memo: more.memo ?? '', phone: `010-0000-01${String(i + 1).padStart(2, '0')}` };
});
const sum = { all: ORDERS.length, unpacked: ORDERS.filter((o) => !o.ready).length, left: ORDERS.filter((o) => !o.picked).length };

/* ---------- 출고계산 ---------- */
const units = (pairs) => pairs.filter(([n]) => n > 0).map(([n, u]) => n + u).join(' ') || '-';
const doeBit = (bits) => units([[Math.floor(bits / BITS_PER_DOE), '되'], [bits % BITS_PER_DOE, '빗']]);
const mal = (bits) => { const d = Math.floor(bits / BITS_PER_DOE); return units([[Math.floor(d / DOE_PER_MAL), '말'], [d % DOE_PER_MAL, '되'], [bits % BITS_PER_DOE, '빗']]); };
const all = ORDERS.flatMap((o) => o.lines.map((l) => ({ ...l, o })));
const cellOf = (cake, size) => {
  const entries = all.filter((l) => l.cake === cake && l.size === size);
  return entries.length ? { entries, left: entries.reduce((a, l) => a + l.count - l.packed, 0) } : null;
};
const sizesOf = (unit) => [...new Set(all.filter((l) => l.unit === unit).map((l) => l.n))].sort((a, b) => a - b).map((n) => n + unit);
const SIZES = [...sizesOf('되'), ...sizesOf('빗')];
const make = DOE.map((cake) => {
  const bits = all.filter((l) => l.cake === cake).reduce((a, l) => a + (l.count - l.packed) * l.n * (l.unit === '되' ? BITS_PER_DOE : 1), 0);
  return { cake, amount: doeBit(bits), mal: bits >= DOE_PER_MAL * BITS_PER_DOE ? mal(bits) : '', cells: SIZES.map((s) => cellOf(cake, s)) };
});
const bundles = BUNDLE.map((cake) => ({ cake, amount: all.filter((l) => l.cake === cake).reduce((a, l) => a + (l.count - l.packed) * l.n, 0) + '개', cells: sizesOf('개').map((s) => [s, cellOf(cake, s)]) }));

/* ---------- 확정된 휴대폰 시안과 같은 주문인지 확인 ---------- */
const plain = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const PAY = { unpaid: ['받을 돈', 'red'], later: ['나중에 받음', 'orange'], paid: ['받음', 'green'], transfer: ['계좌이체 완료', 'green'] };
const mismatch = [];
const same = (what, a, b) => { if (a !== b) mismatch.push(`휴대폰과 다름: ${what} 웹 "${a}" / 휴대폰 "${b}"`); };
{
  const p1 = readFileSync(join(HERE, '../ui/phone-1.html'), 'utf8'), p3 = readFileSync(join(HERE, '../ui/phone-3.html'), 'utf8');
  const nine = ORDERS.filter((o) => o.time.startsWith('09'));
  same('9시 묶음', `9시 주문 ${nine.length}건 포장 미완 ${nine.filter((o) => !o.ready).length}건 안 가져감 ${nine.filter((o) => !o.picked).length}건`, plain(p1.match(/<div class="band">[\s\S]*?<\/div>/)[0]));
  const cards = p1.match(/<article[\s\S]*?<\/article>/g);
  cards.forEach((c, i) => {
    const o = ORDERS[i];
    same(o.name, [o.time, o.name, PAY[o.pay][0], `${o.no}번`, o.phone, o.picked ? '가져감' : o.ready ? '준비 완료' : `${o.packed}/${o.total} 포장`, ...o.lines.map((l) => `${l.cake} ${l.size}`), o.memo || '메모 추가', o.picked ? '가져감 취소하기' : '가져감'].join(' '), plain(c));
    if (!o.picked) same(`${o.name} 포장`, o.lines.map((l) => l.packed === l.count).join(), [...c.matchAll(/class="cake" aria-pressed="(\w+)"/g)].map((m) => m[1]).join());
  });
  const rows = p3.match(/<section class="make">[\s\S]*?<\/section>/g);
  rows.forEach((r, i) => {
    const m = make[i];
    same(`${m.cake} 만들 양`, `${m.cake} ${m.amount}${m.mal ? ` (${m.mal})` : ''}`, plain(r.match(/<h3>[\s\S]*?<\/p>/)[0]));
    same(`${m.cake} 크기별`, SIZES.flatMap((s, k) => m.cells[k] ? [`${m.cake} ${s} ${m.cells[k].left ? `${m.cells[k].left}개 남음` : '모두 포장함'}`] : []).join(), [...r.matchAll(/aria-label="([^"]+)"/g)].map((x) => x[1]).join());
  });
  if (cards.length < 4 || rows.length < 10) mismatch.push('휴대폰 시안을 읽지 못함');
}

/* ---------- 그리기 ---------- */
const ic = (d, s = 20, w = 2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" style="stroke-width:${w}" aria-hidden="true">${d.split('|').map((x) => x[0] === '<' ? x : `<path d="${x}"/>`).join('')}</svg>`;
const I = {
  orders: 'M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1Z|M8 6H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-2|M9 12h6M9 16h4',
  sheet: '<rect x="4" y="4" width="16" height="16" rx="2"/>|M4 10h16M4 15h16M10 4v16', production: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  prices: 'M3 12V4h8l10 10-8 8L3 12Z|<circle cx="7.5" cy="8.5" r="1"/>', back: 'M15 5l-7 7 7 7', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/>|M8 11V8a4 4 0 0 1 8 0v3',
  check: 'M5 12.5l4.5 4.5L19 7.5', find: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z|M16 16l5 5',
};
const tokens = readFileSync(join(HERE, '../ui/ui.css'), 'utf8').match(/:root \{[\s\S]*?\}/)[0]; // 색은 휴대폰 시안의 것만 쓴다
const font = readFileSync(join(HERE, 'pretendard-subset.woff2')).toString('base64');
const SIDE = 208, X = 44, Y = 40, W = 1352, H = 812;
const css = `
@font-face{font-family:"Pretendard Variable";font-weight:45 920;src:url(data:font/woff2;base64,${font}) format("woff2")}
${tokens}
*,*::before,*::after{box-sizing:border-box;min-width:0}html{color-scheme:light}
body{margin:0;position:relative;width:1440px;height:900px;overflow:hidden;background:${BG};color:var(--grey-900);font:400 17px/1.4 "Pretendard Variable";font-variant-numeric:tabular-nums;letter-spacing:-.005em;-webkit-font-smoothing:antialiased;word-break:keep-all}
h1,h2,p,ul{margin:0;padding:0;list-style:none}button{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;padding:0;text-align:left;white-space:nowrap}
svg{display:block;flex:none;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.win,.sh{position:absolute;left:${X}px;top:${Y}px;width:${W}px;height:${H}px;border-radius:18px}
.sh{box-shadow:0 1px 3px rgba(10,20,40,.10),0 26px 46px -14px rgba(10,20,40,.30)}
.win{overflow:hidden;background:var(--white);display:grid;grid-template-columns:${SIDE}px 1fr}
.side{display:flex;flex-direction:column;padding:20px 14px 18px;border-right:1px solid var(--grey-300)}
.lights{display:flex;gap:8px;padding:0 6px}.lights i{width:12px;height:12px;border-radius:9px;background:#ff5f57}.lights i+i{background:#febc2e}.lights i+i+i{background:#28c840}
.side button{display:flex;align-items:center;gap:11px;width:100%;height:48px;padding:0 12px;border-radius:12px;color:var(--grey-700);font-weight:600}
.side .back{margin-top:22px;padding-left:8px;gap:8px;font-size:16px}
.side h2{margin:16px 12px 0;font-size:22px;line-height:30px;font-weight:700;letter-spacing:-.015em}.side p{margin:0 12px 20px;color:var(--grey-700);font-size:16px;line-height:24px}
.side nav{display:grid;gap:6px}.side .on{background:var(--blue-600);color:var(--white);font-weight:700}.side .lock{margin-top:auto}
main{display:flex;flex-direction:column}
.hd{display:flex;align-items:center;gap:16px;height:84px;padding:12px 24px 0}.hd h1{font-size:32px;line-height:44px;font-weight:700;letter-spacing:-.02em}.hd p{color:var(--grey-700);font-size:18px;padding-top:6px}
.box{display:grid;place-items:center;width:26px;height:26px;flex:none;border:2px solid var(--grey-600);border-radius:7px;background:var(--white);color:var(--white)}
.packed .box{border-color:var(--blue-600);background:var(--blue-600)}
.bit{padding:0 5px;border-radius:5px;background:var(--bit-bg);color:var(--bit);font-weight:700}
.cur{position:absolute;z-index:9;filter:drop-shadow(0 3px 5px rgba(0,0,0,.32))}`;
const MENU = [['orders', '주문 받기'], ['sheet', '주문표'], ['production', '출고계산'], ['prices', '가격표']];
const side = (on) => `<aside class="side"><div class="lights"><i></i><i></i><i></i></div><button class="back">${ic(I.back)}장부 목록</button><h2>설 대목</h2><p>2027년 2월 6일</p><nav>${MENU.map(([k, t]) => `<button${t === on ? ' class="on" aria-current="page"' : ''}>${ic(I[k], 21)}${t}</button>`).join('')}</nav><button class="lock">${ic(I.lock)}잠그기</button></aside>`;
const page = (title, on, more, body, over) => `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${title}</title><style>${css}${more}</style></head><body><div class="sh"></div><div class="win">${side(on)}<main>${body}</main></div>${over}<svg class="cur" width="42" height="42" viewBox="0 0 42 42" aria-hidden="true"><path d="M5 5 36 16.5 22 22 16.5 36Z" fill="#1d1d1f" stroke="#fff" stroke-width="2.6"/></svg></body></html>`;
const sizeText = (l) => l.unit === '빗' ? `<span class="bit">${l.size}</span>` : l.size;
const screens = {};

/* 주문표. 휴대폰은 폭에 따라 x 1008 이후, y 351 이후를 덮는다. 나머지는 x 1000 안쪽에 모으고 메모만 x 1090부터 둔다.
   메모는 이름과 같은 높이에 두어, 커서가 있는 둘째 줄의 메모가 휴대폰 위로 온전히 보이게 한다. */
const HOT = 2; // 떡을 모두 포장한 박서준 주문. 다음 할 일이 가져감이다.
const ROWS = 8;
const cake = (o) => (l) => {
  const full = l.packed === l.count;
  return `<span class="cake${full ? ' packed' : ''}${l.count > 1 ? ' many' : ''}">${o.picked ? ic(I.check, 18, 3) : `<span class="box">${full ? ic(I.check, 19, 3) : ''}</span>`}<span><b>${l.cake}</b><span class="sz">${sizeText(l)}${l.count > 1 ? ` ×${l.count} <em>${l.packed}/${l.count}</em>` : ''}</span></span></span>`;
};
screens['web-1'] = page('주문표', '주문표', `
.hd h1{flex:1}.seg{display:flex;padding:3px;border-radius:12px;background:var(--grey-100)}.seg button{width:84px;height:42px;border-radius:10px;text-align:center;color:var(--grey-700);font-weight:600}.seg .on{background:var(--white);color:var(--grey-900);font-weight:700;box-shadow:0 1px 2px oklch(.155 .06 261/.14)}
.tools{display:flex;gap:8px;height:62px;padding:2px 24px 0}.chip{height:44px;padding:0 18px;border:1px solid var(--grey-300);border-radius:99px;color:var(--grey-700);font-weight:600}.chip b{margin-left:6px;font-weight:700;color:var(--grey-900)}.chip.on,.chip.on b{background:var(--grey-900);border-color:var(--grey-900);color:var(--white)}
.find{display:flex;align-items:center;gap:8px;width:286px;height:44px;margin-left:auto;padding:0 14px;border:1px solid var(--grey-300);border-radius:12px;color:var(--grey-700)}
.r{display:grid;grid-template-columns:62px 128px 306px 118px 224px 1fr;align-items:center;height:77.5px;padding:0 20px 0 24px;border-top:1px solid var(--grey-300)}
.th{height:46px;background:var(--grey-50);color:var(--grey-700);font-size:16px;font-weight:600}
.r time{font-size:18px;font-weight:700}.who b{display:block;font-size:20px;line-height:27px;font-weight:700;letter-spacing:-.015em}.who span{display:block;color:var(--grey-700);font-size:15px;line-height:21px}
.cakes{display:grid;grid-template-columns:repeat(3,102px)}.cake{display:flex;align-items:center;gap:7px}.cake.many{grid-column:span 2}.cake b{display:block;font-size:17px;line-height:23px;font-weight:700;white-space:nowrap}.sz{display:block;font-size:17px;line-height:23px;font-weight:600;white-space:nowrap}.sz em{font-style:normal;color:var(--grey-700);margin-left:4px}
.cake.packed{color:var(--blue-600)}.cake.packed b,.cake.packed .sz{font-weight:500}
.st{display:block;width:fit-content;margin-top:3px;font-size:16px;line-height:22px;font-weight:700;white-space:nowrap}.st.ready{color:var(--blue-600)}
.pick{display:flex;align-items:center;justify-content:center;gap:4px;width:92px;height:46px;border:1px solid var(--grey-600);border-radius:12px;background:var(--white);font-weight:700}.pick.go{border-color:var(--blue-600);background:var(--blue-600);color:var(--white)}
.badge{display:inline-flex;align-items:center;height:28px;padding:0 8px;border-radius:6px;font-size:16px;line-height:1;font-weight:700;letter-spacing:-.02em;white-space:nowrap}.red{background:oklch(.94 .04 18);color:var(--red-700)}.green{background:oklch(.95 .04 154);color:var(--green-500)}.orange{background:oklch(.95 .05 56);color:var(--orange-700)}
.memo{align-self:start;padding-top:14px;line-height:24px;font-weight:600}.th .memo{align-self:center;padding:0}
.done{background:var(--grey-150);color:var(--grey-700)}.done .cake,.done .st{color:var(--grey-700)}.done .cake{gap:6px}.done .pick{border-color:transparent;background:none}
.hot{background:var(--hot);box-shadow:inset 4px 0 0 var(--grey-900)}.hot .pick{background:oklch(.44 .17 257);border-color:oklch(.44 .17 257);box-shadow:0 0 0 4px oklch(.522 .176 257/.22)}`,
`<div class="hd"><h1>주문표</h1><div class="seg"><button class="on">표</button><button>시간별</button></div></div>
<div class="tools"><button class="chip on">전체<b>${sum.all}건</b></button><button class="chip">포장 미완<b>${sum.unpacked}건</b></button><button class="chip">안 가져감<b>${sum.left}건</b></button><span class="find">${ic(I.find)}이름, 전화, 메모로 찾기</span></div>
<div class="r th"><span>시간</span><span>예약자</span><span>떡</span><span>가져감</span><span>결제 · 준비</span><span class="memo">메모</span></div>
${ORDERS.slice(0, ROWS).map((o) => `<div class="r${o.picked ? ' done' : ''}${o.no === HOT ? ' hot' : ''}"><time>${o.time}</time><span class="who"><b>${o.name}</b><span>${o.phone}</span></span><span class="cakes">${o.lines.map(cake(o)).join('')}</span><button class="pick${o.ready && !o.picked ? ' go' : ''}">${o.picked ? ic(I.check, 17, 3) : ''}가져감</button><span><span class="badge ${PAY[o.pay][1]}">${PAY[o.pay][0]}</span><span class="st${o.ready ? ' ready' : ''}">${o.ready ? '준비 완료' : `${o.packed}/${o.total} 포장`}</span></span><span class="memo">${o.memo}</span></div>`).join('')}`, '');

/* 출고계산. 칸을 누르면 뜨는 주문 창은 앱에 있는 것이다. */
const SEL = ['송편', '2되'], sel = cellOf(...SEL), sc = SIZES.indexOf(SEL[1]);
screens['web-2'] = page('출고계산', '출고계산', `
.r{display:grid;grid-template-columns:118px 186px repeat(${SIZES.length},1fr);height:52px;padding:0 16px 0 24px;border-top:1px solid var(--grey-300)}.r>*{display:flex;align-items:center}.r>.c{justify-content:center}
.th{height:48px;background:var(--grey-50);color:var(--grey-700);font-weight:600}.th .c{color:var(--grey-900);font-size:18px;font-weight:700}.th .bit{padding:1px 8px}
.nm{font-size:18px;font-weight:600}.am{gap:7px;font-size:24px;font-weight:700;letter-spacing:-.015em;white-space:nowrap}.am small{color:var(--grey-700);font-size:17px;font-weight:500;letter-spacing:0}
.n{display:flex;align-items:center;justify-content:center;gap:6px;width:88px;height:40px;border-radius:10px;background:var(--grey-100);font-size:19px;font-weight:700}.n.ok{background:none;color:var(--grey-700)}
.x{background:var(--hot)}.x .n:not(.ok){background:var(--white)}.x .n.here{box-shadow:0 0 0 2px var(--grey-900)}
.r.ex{flex:1;background:var(--grey-50)}.ex .l{grid-column:3/-1;gap:10px;padding-left:22px}.ex .n{width:auto;padding:0 16px;background:var(--white);font-size:17px;font-weight:500;box-shadow:inset 0 0 0 1px var(--grey-300)}.ex .n b{font-size:18px}.ex .n.ok{background:none;box-shadow:none}
.pop{position:absolute;z-index:5;left:858px;top:232px;width:270px;padding:18px 18px 16px;border-radius:18px;background:var(--white);box-shadow:0 0 0 1px rgba(20,30,50,.08),0 18px 44px -6px rgba(15,25,50,.32)}
.pop h2{font-size:22px;line-height:30px;font-weight:700;letter-spacing:-.015em}.pop p{color:var(--grey-700);font-size:17px;line-height:24px;margin-bottom:10px}
.pop li{display:grid;grid-template-columns:36px 1fr auto;align-items:center;height:48px;border-top:1px solid var(--grey-200)}.pop li b{font-size:18px;font-weight:700}.pop li.packed b{color:var(--blue-600);font-weight:500}.pop li span:last-child{color:var(--grey-700);font-size:16px}
.pop button{width:100%;height:46px;margin-top:8px;border-radius:12px;background:var(--grey-100);text-align:center;font-weight:700}`,
`<div class="hd"><h1>출고계산</h1><p>크기를 누르면 주문이 나와요</p></div>
<div class="r th"><span>떡</span><span>만들 양</span>${SIZES.map((s, i) => `<span class="c${i === sc ? ' x' : ''}">${s.endsWith('빗') ? `<span class="bit">${s}</span>` : s}</span>`).join('')}</div>
${make.map((m) => `<div class="r${m.cake === SEL[0] ? ' x' : ''}"><span class="nm">${m.cake}</span><span class="am">${m.amount}${m.mal ? `<small>(${m.mal})</small>` : ''}</span>${m.cells.map((c, i) => `<span class="c${i === sc ? ' x' : ''}">${c ? `<button class="n${c.left ? '' : ' ok'}${m.cake === SEL[0] && i === sc ? ' here' : ''}">${c.left ? `${c.left}개` : ic(I.check, 20, 3)}</button>` : ''}</span>`).join('')}</div>`).join('')}
${bundles.map((b) => `<div class="r ex"><span class="nm">${b.cake}</span><span class="am">${b.amount}</span><span class="l">${b.cells.map(([s, c]) => `<button class="n${c.left ? '' : ' ok'}">${s} 포장 ${c.left ? `<b>${c.left}개</b>` : ic(I.check, 18, 3)}</button>`).join('')}</span></div>`).join('')}`,
`<section class="pop"><h2>${SEL.join(' ')}</h2><p>${sel.left}개 남았어요</p><ul>${sel.entries.map((l) => `<li class="${l.packed === l.count ? 'packed' : ''}"><span class="box">${l.packed === l.count ? ic(I.check, 19, 3) : ''}</span><b>${l.o.name}</b><span>${l.o.time}</span></li>`).join('')}</ul><button>닫기</button></section>`);

/* ---------- 목업용 배치 ---------- */
// 창을 늘리지 않고 1440×900에 맞춰 열 폭과 줄 높이만 넓힌다. 내용과 글자 크기는 같다.
const args = process.argv.slice(2), MOCKUP = args[0] === '--mockup';
if (MOCKUP) {
  const full = '.sh{display:none}.win{left:0;top:0;width:1440px;height:900px;border-radius:0;grid-template-columns:220px 1fr}';
  const more = {
    'web-1': '.r{grid-template-columns:68px 138px 342px 128px 224px 1fr;height:88.5px}.r.th{height:46px}.cakes{grid-template-columns:repeat(3,114px)}.memo{padding-top:19px}',
    'web-2': '.r{grid-template-columns:128px 200px repeat(6,1fr);height:59px}.r.th{height:48px}.pop{left:868px;top:202px;width:286px}.pop li{height:50px}',
  };
  for (const n of Object.keys(screens)) screens[n] = screens[n].replace('</style>', full + more[n] + '</style>');
}

/* ---------- 검사와 저장 ---------- */
const debug = args[MOCKUP ? 1 : 0];
const shots = {}, lifts = {};
let fail = mismatch.length;
console.log('휴대폰 시안과 대조', fail ? mismatch : 'OK');
/* 목업에서 솟아오를 조각. s: 고르는 자리, i: 그중 몇 번째(생략하면 첫째), to: 여기까지 묶음, pad: [좌우, 위아래] 여백, r: 바탕이 없어 모서리 값이 없는 조각의 값 */
const HOTROW = '.r.x:not(.th)';
const LIFTS = {
  'web-1': [
    ...[0, 1, 2].map((i) => ({ s: '.r:not(.th) .cake', i, z: 12, fit: true, pad: [8, 6], r: 10 })), // 김하늘: 송편, 시루, 기름떡
    ...[3, 4].map((i) => ({ s: '.r:not(.th) .cake', i, z: 12, fit: true, pad: [8, 6], r: 10 })), // 박서준: 완두송편, 약밥
    { s: '.hot .badge', to: '.hot .st', z: 12, pad: [8, 6], r: 10 },
    { s: '.hot .pick', z: 14, tap: true },
  ],
  // 1층 표, 2층 칸과 주문 창, 3층 닫기. 커서가 있는 송편 2되는 커서가 잘리지 않게 표에 남긴다.
  'web-2': [
    { s: '.r.th', to: '.r.ex', z: 14 },
    { s: '.pop', z: 28, on: 0 },
    { s: '.pop button', z: 12, on: 1 },
    { s: `${HOTROW} .nm`, to: `${HOTROW} .am`, z: 16, on: 0, pad: [14, 0] },
    ...[0, 2, 3].map((i) => ({ s: `${HOTROW} .n`, i, z: 14, on: 0 })),
    ...[0, 1].map((i) => ({ s: '.ex .n', i, z: 14, on: 0 })),
  ],
  'phone-1': [
    ...[0, 1, 2].map((i) => ({ s: '.cake', i, z: 12, fit: true, pad: [6, -1], r: 7 })),
    { s: '.pick', z: 16, tap: true },
    { s: '.pick', i: 1, z: 16 },
  ],
  'phone-2': [{ s: '.card', z: 20 }, ...[0, 1, 2].map((i) => ({ s: '.cakes-done li', i, z: 12, on: 0, pad: [6, 4], r: 7 })), { s: '.undo', z: 12, on: 0 }],
  'phone-3': [...[0, 1, 2].map((i) => ({ s: '.make', i, z: 20 })), ...[0, 1, 2, 3].map((i) => ({ s: '.size', i, z: 12, on: 0 }))],
  // 단추를 하나씩 띄우면 10개가 넘어 숫자판은 한 줄씩 묶는다
  'phone-4': [...[0, 1, 2, 3].map((i) => ({ s: '.dots .on', i, kind: 'dome', z: 8 })), ...[0, 3, 6].map((i) => ({ s: '.keys button', i, last: i + 2, z: 16 })), { s: '.keys button', i: 9, z: 16 }],
  'phone-5': [{ s: '.sheet', z: 28 }, { s: '.acts button', z: 14, on: 0 }, { s: '.acts .go', z: 16, on: 0, tap: true }],
};
const measure = ([list, dy]) => list.map(({ s, i = 0, to, last, pad = [0, 0], fit, r, kind = 'box', z, on, tap }) => {
  const all = document.querySelectorAll(s), e = all[i], end = to ? document.querySelector(to) : last ? all[last] : e;
  if (!e || !end) throw new Error('조각이 없음: ' + s);
  // fit이면 칸의 빈 오른쪽을 빼고 글자가 끝나는 데까지만 잰다
  const rects = [e, end].map((x) => x.getBoundingClientRect()), box = { l: Math.min(...rects.map((q) => q.left)), t: Math.min(...rects.map((q) => q.top)), r: Math.max(...rects.map((q) => q.right)), b: Math.max(...rects.map((q) => q.bottom)) };
  if (fit) { const g = document.createRange(), w = document.createTreeWalker(e, 4); box.r = 0; while (w.nextNode()) if (w.currentNode.data.trim()) { g.selectNodeContents(w.currentNode); box.r = Math.max(box.r, g.getBoundingClientRect().right); } }
  const n = (v) => Math.round(v * 10) / 10;
  const x = n(Math.max(0, box.l - pad[0])), y = n(box.t - pad[1] + dy), w = n(Math.min(innerWidth, box.r + pad[0]) - x), h = n(Math.min(innerHeight, box.b + pad[1]) + dy - y);
  return { kind, x, y, w, h, ...(kind === 'box' && { r: r ?? parseFloat(getComputedStyle(e).borderTopLeftRadius) }), z, ...(on !== undefined && { on }), ...(tap && { tap }) };
});
const b = await chromium.launch();
try {
  for (const [n, html] of Object.entries(screens)) {
    const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await pg.setContent(html); await pg.evaluate(() => document.fonts.ready);
    const bad = await pg.evaluate(([name, mockup]) => {
      const first = name === 'web-1' && !mockup, out = [], $ = (s) => document.querySelector(s);
      // 커서 끝을 핵심 단추의 오른쪽 아래 모서리 안쪽에 놓는다
      const target = $('.hot .pick,.here').getBoundingClientRect(), cur = $('.cur');
      cur.style.left = `${target.right - 19}px`; cur.style.top = `${target.bottom - 17}px`;
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cv.canvas.width = cv.canvas.height = 1;
      const rgba = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
      const lum = (c) => { const v = c.map((x) => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const hit = (a, z, m = 1) => Math.min(a.right, z.right) - Math.max(a.left, z.left) > m && Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top) > m;
      const inside = (a, z) => a.left >= z.left && a.right <= z.right && a.top >= z.top && a.bottom <= z.bottom;
      const root = document.documentElement; if (root.scrollWidth > 1440 || document.body.scrollHeight > 900) out.push(`넘침 ${root.scrollWidth}x${document.body.scrollHeight}`);
      for (const e of document.querySelectorAll('.win,.side,main,.r,.r>*,.cake,.pop,.pop li,button')) if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1) out.push(`안쪽 넘침 ${e.className || e.tagName} "${e.textContent.slice(0, 20)}" ${e.scrollWidth}x${e.scrollHeight}/${e.clientWidth}x${e.clientHeight}`);
      if (!document.fonts.check('600 15px "Pretendard Variable"', '가')) out.push('글꼴 없음');
      const pop = $('.pop'), P = pop?.getBoundingClientRect(), C = cur.getBoundingClientRect(), win = $('.win').getBoundingClientRect();
      const phone = { left: 1008, top: 351, right: 1440, bottom: 1200 };
      if (P && !inside(P, win)) out.push('뜬 창이 창 밖');
      const w = document.createTreeWalker(document.body, 4), rs = [], covered = [];
      while (w.nextNode()) {
        const t = w.currentNode; if (!t.data.trim()) continue;
        const e = t.parentElement, s = getComputedStyle(e), r = document.createRange(); r.selectNodeContents(t);
        const q = r.getBoundingClientRect(), inP = !!pop?.contains(e);
        if (parseFloat(s.fontSize) < 15) out.push('작은 글자 ' + t.data);
        if (!inside(q, win)) out.push('창 밖 ' + t.data);
        if (hit(q, C)) out.push('커서가 글자를 덮음 ' + t.data);
        // 뜬 창 아래로 완전히 들어간 칸은 괜찮고, 반쯤 걸친 칸은 안 된다
        const box = (e.closest('.n') ?? e).getBoundingClientRect();
        if (P && !inP && hit(box, P, 0)) inside(box, P) ? covered.push(t.data) : out.push('뜬 창에 반쯤 덮임 ' + t.data);
        if (first && !e.closest('.memo') && hit(q, phone)) out.push('휴대폰에 가림 ' + t.data);
        let p = e, c; while (p) { const v = rgba(getComputedStyle(p).backgroundColor); if (v[3] > 250) { c = v; break; } p = p.parentElement; }
        const a = lum(rgba(s.color).slice(0, 3)), z = lum((c ?? [255, 255, 255]).slice(0, 3)), x = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (x < 4.5) out.push(`대비 ${x.toFixed(2)} ${t.data}`);
        for (const o of rs) if (o.inP === inP && Math.min(o.q.right, q.right) - Math.max(o.q.left, q.left) > 1 && Math.min(o.q.bottom, q.bottom) - Math.max(o.q.top, q.top) > 5) out.push(`겹침 ${o.t} / ${t.data}`);
        rs.push({ q, t: t.data, inP });
      }
      if (first) {
        if (hit(C, phone)) out.push('커서가 휴대폰에 가림');
        for (const e of document.querySelectorAll('.r > :not(.memo) *, .pick')) if (e.getBoundingClientRect().right > 1000) out.push('x 1000을 넘음 ' + e.textContent);
        // 메모는 1280px에서 휴대폰 왼쪽 끝(75%)보다 오른쪽에서 시작하고, 둘째 줄까지는 휴대폰 위에 있어야 반쯤 잘리지 않는다
        for (const e of document.querySelectorAll('.r:not(.th) .memo')) { if (!e.textContent) continue; const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); if (q.left < 1080 || (q.top < phone.top && q.bottom > phone.top)) out.push('메모가 반쯤 가림 ' + e.textContent); }
      }
      if (!hit(C, target, 8)) out.push('커서가 단추 밖');
      return { out: [...new Set(out)], covered };
    }, [n, MOCKUP]);
    // 글꼴에 없는 글자가 다른 글꼴로 나오지 않는지 본다
    const cdp = await pg.context().newCDPSession(pg); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'body *' });
    for (const id of nodeIds) for (const f of (await cdp.send('CSS.getPlatformFontsForNode', { nodeId: id })).fonts) if (!f.isCustomFont) bad.out.push(`다른 글꼴 ${f.familyName}`);
    const png = await pg.screenshot();
    if (MOCKUP) lifts[n] = await pg.evaluate(measure, [LIFTS[n], 0]);
    await pg.close();
    // 바깥 가장자리에 선이 없는지: 맨 끝 점이 8px 안쪽 점과 거의 같아야 한다(아래쪽 그림자의 옅은 번짐은 괜찮다)
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: iw, height: ih } = info, at = (x, y) => data.subarray((y * iw + x) * 3, (y * iw + x) * 3 + 3);
    const near = (p, q) => p.every((v, k) => Math.abs(v - q[k]) <= 3);
    let edge = 0;
    for (let x = 0; x < iw; x++) edge += !near(at(x, 0), at(x, 8)) + !near(at(x, ih - 1), at(x, ih - 9));
    for (let y = 0; y < ih; y++) edge += !near(at(0, y), at(8, y)) + !near(at(iw - 1, y), at(iw - 9, y));
    if (edge && !MOCKUP) bad.out.push(`둘레에 선이 보임 ${edge}점`);
    fail += bad.out.length; console.log(n, bad.out.length ? bad.out : 'OK', bad.covered.length ? `(뜬 창 아래: ${bad.covered.join(', ')})` : '');
    shots[n] = png;
  }

  if (MOCKUP) for (const n of [1, 2, 3, 4, 5].map((i) => `phone-${i}`)) {
    const pg = await b.newPage({ viewport: { width: 390, height: 780 } });
    await pg.goto(pathToFileURL(join(HERE, `../ui/${n}.html`)).href); await pg.evaluate(() => document.fonts.ready);
    lifts[n] = await pg.evaluate(measure, [LIFTS[n], 40]); await pg.close(); // 위 40px은 상태 표시줄
  } else {
  /* 휴대폰을 겹친 모습. 상세 페이지를 1280px에서 잰 자리(왼쪽 75%, 위 39%)에 놓고 휴대폰 테두리는 그대로 읽어 쓴다. */
  const frame = readFileSync(join(ROOT, 'src/components/portfolio/DeviceFrame.astro'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
  const uri = (buf, type) => `data:image/${type};base64,${buf.toString('base64')}`;
  const phone = uri(readFileSync(join(ROOT, 'public/images/portfolio/jangboo/screens/phone1/image.webp')), 'webp');
  const pg = await b.newPage({ viewport: { width: 1440, height: 1050 }, deviceScaleFactor: 2 });
  await pg.setContent(`<style>*{box-sizing:border-box}body{margin:0;height:1050px;position:relative;background:#3182F6;--w:313px}.bg{display:block;width:1440px;height:900px}.over{position:absolute;left:75%;top:351px}${frame}</style><img class="bg" src="${uri(shots['web-1'], 'png')}"><div class="over"><div class="device device--phone"><img src="${phone}"></div></div>`);
  await pg.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  shots.overlay = await pg.screenshot(); await pg.close();
  }
} finally { await b.close(); }

if (debug) for (const [n, png] of Object.entries(shots)) writeFileSync(join(debug, n + '.png'), png);
if (fail) { console.error(`문제 ${fail}건. 저장하지 않음`); process.exit(1); }
if (MOCKUP) {
  for (const n of ['web-1', 'web-2']) writeFileSync(join(HERE, '../screens', n + '.png'), shots[n]);
  writeFileSync(join(HERE, 'lifts.json'), `{\n${Object.entries(lifts).map(([n, l]) => `  "${n}": [\n${l.map((x) => '    ' + JSON.stringify(x)).join(',\n')}\n  ]`).join(',\n')}\n}\n`);
  process.exit();
}
for (const n of ['web-1', 'web-2']) writeFileSync(join(HERE, n + '.png'), shots[n]);
// 비교 페이지(index.html)에 넣을 그림. now-*.webp는 옛 앱 캡처라 다시 만들지 않는다(../screens/web-*.png는 이제 목업용이다)
const R = join(HERE, 'review'); mkdirSync(R, { recursive: true });
const webp = (input, out) => sharp(input).resize({ width: 1920 }).webp({ quality: 88 }).toFile(join(R, out));
await Promise.all([...[1, 2].flatMap((i) => [webp(shots[`web-${i}`], `new-${i}.webp`)]), webp(shots.overlay, 'overlay.webp')]);
