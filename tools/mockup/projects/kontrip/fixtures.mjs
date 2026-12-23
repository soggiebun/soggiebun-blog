// Kontrip 화면 캡처용 자료. 장소는 서비스에 공개된 실제 정보(places.json), 회원과 일정은 지어낸 것이다.
import { readFileSync } from 'node:fs';

export const PHOTO_ORIGIN = 'https://photos.kontrip.invalid';
const photo = (name) => `${PHOTO_ORIGIN}/${name}.webp`;

// 앱은 핀 사이가 68×88px보다 가까우면 하나만 보여 준다. 그만큼 떨어진 곳만 골랐다.
const PLACES = JSON.parse(readFileSync(new URL('./places.json', import.meta.url), 'utf8'));
// 작품 포스터는 쓰지 않는다.
const works = (p) => p.works.map((w) => ({ ...w, id: String(w.id), year: w.releaseYear, thumbnailUrl: null }));
const region = (p) => ({ region: p.region, subRegion: p.subRegion, regionEn: p.regionEn, subRegionEn: p.subRegionEn, address: p.address });
const summary = (p) => ({ ...region(p), id: p.id, name: p.name, categories: p.categories, mainCategory: p.mainCategory, coordinate: p.coordinate, thumbnailUrl: photo(p.photo), rating: null, reviewCount: 0,
  filmingWorkSummary: p.works.length ? { representativeTitle: p.works[0].title, titleEn: p.works[0].titleEn, additionalCount: p.works.length - 1 } : null });

const MEMBER = { memberId: '00000000-0000-4000-8000-000000000001', nickname: '여행자A', introduction: null, profileImageUrl: null, email: 'traveler@example.invalid', oauthProvider: 'EMAIL', createdAt: '2026-12-01T00:00:00Z', preferredLanguages: ['ko'] };
export const TRIP_ID = '00000000-0000-4000-8000-000000000101';
const stop = (index, order, visitTime, comment) => {
  const p = PLACES[index];
  return { ...region(p), id: `stop-${p.id}`, placeId: p.id, name: p.name, categories: p.categories, category: p.categories[0], placeType: p.mainCategory, city: p.region, lat: p.coordinate.lat, lng: p.coordinate.lng, thumbnailUrl: photo(p.photo), order, visitTime, comment,
    images: [{ id: `image-${p.id}`, imageUrl: photo(p.photo), displayOrder: 0 }], works: works(p) };
};
const TRIP = {
  id: TRIP_ID, title: '폭싹 속았수다 따라 제주 이틀', summary: '제주목 관아에서 시작해 제주 시내를 천천히 걷는 일정', visibility: 'public', status: 'published', startDate: '2027-04-10', endDate: '2027-04-11', dayCount: 2, stopCount: 5,
  cities: ['제주'], coverImageUrl: photo('gwana'), works: works(PLACES[0]), likeCount: 0, saveCount: 0, commentCount: 0, likedByMe: false, savedByMe: false, mine: true,
  author: { id: MEMBER.memberId, nickname: MEMBER.nickname, profileImageUrl: null }, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', publishedAt: '2026-12-01T00:00:00Z',
  days: [
    { id: 'day-1', dayNumber: 1, date: '2027-04-10', note: '', stops: [stop(0, 0, '10:00', '드라마에 나온 관아부터 둘러보기'), stop(1, 1, '11:30', '커피 마시며 쉬어 가기'), stop(2, 2, '15:00', '체크인하고 바다 보기')] },
    { id: 'day-2', dayNumber: 2, date: '2027-04-11', note: '', stops: [stop(3, 0, '10:30', '바닷가 시장 아침 구경'), stop(4, 1, '13:00', '돌아가기 전 마지막 코스')] },
  ],
};
const detail = (p) => ({ ...summary(p), nameEn: null, placeType: p.mainCategory, placeTypes: p.categories, tags: [], roadAddress: null, operationalStatus: 'NORMAL', description: p.description,
  attributes: p.accessibility ? { accessibility: p.accessibility } : {},
  images: [{ id: `photo-${p.id}`, url: photo(p.photo), alt: p.name }], featuredWorks: works(p), relatedWorks: [], reviewsSummary: { averageRating: null, reviewCount: 0, summary: null }, reviews: [],
  nearbyPlaces: PLACES.filter((o) => o !== p).slice(0, 3).map((o, i) => ({ ...summary(o), distanceMeters: 400 + i * 250 })), favoriteState: { enabled: true, favorited: false, reason: null }, sourceStatus: { 'kor-tourism': 'SUCCESS', 'barrier-free': 'SUCCESS' } });

/** 준비한 요청이면 data를, 아니면 null을 돌려준다. reader면 남의 일정을 읽는 화면이라 편집 단추가 없다. */
export function respond(method, url, { reader = false } = {}) {
  const path = url.pathname;
  if (method === 'POST' && path === '/api/places/explore') {
    return { query: '', limit: 50, bounds: { north: 33.522, south: 33.504, east: 126.545, west: 126.507 }, totalCount: PLACES.length, places: PLACES.map(summary), pageInfo: { nextCursor: null, hasNext: false } };
  }
  if (method !== 'GET') return null;
  if (path === '/api/v1/members/me') return MEMBER;
  if (path === `/api/v1/trips/${TRIP_ID}`) return { ...TRIP, mine: !reader };
  if (path === `/api/v1/trips/${TRIP_ID}/comments`) return { comments: [], nextCursor: null, hasNext: false };
  if (path === '/api/v1/review-tags') return [];
  if (path === '/api/v1/auth/csrf') return { headerName: 'X-CSRF-Token', token: 'capture' };
  if (/^\/api\/v1\/places\/\d+\/reviews$/.test(path)) return { items: [], reviews: [], summary: { averageRating: null, reviewCount: 0 }, nextCursor: null, hasNext: false };
  const place = PLACES.find((p) => path === `/api/places/${p.id}`);
  return place ? detail(place) : null;
}
