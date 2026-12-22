// 휴대폰 전체 화면(390×844)을 이루는 상태 표시줄, 주소창, 제스처 막대와 평면 기기 틀
export const SCALE = 3;
const [W, H, STATUS, GESTURE, ADDRESS] = [390, 844, 40, 24, 52];

/** 위에서부터의 높이. 주소창을 넣으면 앱 화면이 그만큼 낮아진다. */
export function phoneLayout({ address = false } = {}) {
  const bar = address ? ADDRESS : 0;
  return { width: W, height: H, status: STATUS, address: bar, app: H - STATUS - bar - GESTURE, gesture: GESTURE };
}

/** 앱 캡처의 크기가 맞지 않으면 필요한 크기를 알려 준다. 맞으면 null. */
export function inputProblem(w, h, { width, app }) {
  if (w === width * SCALE && h === app * SCALE) return null;
  return `입력 크기가 ${w}×${h}이에요. ${width}×${app}을 ${SCALE}배로 찍은 ${width * SCALE}×${app * SCALE}이어야 해요.`;
}

/** 바탕이 밝으면 검정, 어두우면 흰색. 대비가 더 큰 쪽을 고른다. */
export function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#17191c' : '#ffffff';
}

const ICONS = `
<svg width="66" height="16" viewBox="0 0 66 16" fill="currentColor">
  <rect x="0" y="10" width="3" height="4" rx=".8"/><rect x="4.6" y="7.4" width="3" height="6.6" rx=".8"/>
  <rect x="9.2" y="4.7" width="3" height="9.3" rx=".8"/><rect x="13.8" y="2" width="3" height="12" rx=".8"/>
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <path d="M22.6 6.1a10.4 10.4 0 0 1 14.8 0M25.4 9a6.5 6.5 0 0 1 9.2 0"/>
  </g>
  <circle cx="30" cy="12.4" r="1.7"/>
  <rect x="42.6" y="3.1" width="19.8" height="10.4" rx="3" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <rect x="44.5" y="5" width="12.6" height="6.6" rx="1.4"/>
  <path d="M63.9 6.5v3.6a1.9 1.9 0 0 0 0-3.6z"/>
</svg>`;
const HOLE = `<svg class="hole" width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="7" fill="#08090a"/><circle cx="7" cy="7" r="3.4" fill="#181b22"/><circle cx="7" cy="7" r="1.5" fill="#08090a"/><circle cx="5.9" cy="5.7" r=".7" fill="#5b6270"/></svg>`;
const text = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 앱 위아래에 붙일 조각의 HTML. ids는 위에서부터 찍을 요소다. fontUrl은 SUIT 글꼴의 data 주소. */
export function partsOf({ bar, nav, time, address = '', fontUrl = '' }) {
  const l = phoneLayout({ address: Boolean(address) });
  const ink = inkOn(bar);
  // 주소창: 둥근 칸과 주소, 메뉴 점 세 개만 있는 단순한 모양. 특정 브라우저를 흉내 내지 않는다
  const url = `<div id="address"><span>${text(address)}</span><i></i></div>`;
  const html = `<!doctype html><style>
@font-face{font-family:"SUIT Variable";src:url(${fontUrl});font-weight:100 900}
body{margin:0;width:${W}px;font-family:"SUIT Variable",sans-serif}
div{position:relative;box-sizing:border-box}
#status{height:${STATUS}px;display:flex;align-items:center;justify-content:space-between;padding:0 24px 0 28px;background:${bar};color:${ink}}
#status b{font:700 15px/1 "SUIT Variable"}
#status svg{display:block}
#status .hole{position:absolute;left:${W / 2 - 7}px;top:${STATUS / 2 - 7}px}
#address{height:${ADDRESS}px;display:flex;align-items:center;gap:14px;padding:4px 20px 8px 14px;background:${bar};color:${ink}}
#address span{flex:1;height:40px;border-radius:20px;background:color-mix(in srgb,${ink} 8%,${bar});font-size:15px;font-weight:500;line-height:40px;text-align:center;overflow:hidden;white-space:nowrap}
#address i{width:4px;height:4px;border-radius:50%;background:${ink};box-shadow:0 -6px ${ink},0 6px ${ink}}
#gesture{height:${GESTURE}px;background:${nav}}
#gesture i{position:absolute;left:${W / 2 - 54}px;top:${GESTURE / 2 - 2}px;width:108px;height:4px;border-radius:2px;background:${inkOn(nav)}}
</style>
<div id="status"><b>${text(time)}</b>${HOLE}${ICONS}</div>${address ? url : ''}<div id="gesture"><i></i></div>`;
  return { html, layout: l, ids: ['status', ...(address ? ['address'] : []), 'gesture'] };
}

/**
 * 평면 휴대폰 틀: 바깥부터 금속 테두리 → 유리 가장자리 → 검은 베젤 → 화면. 치수는 모두 기기 폭(--w)의 비율이다.
 * 3D 모형(stage/mock.js의 phone)도 같은 비율을 쓴다.
 */
export const PHONE_CSS = `
.phone{--rim:calc(var(--w)*.011);--bezel:calc(var(--w)*.021);--screen-r:calc(var(--w)*.106);
  flex:none;box-sizing:border-box;position:relative;width:var(--w);padding:calc(var(--rim) + var(--bezel));
  border-radius:calc(var(--screen-r) + var(--rim) + var(--bezel));background:#c3c6ca;
  box-shadow:inset 0 0 0 calc(var(--w)*.0025) #7d8086,0 calc(var(--w)*.008) calc(var(--w)*.014) rgb(12 16 30/.28),
    0 calc(var(--w)*.04) calc(var(--w)*.07) calc(var(--w)*-.012) rgb(12 16 30/.34)}
.phone img{display:block;width:100%;aspect-ratio:390/844;border-radius:var(--screen-r);background:#08090a;
  box-shadow:0 0 0 calc(var(--w)*.018) #08090a,0 0 0 var(--bezel) #3a3d42}
.phone::before,.phone::after{content:"";position:absolute;left:100%;width:calc(var(--w)*.009);
  border-radius:0 calc(var(--w)*.006) calc(var(--w)*.006) 0;background:#8a8d93;box-shadow:inset calc(var(--w)*-.0025) 0 0 #64676d}
.phone::before{top:21%;height:12.5%}
.phone::after{top:37%;height:7.5%}`;
