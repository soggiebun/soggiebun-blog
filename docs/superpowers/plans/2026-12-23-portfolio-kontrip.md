# Kontrip 포트폴리오 상세 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/portfolio/kontrip/`에 글, 구조도 3개, 앱 화면 5장, 목업 7컷을 채워 백엔드 설계 판단이 읽히는 상세 페이지를 만든다.

**Architecture:** 글은 `src/content/projects/kontrip.yaml` 하나에 넣는다. 화면은 로컬 앱에 가짜 응답을 끼워 캡처하고, 그 캡처를 공통 목업 도구에 넣어 이미지와 영상을 만든다. 공통 틀의 코드는 고치지 않는다.

**Tech Stack:** Astro 콘텐츠(YAML), SVG, Playwright(캡처), `tools/mockup`(목업), vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md`, 스타일은 `docs/superpowers/plans/2026-12-23-portfolio-base.md`의 "스타일 기준"

## Global Constraints

- **선행 조건:** 이 계획이 승인되면 `portfolio/base`(커밋 `be1caa9` 이후)를 이 branch에 합치고 Task 1~3을 시작한다. 목업(Task 4)은 공통 틀의 스타일 견본이 승인된 뒤 시작한다. 공개(Task 5 Step 5~6)는 공통 틀이 `main`에 들어온 뒤에 한다.
- 이 계획을 사용자가 승인하기 전에는 아무것도 만들지 않는다.
- 공통 틀(`src/lib/project*.ts`, `src/components/portfolio/`, `tools/mockup/`의 공용 파일)과 `/about/` 파일은 고치지 않는다.
- 앱 저장소(`C:\Users\user\Desktop\workspace\kontrip`)는 읽기만 한다. `.env*`는 열지 않는다.
- 장소 정보와 사진은 서비스에 공개된 실제 자료를 쓰고, 회원과 일정은 지어낸 것으로 찍는다. 사진은 공공누리 1유형만 쓰고 출처(한국관광공사)를 적는다. 캡처 중 요청은 백엔드에 닿지 않게 막는다.
- 이미 떠 있는 `localhost:3016` 앱과 4321 서버는 끄거나 다시 시작하지 않는다.
- **읽는 사람:** 코드를 볼 수 없고 앱을 써 본 적도 없는 채용 담당자가 이 페이지만 읽고 이해해야 한다.
  - 화면에서 사용자가 겪는 상황을 먼저 쓰고, 그다음 문제, 바꾼 것, 달라진 것 순서로 쓴다.
  - 기술 용어는 쉬운 말로 설명한 뒤 괄호에 한 번만 붙인다. 함수, 파일, API 주소, 테스트 이름은 페이지에 쓰지 않는다.
  - 여행 "코스"는 "여행 일정"으로, 외부 데이터는 "공공 관광 정보"로 쓴다. 구조도, 캡션, 대체 글도 같다.
- 대표색 `#22A6AA`, 옅은 면 `#DCEAE8`, 대표색 위 글자 `#121212`.
- 이미지와 영상은 합쳐 3MB 안팎. 이미지 한 장 250KB, 영상 하나 1.1MB 이하가 목표다.
- 성능 수치는 쓰지 않는다. 응답 시간을 잰 기록이 없다(`kontrip-backend/docs/api/place.md:131`).
- 커밋과 push는 사용자가 확인한 뒤에만 한다.

## Review Focus

1. 캡처에 실제 회원 이름이나 실제 작품이 섞임: 가짜 응답이 없는 요청은 막고 스크립트를 실패시킨다. (Task 3)
2. 구조도가 API 문서와 다르다는 지적: 문서가 아니라 지금 코드의 `findPage` 경로를 그렸는지 확인한다. (Task 2)
3. 휴대폰에서 구조도 글자가 작음: 880px 기준 글자가 16px 이상이다. (Task 2)
4. 이미지 이름이 달라 페이지에서 깨짐: YAML의 모든 경로에 파일이 있는지 검사한다. (Task 5)
5. 지도가 뜨기 전에 찍힘: 번호 핀 5개가 보인 뒤에만 찍는다. (Task 3)

