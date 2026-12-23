// 휴대폰 화면 3장의 HTML을 이 폴더에 만든다. shot.mjs가 불러 쓴다.
import { readFileSync, writeFileSync } from 'node:fs';
import { respond, TRIP_ID } from '../fixtures.mjs';
const D = import.meta.dirname;
const get = (p, m = 'GET') => respond(m, new URL('http://x' + p), { reader: true });
const list = get('/api/places/explore', 'POST').places, place = get('/api/places/25791'), trip = get('/api/v1/trips/' + TRIP_ID);
const pins = JSON.parse(readFileSync(D + '/pins.json')).pins;
const ic = (n, s = 18, w = 2) => readFileSync(`${D}/assets/icons/${n}.svg`, 'utf8').replace(/\s+/g, ' ').replace(/<svg[^>]*>/, `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`);
const pic = (u) => '../photos' + new URL(u).pathname;
const KO = { filming: '촬영지', tourism: '관광지', restaurant: '맛집', accommodation: '숙소' };
const badge = (k) => `<span class="badge">${ic('category-' + k, 13)}${KO[k]}</span>`;
const svg = (s, d) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LABEL = { access_route: '접근로', main_entrance: '주출입구', wheelchair_rental: '휠체어 대여', accessible_restroom: '장애인 화장실' };
const where = (p) => `${p.region} ${p.subRegion}`;
const short = (s) => s.replace('제주특별자치도 ', '').replace(/ \(.*\)$/, '');
const top = `<header class="top"><a href="#" aria-label="Kontrip 홈"><span><img src="assets/kontrip-wordmark.svg" alt="Kontrip"></span></a><button type="button" aria-label="메뉴 열기"><i></i><i></i><i></i></button></header>`;
const page = (n, title, path, body) => writeFileSync(`${D}/phone-${n}.html`, `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=390"><title>${title}</title><link rel="stylesheet" href="phone.css"></head>
<body>
${top}
${body}
</body></html>
`);

page(1, 'Kontrip 지도 개선 시안', '/map', `<main>
<div class="map" role="img" aria-label="제주시 지도"></div>
${pins.map((p) => `<button type="button" class="pin" style="left:${p.x}px;top:${p.y + 72}px" aria-label="${p.rank}번 ${list[p.rank - 1].name}"><svg width="36" height="48" viewBox="0 0 36 48"><path d="M18 47C15.500 40 1 30 1 18a17 17 0 0 1 34 0c0 12-14.500 22-17 29Z" fill="#ff9a3c" stroke="#fff" stroke-width="1.500"/><circle cx="18" cy="18" r="12" fill="#fff"/></svg><b>${p.rank}</b></button>`).join('\n')}
<div class="search">${ic('search', 20)}<span>작품이나 장소 이름</span><button type="button" aria-label="검색"><i>${ic('search-submit', 18)}</i></button></div>
<div class="chips">${Object.keys(KO).map((k) => `<button type="button"><span>${ic('category-' + k, 17)}${KO[k]}</span></button>`).join('')}</div>
<button type="button" class="here" style="top:442px" aria-label="현재 위치">${ic('current-location', 22)}</button>
<section class="sheet"><button type="button" class="grab" aria-label="결과 목록 펼치기" aria-expanded="false"><i></i></button>
<div class="head"><h1>이 지역 장소 ${list.length}곳</h1><p>${ic('map-pin', 15)}${where(list[0])}</p></div>
${list.slice(0, 2).map((p, i) => `<a class="res" href="#"><div><div class="badges">${p.categories.map(badge).join('')}</div><h2><b>${i + 1}</b>${p.name}</h2><p>${short(p.address)}</p>${p.filmingWorkSummary ? `<p class="w">${p.filmingWorkSummary.representativeTitle} 촬영</p>` : ''}</div><img src="${pic(p.thumbnailUrl)}" alt=""></a>`).join('\n')}
</section></main>`);

const w = place.featuredWorks[0], a = place.attributes.accessibility;
page(2, 'Kontrip 장소 개선 시안', '/places/…', `<main>
<img class="hero" src="${pic(place.thumbnailUrl)}" alt="${place.name}">
<div class="pl"><div class="badges">${place.categories.map(badge).join('')}<small>${where(place)}</small></div>
<div class="ttl"><h1>${place.name}</h1><button type="button" aria-label="컬렉션에 저장">${ic('heart', 20)}</button></div>
<a class="work" href="#"><i>${ic('category-filming', 20)}</i><span><b>${w.title}</b><small>드라마 · ${w.year}</small></span>${ic('chevron-right', 20)}</a></div>
<nav class="tabs"><a class="on" href="#">장소 정보</a><a href="#">촬영 작품</a><a href="#">지도</a><a href="#">리뷰</a></nav>
<div class="info"><section><h2>장소 소개</h2><p class="clamp">${place.description}</p></section>
<section><h2>무장애 정보</h2><dl>${Object.entries(LABEL).map(([k, v]) => `<div><dt>${v}</dt><dd>${a[k].ko}</dd></div>`).join('')}</dl></section></div>
</main>`);

const d = trip.days[0], dot = (s) => s.replaceAll('-', '.');
page(3, 'Kontrip 일정 개선 시안', '/trips/…', `<main>
<div class="trip"><div class="row"><a class="back" href="#">${ic('chevron-left', 18)}여행 코스</a><button type="button" class="like">${ic('heart', 18)}좋아요</button></div>
<h1>${trip.title}</h1><p>${trip.summary}</p>
<div class="by"><i>여</i><b>${trip.author.nickname}</b><span>1박 2일</span><span>${ic('map-pin', 15)}제주</span></div></div>
<div class="bar"><button type="button" class="day">Day 1 · ${dot(d.date).slice(5)} · ${d.stops.length}곳${ic('chevron-down', 20)}</button><button type="button" class="tomap">${ic('map', 18)}지도</button></div>
<div class="dayh"><h2>Day 1</h2><time>${dot(d.date)}</time></div>
<ol class="stops">${d.stops.map((s, i) => `<li><div class="rail"><b>${i + 1}</b><time>${s.visitTime}</time></div><a class="card" href="#"><div><h3>${s.name}</h3><div class="badges">${badge(s.category)}</div><p class="ad">${ic('map-pin', 15)}${short(s.address)}</p></div><img src="${pic(s.thumbnailUrl)}" alt=""><p class="im">${s.comment}</p></a></li>`).join('\n')}</ol>
</main>`);
