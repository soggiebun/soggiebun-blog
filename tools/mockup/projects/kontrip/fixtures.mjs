// Kontrip 화면 캡처용 예시 자료. 작품, 장소, 회원은 모두 지어낸 것이다.
export const PHOTO_ORIGIN = 'https://photos.kontrip.invalid';
const photo = (name) => `${PHOTO_ORIGIN}/${name}.webp`;

const WORKS = {
  post: { id: '9101', title: '달빛 우체국', titleEn: 'Moonlight Post Office', category: 'drama', year: 2026, releaseYear: 2026, thumbnailUrl: photo('stairs') },
  summer: { id: '9102', title: '여름의 골목', titleEn: 'Summer Alley', category: 'movie', year: 2025, releaseYear: 2025, thumbnailUrl: photo('books') },
};
const region = { region: '서울', subRegion: '종로구', regionEn: 'Seoul', subRegionEn: 'Jongno-gu', address: '서울 종로구' };
// 앱은 핀 사이가 68×88px보다 가까우면 하나만 보여 준다. 좌우로 충분히 벌려 둔다.
const PLACES = [
  { id: '9001', name: '달빛 우체국 앞 계단', categories: ['filming', 'tourism'], mainCategory: '촬영지', photo: 'stairs', lat: 37.5747, lng: 126.9683, work: 'post',
    description: '드라마 「달빛 우체국」에서 두 주인공이 처음 만난 계단입니다. 해가 진 뒤 가로등이 켜지면 작품 속 분위기를 그대로 느낄 수 있습니다.' },
  { id: '9002', name: '여름 골목 서점', categories: ['filming'], mainCategory: '촬영지', photo: 'books', lat: 37.5754, lng: 126.981, work: 'summer', description: '영화 「여름의 골목」의 배경이 된 작은 서점입니다.' },
  { id: '9003', name: '언덕 전망 마당', categories: ['tourism'], mainCategory: '관광지', photo: 'view', lat: 37.5711, lng: 126.9937, description: '동네 지붕이 한눈에 보이는 전망 마당입니다.' },
  { id: '9004', name: '골목 국숫집', categories: ['restaurant'], mainCategory: '맛집', photo: 'noodle', lat: 37.5704, lng: 126.9747, description: '맑은 국물의 국수를 내는 식당입니다.' },
  { id: '9005', name: '담장 옆 한옥 숙소', categories: ['accommodation'], mainCategory: '숙소', photo: 'hanok', lat: 37.5722, lng: 126.9873, description: '돌담 옆 마당이 있는 한옥 숙소입니다.' },
];
const summary = (p) => ({ ...region, id: p.id, name: p.name, categories: p.categories, mainCategory: p.mainCategory, coordinate: { lat: p.lat, lng: p.lng }, thumbnailUrl: photo(p.photo), rating: null, reviewCount: 0,
  filmingWorkSummary: p.work ? { representativeTitle: WORKS[p.work].title, titleEn: WORKS[p.work].titleEn, additionalCount: 0 } : null });

const MEMBER = { memberId: '00000000-0000-4000-8000-000000000001', nickname: '여행자A', introduction: null, profileImageUrl: null, email: 'traveler@example.invalid', oauthProvider: 'EMAIL', createdAt: '2026-12-01T00:00:00Z', preferredLanguages: ['ko'] };
export const TRIP_ID = '00000000-0000-4000-8000-000000000101';
const stop = (index, order, visitTime, comment) => {
  const p = PLACES[index];
  return { ...region, id: `stop-${p.id}`, placeId: p.id, name: p.name, categories: p.categories, category: p.categories[0], placeType: p.mainCategory, city: '서울', lat: p.lat, lng: p.lng, thumbnailUrl: photo(p.photo), order, visitTime, comment,
    images: [{ id: `image-${p.id}`, imageUrl: photo(p.photo), displayOrder: 0 }], works: p.work ? [WORKS[p.work]] : [] };
};
const TRIP = {
  id: TRIP_ID, title: '달빛 우체국 따라 걷는 이틀', summary: '드라마 속 계단에서 시작해 골목과 한옥까지 천천히 걷는 일정', visibility: 'public', status: 'published', startDate: '2027-04-10', endDate: '2027-04-11', dayCount: 2, stopCount: 5,
  cities: ['서울'], coverImageUrl: photo('view'), works: [WORKS.post, WORKS.summer], likeCount: 0, saveCount: 0, commentCount: 0, likedByMe: false, savedByMe: false, mine: true,
  author: { id: MEMBER.memberId, nickname: MEMBER.nickname, profileImageUrl: null }, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', publishedAt: '2026-12-01T00:00:00Z',
  days: [
    { id: 'day-1', dayNumber: 1, date: '2027-04-10', note: '', stops: [stop(0, 0, '10:00', '두 주인공이 처음 만난 계단'), stop(1, 1, '11:30', '영화에 나온 창가 자리'), stop(3, 2, '13:00', '점심은 따뜻한 국수')] },
    { id: 'day-2', dayNumber: 2, date: '2027-04-11', note: '', stops: [stop(2, 0, '10:30', '지붕이 내려다보이는 곳'), stop(4, 1, '15:00', '한옥에서 하룻밤')] },
  ],
};
const detail = (p) => ({ ...summary(p), nameEn: null, placeType: p.mainCategory, placeTypes: p.categories, tags: [], roadAddress: null, operationalStatus: 'NORMAL', description: p.description,
  attributes: { accessibility: { wheelchair_accessible: '경사로로 들어갈 수 있음', elevator: '옆 건물에 있음', accessible_restroom: '1층에 있음' } },
  images: [{ id: `photo-${p.id}`, url: photo(p.photo), alt: p.name }], featuredWorks: p.work ? [WORKS[p.work]] : [], relatedWorks: [], reviewsSummary: { averageRating: null, reviewCount: 0, summary: null }, reviews: [],
  nearbyPlaces: PLACES.filter((o) => o !== p).slice(0, 3).map((o, i) => ({ ...summary(o), distanceMeters: 400 + i * 250 })), favoriteState: { enabled: true, favorited: false, reason: null }, sourceStatus: { 'kor-tourism': 'SUCCESS', 'barrier-free': 'SUCCESS' } });

/** 준비한 요청이면 data를, 아니면 null을 돌려준다. reader면 남의 일정을 읽는 화면이라 편집 단추가 없다. */
export function respond(method, url, { reader = false } = {}) {
  const path = url.pathname;
  if (method === 'POST' && path === '/api/places/explore') {
    return { query: '', limit: 50, bounds: { north: 37.582, south: 37.564, east: 127.002, west: 126.96 }, totalCount: PLACES.length, places: PLACES.map(summary), pageInfo: { nextCursor: null, hasNext: false } };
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