## 파일 구조

| 파일 | 맡은 일 |
|---|---|
| `src/content/projects/kontrip.yaml` | 상세 페이지의 모든 글과 이미지 경로 |
| `public/images/portfolio/kontrip/**` | 구조도, 앱 화면, 목업 결과 |
| `tools/mockup/projects/kontrip/capture.mjs` | 가짜 응답을 끼워 화면 5장을 찍음 |
| `tools/mockup/projects/kontrip/fixtures.mjs` | 가짜 작품, 장소, 코스, 회원 |
| `tools/mockup/projects/kontrip/photos/` | 화면에 쓸 장소 사진 5장(한국관광공사, 공공누리 1유형) |
| `tools/mockup/projects/kontrip/{project.json,screens/}` | 목업 설정과 캡처 |
| `tests/unit/project-kontrip.test.ts` | 공개 조건과 파일 유무 검사 |

## 기본 정보

| 칸 | 값 | 근거 |
|---|---|---|
| 제목 / slug / 순서 | Kontrip / `kontrip` / 1 | 설계 |
| 틀 / 플랫폼 / 대표색 | 웹앱형 / 웹 / `#22A6AA` | `kontrip-frontend/PRODUCT.md`, `src/styles/brand-tokens.css` |
| 영문 이름(가장 큰 글자) | Kontrip (`titleEn`) | `PRODUCT.md`, 공통 스타일 기준 |
| 표제(두 번째로 큰 글자) | `드라마 속 장면에서` ⏎ `실제 그 장소로` | 사용자 결정, `PRODUCT.md`의 제품 원칙 1 |
| 한 줄 설명 | 드라마와 영화 촬영지를 지도에서 찾고 여행 일정으로 묶는 웹 서비스 | `PRODUCT.md` |
| 결과 한 줄 | 촬영지 찾기부터 여행 일정 짜기까지 한국어와 영어로 제공 | `PRODUCT.md` |
| 역할 | 기획 · 백엔드 · 프론트엔드 · 데이터베이스 | 사용자 답변 |
| 기간 | 시작 `2026-05-25`, 종료일 비움(진행 중) | 첫 커밋, 사용자 답변 "계속 개발 중" |
| 기술 | Java 21, Spring Boot, jOOQ, PostgreSQL · PostGIS, Next.js, TypeScript | `README.md`, `package.json` |
| 링크 | `links: []` | |
| 첫 화면 캡션 | 지도에서 촬영지를 찾는 화면. 장소 사진 출처: 한국관광공사 | |

## 구간별 글

근거의 커밋은 모두 `kontrip-backend`다.

"본문"과 "한 문장"만 페이지에 나온다. 나머지는 작업용이다.

### 과제
- **한 문장:** 한국어를 모르는 팬은 드라마 속 그 장소가 어디인지 찾기 어렵습니다.
- **본문:** Kontrip은 드라마와 영화 속 장소를 지도에서 찾고, 가고 싶은 곳을 모아 여행 일정을 짜는 웹 서비스입니다. 작품으로 촬영지를 찾고, 반대로 장소를 눌러 그곳에서 찍은 작품을 볼 수 있습니다. 마음에 드는 곳은 1일차, 2일차로 나누어 여행 일정에 담습니다. 화면은 한국어와 영어로 볼 수 있습니다.
- **근거:** 사용자 답변(만든 이유), `PRODUCT.md`

### 목표와 제약
- **본문:** 작품을 찾고, 장소를 살펴보고, 일정을 짜는 일을 한 서비스 안에서 끝내는 것이 목표였습니다. 여행 중에는 휴대폰으로 보므로 작은 화면에서도 같은 일을 할 수 있어야 했습니다.

  장소의 이름, 주소, 위치는 Kontrip이 직접 가지고 있습니다. 소개와 이용 정보는 공공 관광 정보에서 가져오는데, 저장하지 않고 필요할 때마다 받아 오기로 했습니다. 그래서 이 정보가 늦게 오거나 오지 않을 때를 대비해야 했습니다.
