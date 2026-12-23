# 포트폴리오 목업 도구

앱 화면 캡처를 3D 장면에 놓고 사진처럼 찍는다. 블로그 빌드와는 무관하다.

- 어떤 칸에 어떤 유형을 쓰는지와 색은 [포트폴리오 계획](../../docs/superpowers/plans/2026-12-23-portfolio-base.md)의 "스타일 기준"을 따른다.
- 결과를 사용자에게 보여 주고 승인받은 뒤에 최종본을 찍는다.

## 준비

- 저장소 맨 위에서 `npm ci`, 이 폴더에서 `npm ci`를 한 번씩 한다. `playwright`와 `sharp`는 블로그 것을 쓴다.
- 그래픽 카드가 있는 컴퓨터에서 쓴다. **한 번에 하나만 돌린다.** 작업 폴더가 다른 앱 세션과도 겹치면 안 된다. 다른 곳에서 찍고 있으면 도구가 알리고 멈춘다. 끝난 뒤에 다시 실행한다.
- 중간 파일은 `.work/`에 생긴다(git에 올라가지 않는다). 지워도 된다.

## 칸과 규격

`shots`, `play`, 명령에 쓰는 칸 이름이다. 적은 순서대로 페이지에 놓인다.

| 칸 이름 | 뜻 | 웹앱형 `web` | 모바일앱형 `mobile` |
|---|---|---|---|
| `problem` | 과제 | 1920×1080 | 1280×1600 |
| `goals` | 목표와 제약 | 1280×1280 | 1920×1080 |
| `approach` | 접근 | 1920×1080 | 1280×1600 |
| `choice1` | 선택 1 | 1280×1600 | 1280×960 |
| `choice2` | 선택 2 | 1280×960 | 1920×1080 |
| `gallery` | 화면 모음 | 1920×800 | 없음 |
| `result` | 결과 | 1920×1080 | 1920×1080 |
| `objectImage` | 다음 프로젝트 | 1280×1280 | 1280×1280 |

- **영상:** 앱마다 두 개. 웹앱형은 `problem`(1280×720)과 `choice1`(720×900), 모바일앱형은 `goals`(1280×720)와 `approach`(720×900)다. 6~10.2초, 30fps, 소리 없음.
- **용량:** 이미지는 한 장 250KB, 영상은 하나 1.1MB 이하를 목표로 한다. 품질 89는 낮추지 않는다. 담요나 나무처럼 재질이 복잡한 컷은 450KB까지 괜찮다.
- **섞는 규칙:** 한 앱에 다섯 가지 이상의 유형을 쓴다. 목업이 다섯 장보다 적으면 장마다 유형이 달라야 한다(네 장이면 네 가지). 적은 칸끼리 순서대로 볼 때 같은 유형을 이어 놓지 않는다. 점토 세트는 한 번만 쓴다. `objectImage`는 세지 않는다. `check`가 확인한다.

## 순서

1. `projects/<slug>/screens/`에 캡처를 넣는다.
2. `projects/<slug>/project.json`을 쓴다. `projects/sample-web`, `projects/sample-mobile`을 복사해서 고치면 쉽다.
3. `node cli.mjs check <slug>`로 잘못을 찾는다.
4. `node cli.mjs still <slug> --draft`로 구도를 본다. 결과는 `.work/draft/<slug>/`에 생긴다.
5. 승인받으면 `still`과 `video`로 최종본을 찍는다.

## 명령

```
node cli.mjs check <slug>
node cli.mjs still <slug> [칸…] [--draft]
node cli.mjs video <slug> [칸…]
```

- 칸을 적지 않으면 모두 찍는다. `video`는 `play`에 적은 칸만 찍는다.
- 최종본은 `public/images/portfolio/<slug>/<칸>/media/image.webp`, `video.mp4`, `objectImage.webp`로 저장된다. 편집기가 쓰는 경로와 같다.
- `sample-`로 시작하는 이름은 `public/`이 아니라 `.work/out/`에 저장된다.
- 영상 칸의 `still` 결과가 정지 화면(포스터)이다. 둘 다 찍는다.
- 영상은 끊겨도 같은 명령을 다시 실행하면 이어서 찍는다. `MAX`에 초를 주면 그 시간에 멈춘다.
  - Bash: `MAX=500 node cli.mjs video <slug>`
  - PowerShell: `$env:MAX=500; node cli.mjs video <slug>` (끝나면 `Remove-Item Env:MAX`)