- **근거:** `PRODUCT.md`의 Operating Context, `README.md`의 "TourAPI 실시간 조회"

### 접근
- **한 문장:** 지도 안에 장소가 많을 때, 무엇을 먼저 보여 줄지 정하는 일이 가장 중요했습니다.
- **본문:** 지도를 열면 그 안에 있는 촬영지, 관광지, 맛집, 숙소가 목록으로 나옵니다. 순서를 정하지 않으면 사진 없는 곳이 앞에 오거나 한 종류만 길게 이어질 수 있습니다. 그래서 사진이 있는 곳과 촬영지, 관광지를 앞에 뒀습니다. 또 종류마다 따로 순위를 매긴 뒤 한 목록으로 합쳐, 한 종류로 덜 몰리게 했습니다.

  처음에는 데이터베이스에서 장소를 일부만 꺼낸 뒤 서버 프로그램이 순서를 정했습니다. 이 방식은 꺼내 온 장소끼리만 비교하므로, 전체에서 앞에 나와야 할 장소를 놓칠 수 있습니다. 그래서 데이터베이스가 지도 안의 장소를 모두 비교해 순서를 정하도록 바꿨습니다(SQL). 같은 조건으로 다시 찾으면 같은 순서로 나옵니다.
- **근거:** 예전 방식 `56492b7`, 바꾼 커밋 `78eeba4`, 지금 코드 `JooqPlaceExploreReader.java`의 `fetchPagedBrowseRows`와 `fetchRankedBrowseRows`
- **옮긴 이유:** 사용자 답변. 예전 `PlaceExploreReranker.java`(`56492b7`)도 미리 뽑은 후보만 다시 정렬한다.
- **쓰지 않을 내용:** API 문서의 "종류별 상위 50개"와 "60% 상한". 지금 API가 쓰는 `findPage`에는 상위 50개 제한이 없고, 60% 상한은 앞선 정렬 기준에서 순서가 이미 정해져 결과를 바꾸지 않는다.

### 선택 1. 관광 정보가 늦어도 장소 화면은 열립니다
- **본문:** 장소를 누르면 소개와 함께 휠체어 이용 정보, 반려동물 동반 정보도 볼 수 있습니다. 이 정보들은 종류마다 따로 받아 와야 합니다. 하나씩 차례로 기다리면 하나만 늦어도 전체가 늦어집니다.

  그래서 여러 정보를 동시에 요청하고, 정해 둔 시간까지만 기다립니다. 관광 정보를 주는 곳에 연결되는 데 1.5초, 연결된 뒤 답이 오는 데 2.5초가 한도입니다. 예를 들어 반려동물 정보가 제때 오지 않으면 그 정보만 빼고 나머지를 보여 줍니다. 장소 이름, 주소, 위치는 미리 가지고 있어서 관광 정보가 오지 않아도 볼 수 있습니다.
- **근거:** `e4fcb88`, `PlaceLiveEnrichmentService.java`, `PlaceLiveMergePolicy.java`, `LiveTourApiProperties.java`(기본값)

### 선택 2. 일정을 저장할 때 되풀이되던 일을 줄였습니다
- **본문:** 여행 일정에는 들르는 곳마다 사진을 올릴 수 있습니다. 이틀 동안 다섯 곳을 도는 일정을 저장한다고 해 보겠습니다. 예전에는 서버가 다섯 곳의 정보를 하나씩 찾고, 사진도 제대로 올라왔는지 한 장씩 확인했습니다. 들르는 곳과 사진이 늘면 같은 일을 그만큼 더 되풀이했습니다.

  지금은 필요한 장소를 모아 한꺼번에 찾고, 사진도 모아서 확인한 뒤 함께 저장합니다(일괄 처리). 들르는 곳이 늘어도 장소를 찾는 요청 횟수는 늘지 않습니다.
- **근거:** `845a4bd`의 `TripCourseService.java`, `GcsObjectStorageAdapter.java`

### 화면 모음
- **본문:** 왼쪽부터 지도에서 장소 찾기, 휴대폰으로 찾기, 장소 살펴보기, 완성한 일정 보기, 컴퓨터에서 일정 짜기입니다.

### 결과
- **한 문장:** 촬영지를 찾는 일부터 여행 일정을 짜는 일까지 한 서비스 안에서 이어집니다.
- **본문:** 지도에서 장소를 고르고, 정보를 확인하고, 날짜별 일정에 담아 저장할 수 있습니다. 관광 정보 일부가 오지 않아도 장소 화면은 열립니다.

  지금은 휴대폰에서 더 쓰기 편하도록 화면을 고치며 계속 개발하고 있습니다.
- **근거:** 아래 테스트, `kontrip-frontend/docs/mobile/plans/`, 사용자 답변

### 확인한 방법
- **본문:** 문제가 생길 만한 상황을 만들어 자동으로 검사했습니다(자동 테스트). 검사한 것은 세 가지입니다. 목록을 조금씩 나눠 보든 한 번에 많이 보든 장소가 같은 순서로 나오는지, 관광 정보 하나가 늦어도 나머지가 나오는지, 여러 곳이 담긴 일정을 저장할 때 장소와 사진을 한꺼번에 찾는지입니다.

  실제 서비스 환경에서 얼마나 빨라졌는지는 아직 재지 않아 수치를 적지 않았습니다.
- **근거:** `browseKeepsTheSameRankPrefixWhenPageSizeChangesAndPrefersUsableImagesWithinTheRank`, `timeoutDoesNotDiscardSuccessfulSources`, `courseCreationLoadsAllStopPlacesInOneBatch`, `courseCreationLoadsAllStopImagesInOneBatch`. Task 1 Step 1에서 실제로 돌린다.

### 아쉬운 점과 다음에 바꿀 점
- **본문:** 장소 하나를 볼 때는 관광 정보가 필요하지만, 여러 장소를 늘어놓는 지도 목록에는 필요하지 않습니다. 그런데 지금은 목록을 만들 때도 같은 요청을 보내고 답을 기다립니다. 목록에 쓰지도 않는 정보 때문에 사용자가 더 기다릴 수 있습니다. 다음에는 목록을 먼저 보여 주고, 관광 정보는 장소를 눌렀을 때만 가져오도록 바꾸려고 합니다.
- **근거:** 사용자 답변, `PlaceExploreService.java`의 `enrichLinkedDatasets`(반환값을 쓰지 않음)

## 구조도

공통: `viewBox` 폭 880, 글자 16px 이상, 1px 선 `#121212`, 각진 칸, 왼쪽에서 오른쪽. 강조 칸 하나만 `#22A6AA`.

| 자리 | 그림 속 글자와 흐름 | 강조 | 캡션 |
|---|---|---|---|
| 접근 | 지금 보는 지도 → 그 안의 장소 모두 찾기 → 종류별로 줄 세우기 → 한 줄로 합치기 → 화면의 목록. 아래에 "사진이 있는 곳, 촬영지·관광지 먼저" | 종류별로 줄 세우기 | 지도를 열고 목록이 나올 때까지 |
| 선택 1 | 장소를 누름 → 동시에 요청 → 세 갈래(장소 소개: 도착 / 휠체어 이용 정보: 도착 / 반려동물 정보: 시간 초과) → 온 것만 모으기 → 장소 화면 | 온 것만 모으기 | 하나가 늦어도 나머지로 화면을 엽니다 |
| 선택 2 | 위아래 비교. "예전: 다섯 곳이면 다섯 번" 1번 장소 찾기 → 2번 장소 찾기 → … → 5번 장소 찾기. "지금: 다섯 곳을 한꺼번에" 다섯 곳 모으기 → 한꺼번에 찾기 → 함께 저장 | 한꺼번에 찾기 | 다섯 곳이 담긴 일정을 저장할 때 |