- 장면, 캡처, 재질 사진을 바꾸면 영상을 처음부터 다시 찍는다.
- 화면이 소품에 가려지거나 소품을 놓을 자리가 없으면 "확인:"으로 알려 준다.
- 영상을 다 찍으면 네 귀퉁이 바탕의 밝기를 프레임마다 재서, 0.5(0~255 기준) 넘게 튄 프레임 번호를 "확인:"으로 알려 준다. 마지막에서 처음으로 돌아가는 곳도 본다. 그림자가 지나가며 천천히 변한 것과 기기 화면이 걸친 귀퉁이는 빼고 센다.

## 캡처

| 화면 | 파일 | 크기 |
|---|---|---|
| 웹 | `web-1.png`, `web-2.png`, … | 1440×900 화면을 2배 이상(2880×1800) |
| 휴대폰 | `phone-1.png`, `phone-2.png`, … | 390×844 화면을 2배 이상(3배면 1170×2532) |

- **웹 화면은 창 안쪽만 넣는다.** 페이지에 바로 싣는 "단색 배경 + 둥근 창 + 커서" 이미지를 그대로 쓰지 않는다. 바깥 배경과 창 테두리를 뺀 안쪽을 1440×900으로 채운 파일을 목업용으로 따로 만든다. 커서는 있어도 된다.
- 장수 제한은 없다. 비율이 다르거나 2배보다 작으면 `check`가 알려 준다.
- 휴대폰 그림에는 상태 표시줄(40px), 카메라 구멍, 제스처 막대(24px)가 이미 들어 있어야 한다. 3D 휴대폰은 금속 테두리와 베젤만 그린다.
- 실제 고객 정보와 전화번호가 보이면 안 된다.

### 휴대폰 화면 만들기

앱 화면만 390×780으로 찍고(3배, 1170×2340) 위아래를 붙인다.

```
node phone-screen.mjs 앱.png projects/<slug>/screens/phone-1.png --bar '#ffffff' --nav '#ffffff'
```

- `--bar`는 상태 표시줄, `--nav`는 제스처 막대의 바탕색이다. 앱 맨 위, 맨 아래 색과 맞춘다.
- `--time 9:41`로 시각을 바꾼다.
- **브라우저로 여는 앱**은 `--address 'app.example.com'`을 준다. 주소창(52px)이 들어가는 만큼 앱 화면이 낮아지므로 390×728(3배, 1170×2184)로 찍는다. 주소창은 특정 브라우저를 흉내 내지 않은 단순한 모양이다.

### 평면 이미지

휴대폰 1~3대를 색 면 위에 나란히 놓은 1920×1200 이미지다.

```
node phone-row.mjs 출력.png '#3182F6' 화면1.png 화면2.png 화면3.png
```

### WebP로 줄이기

구간에 바로 넣을 캡처와 카드 이미지는 이 폴더에서 이렇게 줄인다(웹 폭 1600, 휴대폰 폭 780).

```
node -e "import('./lib/deps.mjs').then(({sharp})=>sharp('입력.png').resize(1600).webp({quality:90,smartSubsample:true}).toFile('출력.webp'))"
```

## project.json

```json
{
  "kind": "web",
  "color": "#22a6aa",
  "lifts": {
    "web-1": [
      { "kind": "box", "x": 268, "y": 136, "w": 356, "h": 270, "r": 12, "z": 22, "tap": true },
      { "kind": "dome", "x": 384, "y": 194, "w": 124, "h": 124, "z": 46, "on": 0 }
    ]
  },
  "play": { "problem": ["web-1", "web-2"], "choice1": ["phone-1", { "screen": "phone-2", "seconds": 3 }] },
  "shots": {
    "problem": { "type": "material", "surface": "stone", "props": ["map", "pebbles"] },
    "approach": { "type": "shadow", "shadow": "bars", "screens": ["web-1", "phone-1"] }
  }
}
```

- `kind`: `web`(웹앱형) 또는 `mobile`(모바일앱형). 칸과 비율이 달라진다.
- `color`: 대표색. 바닥, 소품, 벽의 색을 여기서 만든다.
- `shots`: 목업을 넣을 칸만 적는다. 하나 이상이면 되고 `objectImage`(다음 프로젝트용)도 선택이다.
- `play`: 영상을 넣을 칸만 적는다. 그 칸은 `shots`에도 있어야 한다.

### 도드라지는 조각(lifts)

캡처에서 솟아오를 카드와 단추의 자리다. 좌표는 캡처 배율과 상관없이 1440×900 / 390×844 기준이다.

| 항목 | 뜻 |
|---|---|
| `kind` | `box`(카드, 단추) 또는 `dome`(볼록한 원) |
| `x` `y` `w` `h` | 왼쪽 위 좌표와 크기 |
| `r` | 모서리 반지름. 앱의 실제 값과 같게 |
| `z` | 솟는 높이. 단추 10~20, 카드 20~35, 원 45~55 |
| `on` | 밑에 깔린 조각의 번호(0부터). 그 조각 위에 얹힌다 |
| `tap` | 영상에서 눌리는 조각. 한 화면에 하나 |
| `sample` | `dome`의 색을 뽑을 좌표 `[x, y]`. 없으면 가운데 |
| `bar` | 막대그래프처럼 아래에서 위로 자란다 |