- "접근"의 가운데 세 칸은 "데이터베이스가 하는 일"이라고 적은 테두리로 묶는다.
- 칸 수는 그림마다 7개 이하다. 선택 2는 예전 3칸("…"은 칸이 아니라 글자)과 지금 3칸이다.
- 대체 글은 위 흐름을 한 문장으로 풀어 쓴다.

## 캡처

| 파일 | 화면 | 크기 | 보여 줄 상태 |
|---|---|---|---|
| `web-1` | `/map` | 1440×900, 2배 | 왼쪽 목록 5곳, 번호 핀 5개, 첫 장소의 상세 패널이 열림 |
| `web-2` | `/trips/<가짜 id>/edit` | 1440×900, 2배 | 2일 코스, 1일차에 들르는 곳 3개와 지도 경로 |
| `phone-1` | `phone/`에서 만든 지도 화면 | 390×844, 3배 | 지도와 낮은 장소 목록 |
| `phone-2` | `phone/`에서 만든 장소 화면 | 390×844, 3배 | 장소 소개와 무장애 정보(접근로, 주출입구, 휠체어 대여, 화장실) |
| `phone-3` | `phone/`에서 만든 일정 화면 | 390×844, 3배 | 같은 코스의 읽기 화면 |

- **방법:** 이미 떠 있는 `http://localhost:3016`을 Playwright로 열고 `/api/**` 요청을 모두 가로채 준비한 응답을 준다. 로그인, DB, 외부 관광 API를 쓰지 않는다. 지도 바탕만 실제 카카오맵이다.
- **꺼져 있으면:** 앱을 켜도 되는지 사용자에게 먼저 묻는다.
- **랜딩 화면은 찍지 않는다.** 실제 드라마 제목과 인물 그림이 들어 있다(`kontrip-frontend/docs/design/asset-index.md`).
- **화면에 넣는 데이터:** 장소는 `tools/mockup/projects/kontrip/places.json`에 있다.

| 종류 | 값 |
|---|---|
| 작품 | 폭싹 속았수다(드라마, 2025). 포스터는 쓰지 않는다 |
| 장소 | 제주목 관아(촬영지·관광지), 롤링브루잉(카페), 제주팔레스호텔(숙소), 서부두수산시장(관광지), 오현단(관광지) |
| 위치 | 제주시 시내의 실제 좌표 5개. 앱은 핀 사이가 68×88px보다 가까우면 하나만 보여 주므로 그만큼 떨어진 곳만 골랐다 |
| 코스 | 폭싹 속았수다 따라 제주 이틀. 지어낸 일정이다. 1일차 3곳, 2일차 2곳. 날짜 2027.04.10 ~ 2027.04.11 |
| 회원 | 닉네임 `여행자A`, 프로필 사진 없음 |
| 사진 | 한국관광공사 사진 5장(공공누리 1유형). 워터마크를 지우지 않는다 |

## 목업

| 칸 | 유형 | 넣을 화면 | 도드라지게 할 부분 | 비율 |
|---|---|---|---|---|
| 과제 (영상) | 실물 재질: 접힌 종이 지도, 돌 | `web-1` → `web-2` | 목록 첫 카드, 번호 핀, 상세 패널 | 16:9 |
| 목표와 제약 | 단독 오브제 | `phone-1` | 번호 핀, 펼친 목록 | 1:1 |
| 접근 | 화면 분해 | `web-1` | 목록 카드 5장, 번호 핀, 상세 패널을 층으로 나눔 | 16:9 |
| 선택 1 (영상) | 점토 세트 | `phone-1` → `phone-2` | 누르는 장소 카드, 무장애 정보 칸 | 4:5 |
| 선택 2 | 초근접 | `web-2` | 들르는 곳 카드 3장과 순서 선 | 4:3 |
| 화면 모음 | 나란히 | 5장 모두 | 없음 | 12:5 |
| 결과 | 빛과 그림자: 나뭇잎 | `web-2`, `phone-3` | 경로가 그려진 지도 | 16:9 |
| 다음 프로젝트용 물체 | 단독 오브제 | `web-1` | 없음 | 1:1 |