- 좌표 재기: 캡처할 때 브라우저에서 `document.querySelector('…').getBoundingClientRect()`를 쓰는 것이 가장 정확하다. 휴대폰은 `y`에 40(주소창이 있으면 92)을 더한다.
- 3~10개면 충분하다. 글줄처럼 얇은 것은 띄우지 않는다.

### 유형

| `type` | 고를 수 있는 것 |
|---|---|
| `clay` 점토 세트 | |
| `material` 실물 재질 | `surface`, `props`, `screens` 여러 장 |
| `shadow` 빛과 그림자 | `shadow`, `screens` 여러 장 |
| `macro` 초근접 | `focus: [x, y]` 초점을 맞출 화면 좌표. 없으면 `tap` 조각 |
| `exploded` 화면 분해 | 첫 화면 한 장. 조각의 `on`이 층이 된다. `pieces`로 띄울 조각을 고른다 |
| `reflection` 반사면 | `screens` 여러 장 |
| `lineup` 나란히 | `arrange`, `screens` 여러 장 |
| `object` 단독 오브제 | 첫 화면 한 장 |

`screens`를 적지 않으면 웹앱형은 `web-1`(세로 칸은 `phone-1`), 모바일앱형은 `phone-1`, `lineup`은 다섯 장(모바일은 세 장)을 쓴다. 영상 칸은 `play`의 화면이 첫 기기에 나오고, `screens`의 나머지는 옆 기기에 놓인다. 정지 이미지도 `play`에 적은 첫 화면이 `screens`보다 앞선다.

**화면 분해 요령:** 큰 카드 2~4개와 그 위의 것만 띄운다. 작은 아이콘과 단추를 다 띄우면 겹쳐 보인다. 떠오른 조각은 사진에서 위쪽(뒤)을 가리므로, 제목 바로 아래의 카드는 띄우지 않는다. 같은 화면을 다른 칸에서도 쓰면 `lifts`는 그대로 두고 그 칸에만 조각 번호를 적는다: `"pieces": { "web-1": [1, 2, 4] }`. `on`이 있는 조각은 받침도 함께 적는다. 그 칸에 나오는 화면만 적을 수 있다. 다른 유형에서도 쓸 수 있고, 화면마다 `[]`를 적으면 아무 조각도 띄우지 않은 평평한 화면이 된다.

- 큰 흰 창을 다른 판 위(`on`)로 띄우면 떠난 자리가 빈 회색 칸으로 보인다. 그 창은 `pieces`에서 뺀다.

**점토 세트 요령**

- 노트북 화면의 흰 칸을 `lifts`로 띄우면 빛이 번져 글자가 안 읽힌다. 흰 칸은 띄우지 않는다.
- 웹앱형 세로 칸(`choice1`)의 휴대폰은 구도가 고정돼 있어 아래쪽이 사진 밖으로 나간다. 중요한 내용은 화면 위쪽에 둔다.

**재질 `surface`:** `oak` 나무 책상 · `workbench` 짙은 나무 작업대 · `stone` 돌바닥 · `linen` 구김 있는 면 천 · `teddy` 포근한 담요 · `hanji` 나무 위에 겹친 한지

**소품 `props`** (1~4개, 글자와 상표 없음)

| 이름 | 모습 | 이름 | 모습 |
|---|---|---|---|
| `map` | 접었다 편 종이 지도(기기 밑) | `steamer` | 뚜껑을 연 나무 찜기 |
| `pebbles` | 조약돌 셋 | `bojagi` | 접은 보자기 두 장(대표색) |
| `notebook` | 덮은 공책(대표색) | `paperbox` | 빈 종이 상자 |
| `notepad` | 펼친 줄 공책 | `book` | 책 두 권(대표색) |
| `pencil` | 연필(대표색) | `mug` | 머그컵 |
| `cotton` | 깔아 둔 면포(기기 밑) | | |

**그림자 `shadow`:** `window` 격자 창 · `bars` 세로 창살 · `lattice` 창호 띠살 · `leaves` 나뭇잎

**배열 `arrange`:** `row` 한 줄 · `steps` 높이가 다른 받침 · `lean` 서로 기댄 휴대폰 · `table` 접는 컴퓨터 사이에 휴대폰

- `row`는 `screens`를 적지 않으면 양 끝의 넓은 화면을 조금 잘라 크게 보여 준다. 적으면 적은 순서대로 모두 넣는 대신 작아진다.