- **캡션**(화면만 보고 무엇을 하는지 알 수 있게 쓴다)
  - 과제: 지도에서 촬영지를 찾는 화면
  - 접근: 지도 화면을 나눈 모습. 장소 목록, 지도 위 번호, 고른 장소의 정보
  - 선택 1: 장소를 눌러 소개와 이용 정보를 보는 화면
  - 선택 2: 하루에 들를 곳을 순서대로 담은 일정
  - 결과: 같은 일정을 컴퓨터와 휴대폰에서 본 화면
- **과제 영상:** 목록 첫 장소를 누르면 지도 화면이 옆으로 넘어가고 코스 화면의 카드가 솟는다. 화면당 3.6초, 모두 7.2초.
- **선택 1 영상:** 장소 카드를 누르면 상세로 넘어가고 소개와 휠체어 이용 정보가 차례로 솟는다. 화면당 3.2초, 모두 6.4초.
- 유형 7가지를 쓰고, 같은 유형이 이어지지 않으며, 점토 세트는 한 번이다.

## 공통 틀에 바라는 점

없음.

---

### Task 1: 글과 공개 조건 검사

**Files:**
- Create: `src/content/projects/kontrip.yaml`, `tests/unit/project-kontrip.test.ts`

**Interfaces:**
- Consumes: `projectSchema`(`src/lib/project-schema.ts`). 필드 이름은 `ProjectData`를 따른다.
- Produces: 이미지 경로 `/images/portfolio/kontrip/<칸 경로>.<확장자>`. 뒤 작업은 이 이름으로 파일을 만든다.

- [ ] **Step 1: 글의 근거 테스트를 돌린다.** 앱 저장소를 스크래치 폴더에 `git clone`한 뒤 거기서 실행한다.
  `.\gradlew test --tests "*JooqPlaceExploreReaderH2Test" --tests "*PlaceLiveEnrichmentServiceTest" --tests "*TripCourseFlowIntegrationTest" --tests "*GcsObjectStorageAdapterTest"` → 모두 PASS. 실패하면 "확인한 방법"의 해당 문장을 빼고 사용자에게 알린다.
- [ ] **Step 2: 실패하는 테스트를 쓴다.**

```ts
const raw = parse(readFileSync('src/content/projects/kontrip.yaml', 'utf8'));
test('Kontrip은 공개 조건을 모두 채운다', () => {
  const r = projectSchema.safeParse({ ...raw, status: 'published' });
  expect(r.success ? [] : r.error.issues.map((i) => i.path.join('.'))).toEqual([]);
});
test('틀, 대표색, 기간', () => {
  expect(raw).toMatchObject({ kind: 'web', color: '#22A6AA', platform: '웹', order: 1, links: [] });
  expect(raw.endDate ?? null).toBeNull();
});
```

  YAML 읽기는 `project-fixtures.test.ts`와 같은 방법을 쓴다.
- [ ] **Step 3: 실패 확인.** `npx vitest run tests/unit/project-kontrip.test.ts` → 파일이 없어 FAIL
- [ ] **Step 4: YAML을 쓴다.** 위 "기본 정보"와 "구간별 글"을 그대로 옮긴다. 이미지 경로와 대체 글도 모두 넣고 `status: draft`로 둔다. 목업의 대체 글은 "목업" 표의 화면과 상태를 한 문장으로 적는다.
- [ ] **Step 5: 통과 확인.** 같은 명령 → PASS
- [ ] **Step 6: 처음 보는 사람에게 읽힌다.** 이 앱을 모르는 새 서브에이전트에게 페이지에 나올 글과 구조도 속 글자만 준다. 코드와 이 계획은 주지 않는다. 다섯 가지를 자기 말로 답하게 한다: 무슨 서비스인가, 누구의 어떤 불편을 풀었나, 장소 순서는 왜 정했나, 정보가 늦으면 화면은 어떻게 되나, 일정 저장은 무엇이 달라졌나. 이해하지 못한 낱말도 적게 한다. 답이 틀리거나 모르는 낱말이 나온 문장은 고치고 새 서브에이전트로 다시 확인한다.
- [ ] **Step 7: 고친 글을 사용자에게 보여 주고 확인받는다.** 뜻이 바뀐 문장은 근거와 다시 맞춘다.
- [ ] **Step 8: 커밋(사용자 확인 뒤).** `content: Kontrip 포트폴리오 글`

### Task 2: 구조도 3개

**Files:**
- Create: `public/images/portfolio/kontrip/{approach,choice1,choice2}/diagram/image.svg`

- [ ] **Step 1: 코드와 다시 맞춘다.** 앱 저장소의 최신 `PlaceExploreService.explore`가 여전히 `findPage`를 부르고 정렬 기준이 사진 → 종류 점수 → 종류별 순위 → 저장된 값 순서인지 본다. 다르면 그림과 글을 함께 고치고 사용자에게 알린다.
- [ ] **Step 2: "구조도" 표대로 SVG를 그린다.** 글꼴은 `SUIT, sans-serif`로 지정하고, 글꼴이 없어도 글자가 칸을 넘지 않게 좌우 여백을 16px 둔다. 스크립트와 외부 파일은 넣지 않는다.
- [ ] **Step 3: 확인.** `verifier`가 880px와 375px로 캡처해 글자 넘침이 없고, 강조 칸이 하나이며, 375px에서 구조도 상자만 옆으로 밀리는지 본다.
- [ ] **Step 4: 사용자에게 세 그림을 보여 주고 확인받는다.**
- [ ] **Step 5: 커밋(사용자 확인 뒤).** `content: Kontrip 구조도`

### Task 3: 앱 화면 캡처

**Files:**
- Create: `tools/mockup/projects/kontrip/{capture.mjs,fixtures.mjs}`, `tools/mockup/projects/kontrip/photos/*.webp`, `tools/mockup/projects/kontrip/screens/{web-1,web-2,phone-1,phone-2,phone-3}.png`
- Create: `public/images/portfolio/kontrip/screens/{web1,web2,phone1,phone2,phone3}/image.webp`

**Interfaces:**
- Produces: `fixtures.mjs`의 `export function respond(method: string, url: URL): object | null`. `null`이면 준비하지 않은 요청이다.

- [ ] **Step 1: 가짜 응답을 만든다.** 응답 모양은 `kontrip-backend/docs/api/{place,trip,member,review,auth}.md`를 따른다. 필요한 요청은 `/api/v1/members/me`, `/api/places/explore`, `/api/places/<id>`, `/api/v1/places/<id>/reviews`, `/api/v1/trips/<id>`이고, Step 3에서 더 나오면 추가한다.
- [ ] **Step 2: `capture.mjs`를 쓴다.** `context.route('**/api/**')`로 모두 가로챈다. `respond`가 `null`이면 요청을 막고 `준비하지 않은 요청: <method> <path>`를 출력한 뒤 종료 코드 1로 끝낸다. 지도 화면은 번호 핀 5개가 보일 때까지, 나머지는 이미지가 모두 뜰 때까지 기다린다. 시간대 `Asia/Seoul`, 언어 `ko-KR`, 움직임 줄이기를 켠다.
- [ ] **Step 3: 찍는다.** `node tools/mockup/projects/kontrip/capture.mjs` → 5장 저장, 준비하지 않은 요청 0개
- [ ] **Step 4: 확인.** `verifier`가 5장을 보고 "캡처" 표의 상태와 같은지, 빈 이미지·오류 문구·로딩 표시가 없는지, 글과 이름이 모두 "가짜 데이터" 표의 것인지 확인한다.
- [ ] **Step 5: 페이지용 WebP로 줄인다.** 공통 README의 방법을 쓴다. 한 장 250KB 이하.
- [ ] **Step 6: 커밋(사용자 확인 뒤).** `content: Kontrip 화면 캡처`

### Task 4: 목업 이미지와 영상

**Files:**
- Create: `tools/mockup/projects/kontrip/project.json`
- Create: `public/images/portfolio/kontrip/{problem,goals,approach,choice1,choice2,gallery,result}/media/image.webp`, `{problem,choice1}/media/video.mp4`, `objectImage.webp`