### 앱별로 쓰는 이름

| 앱 | 이름 |
|---|---|
| Kontrip | `stone` + `map`, `pebbles` / `leaves` |
| Currculator | `oak` + `notebook` 또는 `notepad`, `pencil` / `bars` / `reflection` |
| 떡집 대목 장부 | `workbench` + `cotton`, `steamer`, `bojagi`, `paperbox` / `lattice` / `hanji` |
| 부팅 | `teddy` + `book`, `mug` / `window` / `lean` / `reflection` |

### 영상(play)

- 화면 두 장 이상을 차례로 잇는다. 화면 분해는 한 장으로도 된다(층이 모였다가 다시 벌어진다).
- 이름만 쓰면 기본 시간이다: 가로 3.6초, 세로 3.2초, 세 장 이상 3.2초, 화면 분해 한 장 6.4초.
- 모두 더해 6~10.2초여야 한다. 한 영상에는 같은 종류(웹끼리, 휴대폰끼리)만 잇는다.

## 걸리는 시간

RTX 4070 노트북에서 잰 값이다. 처음 실행할 때는 준비에 1분쯤 더 걸린다.

| 일 | 시간 |
|---|---|
| 초안(`--draft`) 한 장 | 2~20초 |
| 정지 이미지, 전체 폭 1920 | 27~89초 |
| 정지 이미지, 1280 | 20~71초 |
| 영상 하나 | 4~15분(화면 분해 6.4초 4분, 그림자 6.4초 7분, 점토 가로 9.6초 15분) |
| 앱 하나(이미지 7~8장, 영상 2개) | 20~35분 |

- 찍는 동안 그래픽 카드를 거의 다 쓴다. 다른 무거운 일과 함께 돌리지 않는다.

## 바닥색 맞추기

점토 바닥은 빛을 받아 코드와 다르게 찍힌다. 그래서 찍힌 바닥이 대표색이 되는 재질 색을 재어 `stage/worlds.js`의 `FLOOR`에 적어 두었다. 네 구도에서 CIEDE2000 차이가 모두 3 이내다(한도 5). `#1d1d1f`처럼 거의 검은 색은 기기와 소품이 묻히지 않게 자판과 테두리를 밝히고 뒤쪽 빛을 세게 준다(`worlds.js`의 `dark`). 새 색을 쓰거나 점토 세트의 빛을 바꾸면 다시 잰다.

```
node lib/floor.mjs '#22a6aa'
```

## 재질 사진

모두 Poly Haven의 CC0(출처 표시 없이 쓸 수 있는 조건)다. 2026.12.23에 각 페이지에서 확인했다. 크기를 줄여 `assets/`에 WebP로 두었다(모두 2MB 안팎).

| 이름 | 주소 | 쓰는 곳 |
|---|---|---|
| Oak Veneer 01 | https://polyhaven.com/a/oak_veneer_01 | `oak`, `hanji` 밑의 나무 |
| Wood Table Worn | https://polyhaven.com/a/wood_table_worn | `workbench` |
| Rough Linen | https://polyhaven.com/a/rough_linen | `linen`, `cotton`, `bojagi`, 공책과 책 표지 |
| Curly Teddy Natural | https://polyhaven.com/a/curly_teddy_natural | `teddy` |
| Beige Wall 001 | https://polyhaven.com/a/beige_wall_001 | 빛과 그림자의 벽(요철만) |
| Bamboo Veneer | https://polyhaven.com/a/bamboo_veneer | `steamer` |

돌바닥, 한지, 지도, 조약돌, 종이 상자의 무늬는 사진 없이 코드로 그린다(`stage/props.js`).

## 파일

| 파일 | 하는 일 |
|---|---|
| `stage/scenes.js` | 유형별 기기, 소품, 빛, 카메라 배치 |
| `stage/worlds.js` | 대표색 → 장면의 색 |
| `stage/props.js`, `stage/kit.js` | 소품, 재질, 그림자 틀 |
| `stage/mock.js` | 기기와 화면을 그리고 찍는다 |
| `lib/project.mjs` | 설정 검사와 출력 경로 |
| `lib/render.mjs`, `clean.mjs`, `encode.mjs`, `finish.mjs` | 찍기 → 다듬기 → mp4, WebP |

테스트: `npx vitest run tests/unit/mockup` (저장소 맨 위에서). `mockup-config.test.ts`(설정과 배치), `mockup-phone.test.ts`(휴대폰 화면), `mockup-clean.test.ts`(영상 다듬기), `mockup-flicker.test.ts`(바탕 깜빡임), `mockup-encode.test.ts`(영상 색), `mockup-stage.test.ts`(서버와 잠금)가 있다. `projects/`에 있는 모든 설정도 함께 검사한다.