**Interfaces:**
- Consumes: 공통 도구의 `project.json` 규격, `node cli.mjs still|video <slug> [칸…] [--draft]`, Task 3의 `screens/`

- [ ] **Step 1: `project.json`을 쓴다.** `kind: "web"`, `color: "#22A6AA"`, `play: { "problem": ["web-1","web-2"], "choice1": ["phone-1","phone-2"] }`. `shots`는 "목업" 표를 따른다. `lifts` 좌표는 캡처에서 재고, 누르는 카드 하나에만 `tap`을 준다.
- [ ] **Step 2: 설정 검사.** `npx vitest run tests/unit/mockup-config.test.ts` → PASS
- [ ] **Step 3: 낮은 품질로 먼저 만든다.** `tools/mockup`에서 `node cli.mjs still kontrip --draft`. 사용자에게 한 화면에 모아 보여 주고 확인받는다.
- [ ] **Step 4: 완성본을 만든다.** `node cli.mjs still kontrip`
- [ ] **Step 5: 확인.** `verifier`가 비율과 용량을 확인한다. 화면 글자가 읽히고 소품이 화면을 가리지 않는지도 본다.
- [ ] **Step 6: 커밋(사용자 확인 뒤).** `content: Kontrip 목업`

### Task 5: 합쳐서 확인하고 공개

**Files:**
- Modify: `tests/unit/project-kontrip.test.ts`, `src/content/projects/kontrip.yaml`

- [ ] **Step 1: 파일 검사를 더한다.** 테스트 `YAML의 모든 이미지가 있다`: YAML에서 `/images/portfolio/kontrip/`로 시작하는 값을 모두 모아 `public` 아래에 없는 것의 목록이 `[]`이고, 모은 값이 16개 이상이다. `npx vitest run tests/unit/project-kontrip.test.ts` → PASS
- [ ] **Step 2: 초안으로 화면을 본다.** 빈 포트에서 dev 서버를 띄우고 `verifier`가 `portfolio/kontrip/`을 1280·768·375px로 찍는다. 가로 넘침과 빈칸을 확인하고 내가 띄운 서버만 끈다.
- [ ] **Step 3: 용량 확인.** `public/images/portfolio/kontrip` 합계가 3MB 안팎인지 본다. 크게 넘으면 큰 이미지부터 줄인다.
- [ ] **Step 4: 사용자에게 글과 화면을 보여 주고 공개해도 되는지 묻는다.**
- [ ] **Step 5: 승인되면 `status: published`로 바꾸고 전체 검사를 한다.** `npm test`, `npm run build`, `E2E_PORT=4400 npm run test:e2e` → 모두 PASS. 타입 검사는 공통 틀 계획의 명령을 쓴다.
- [ ] **Step 6: 커밋, `main` 병합, push를 각각 확인받는다.** push하면 바로 배포된다. 커밋 문구는 `content: Kontrip 포트폴리오 공개`.

## 나중에 할 일: 목업 영상

- 2026.12.23에 영상은 나중 작업으로 미뤘다. 지금은 정지 이미지만으로 페이지를 완성한다.
- 대상은 과제 영상과 선택 1 영상이다. 구성은 "목업" 절의 설명을 따른다.
- `project.json`의 `play`에는 과제만 남겨 둔다. 정지 이미지도 `play`의 첫 화면을 쓰므로, 선택 1은 장소 상세(`phone-2`)로 찍으려고 뺐다.
- 선택 1 영상을 만들 때 `play`에 `"choice1": ["phone-1", "phone-2"]`를 다시 넣는다.
- 시작할 때 할 일
  - `ffmpeg` 설치를 사용자에게 확인받는다.
  - `node cli.mjs video kontrip problem choice1`로 만든다.
  - `kontrip.yaml`의 `problem`, `choice1`에 `video` 줄을 다시 넣는다.
  - 길이(7.2초, 6.4초), 소리 없음, 멈춤 단추, 움직임 줄이기의 정지 화면을 확인한다.
