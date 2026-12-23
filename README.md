# soggiebun 블로그

Astro로 만든 개발 블로그예요. 글은 MDX 파일 하나가 글 하나이고, 웹 편집기(Keystatic)로 쓰거나 파일을 직접 고칠 수 있어요. 글 페이지·목록·피드·OG 이미지는 빌드 때 정적 파일로 만들어지고, 서버로 도는 곳은 편집기(`/keystatic`, `/api/keystatic`)뿐이에요.

## 이 사이트를 만든 방법

개발 블로그에 소개와 포트폴리오를 더해, "나는 어떤 개발자인가"를 보여 주는 사이트예요.

- 사이트: https://blog.soggiebun.com (소개: [`/about/`](https://blog.soggiebun.com/about/))
- 만든 도구: Astro(글과 화면을 웹 페이지 파일로 미리 만들어 두는 도구), Cloudflare Workers(인터넷 주소로 누구나 열 수 있게 올려 주는 곳), Claude Code
- 순서: 레퍼런스 조사 → 시안 비교 → 선택 → 설계 문서 → 구현 → 테스트와 화면 확인 → 배포
- 문구 기준은 [`brand.md`](brand.md), 디자인 기준은 [`DESIGN.md`](DESIGN.md)

### AI 사용 지도

| 부분 | 만든 도구 | 쓴 프롬프트·스킬 | 사람이 결정한 것 |
| --- | --- | --- | --- |
| 블로그 디자인 | Claude Code | `superpowers:brainstorming`, [설계 문서](docs/superpowers/specs/2026-12-07-soggiebun-blog-design.md) | 미색 배경과 세리프 분위기, 메뉴 구성, 글 주제 4가지 |
| 글쓰기 편집기 | Claude Code + Keystatic | `superpowers:brainstorming`, [설계 문서](docs/superpowers/specs/2026-12-08-keystatic-admin-design.md) | 웹에서 글을 쓰는 방식, 편집기 종류 |
| 소개 페이지 | Claude Code | [위임 로그 1](docs/위임로그/이하정.md), [설계 문서](docs/superpowers/specs/2026-12-23-about-page-design.md) | 한 줄 소개와 강점의 방향, 시안(C안), 경력 구조 |
| 포트폴리오 (만드는 중) | Claude Code | [위임 로그 2](docs/위임로그/이하정.md) | 실을 앱 4개, 목록과 상세의 방향, 브랜드 색을 쓰는 원칙 |
| 휴대폰 화면 점검 | Claude Code + Playwright(브라우저를 자동으로 움직여 확인하는 도구) | [`verifier`](.claude/agents/verifier.md), [`/check`](.claude/skills/check/SKILL.md) | 확인 결과를 보고 고칠지 말지 |
| AI 작업 규칙 | Claude Code | [`CLAUDE.md`](CLAUDE.md), [설계 문서](docs/superpowers/specs/2026-12-10-harness-design.md) | 커밋과 배포는 사람이 확인한 뒤에만, 세션 운영 방식 |

## 목차

1. [시작하기](#시작하기)
2. [글 쓰는 법](#글-쓰는-법)
3. [시리즈 추가하기](#시리즈-추가하기)
4. [설정 값 채우기](#설정-값-채우기)
5. [배포 (Cloudflare Workers)](#배포-cloudflare-workers)
6. [서브도메인 연결](#서브도메인-연결)
7. [편집기 로그인 설정](#편집기-로그인-설정)
8. [댓글 (giscus)](#댓글-giscus)
9. [검색 노출](#검색-노출)

## 시작하기

```sh
npm install
npm run dev        # 개발 서버 (http://127.0.0.1:4321, draft 글도 보임, 편집기는 /keystatic)
npm run build      # dist/client(정적 파일) + dist/server(Worker) 생성, 검색 색인(Pagefind)
npm run preview    # 빌드 결과를 Workers 런타임(workerd)으로 띄워 보기
npm test           # 단위 테스트 (vitest)
npm run test:e2e   # 브라우저 테스트 (Playwright, 빌드 후 preview 서버를 직접 띄움)
```

- 개발 서버는 Keystatic 설정 때문에 `127.0.0.1`에서만 열려요. `localhost` 대신 `http://127.0.0.1:4321`로 들어가세요.
- 4321 포트를 다른 프로세스가 쓰고 있으면 포트만 바꿔서 실행하세요: `E2E_PORT=4400 npm run test:e2e` (PowerShell: `$env:E2E_PORT=4400; npm run test:e2e`).
- Cloudflare 어댑터는 `build`·`preview`에서만 켜져요. 개발 서버는 어댑터 없이 Node로 돌아서 편집기가 파일에 바로 저장할 수 있어요(`astro.config.mjs` 주석 참고).
- `public/_headers`는 Cloudflare 정적 파일 응답 헤더 설정이에요. giscus가 `/giscus-theme.css`를 가져갈 수 있게 CORS를 허용하고, `*.workers.dev` 주소에는 `noindex`를 붙입니다.
- 비밀값은 `.dev.vars`/`.env`에 두고 커밋하지 마세요(`.gitignore`에 들어 있어요).

## 글 쓰는 법

### 편집기로 쓰기 (권장)

- 어디서나: `https://blog.soggiebun.com/keystatic`에 들어가 GitHub로 로그인해요. 저장하면 저장소 `main`에 커밋되고, 자동으로 다시 배포돼요(몇 분 걸려요). 처음 한 번은 [편집기 로그인 설정](#편집기-로그인-설정)이 필요해요.
- 이 컴퓨터에서: `npm run dev` 후 `http://127.0.0.1:4321/keystatic`. 저장하면 `src/content/posts/`의 파일이 바로 바뀌어요(커밋은 직접).

글 목록에서 **Create**를 눌러 새 글을 만들어요.

- **제목**을 쓰고, **파일 이름(주소)** 은 영어 소문자·숫자·하이픈으로 직접 입력하세요(한국어 제목에서 자동으로 만든 값은 쓰지 마세요). 예: `my-first-post` → `/posts/my-first-post/`.
- **요약**은 160자 이하(80자 안팎 권장), **주제**·**날짜**는 꼭 채워요. **표지 문구**의 줄바꿈은 표지 이미지 줄바꿈이 돼요.
- 번역 글이면 **원문 정보**를 네 칸 모두 채워요(원문 URL은 `https://`로 시작하는 전체 주소). 초안일 때는 비워 둬도 되지만, 발행할 때 비어 있거나 일부만 채워져 있으면 빌드가 실패해요. 번역이 아니면 비워 두세요.
- 새 글은 **초안**이 체크된 채로 시작해서 저장해도 사이트에 나오지 않아요. 발행하려면 **초안** 체크를 풀고 저장하세요.
- 단, 초안 글의 이미지도 `public/images/posts/`에 들어가 배포되므로 주소를 알면 볼 수 있어요.
- 본문은 `##`(h2)부터 써요. 제목이 이미 h1이에요.

본문 블록은 툴바 오른쪽 **+** 버튼에서 넣어요.

- **이미지 (크기·위치)**: 이미지 파일, **대체 텍스트(alt, 필수)**, **폭**(본문 폭 / 75% / 50%), **정렬**(가운데 / 왼쪽 / 오른쪽), **캡션**(선택)을 골라요. 좁은 화면에서는 75%·50% 이미지도 본문 폭으로 펼쳐져요. 파일은 `public/images/posts/<파일 이름>/`에 저장돼요.
- **역자 주**: 블록 안에 역자 주 문장을 써요.
- 툴바의 기본 이미지 버튼도 쓸 수 있지만 폭·정렬을 고를 수 없어요.

편집기 화면(버튼·안내)은 영어예요. 저장 버튼은 **Save**, 저장하지 않은 변경이 있으면 위에 **Unsaved**가 보여요.

### 직접 파일로 쓰기

`src/content/posts/`에 `.mdx` 파일을 하나 만들면 글이 됩니다.

- 파일 이름은 영어 소문자·숫자·하이픈만 써요. 파일 이름이 그대로 주소가 됩니다. 예: `my-first-post.mdx` → `/posts/my-first-post/`. 날짜는 주소에 들어가지 않아요.
- 맨 위에 frontmatter를 씁니다. 아래는 편집기가 저장하는 모양이에요(키 순서·따옴표가 이렇게 바뀌어도 값은 같아요).

```yaml
---
title: 'React 공식 문서: You Might Not Need an Effect'
description: Effect 없이 해결할 수 있는 흔한 경우들과 그 대안.
topic: translation
date: 2026-12-05
cover: |-
  Effect
  없이.
series: react-docs
seriesOrder: 3
featured: true
draft: false
source:
  title: You Might Not Need an Effect
  url: https://react.dev/learn/you-might-not-need-an-effect
  site: react.dev
  translatedAt: 2026-11
---
```

| 키 | 설명 |
| --- | --- |
| `topic` | `study` \| `devlog` \| `translation` \| `essay` |
| `cover` | 선택. 표지에 크게 들어갈 문구(없으면 제목 앞부분). 줄마다 표지 한 줄 |
| `series`, `seriesOrder` | 선택. `src/content/series.yaml`의 id와 시리즈 안 순서. 시리즈가 없으면 빼거나 `''` |
| `featured` | 선택. 첫 화면 대표 글(여러 편이면 가장 최신 글) |
| `draft` | `true`면 개발 서버에서만 보이고 빌드에서는 빠짐 |
| `source` | 번역 글(`topic: translation`)만, 필수. 번역이 아니면 빼거나 `{}` |

글 규칙:

- `description`은 160자 이하(검색 결과에 보이는 문장이라 80자 안팎을 권장해요). 넘으면 빌드가 실패합니다.
- 본문에 `#`(h1)을 쓰지 마세요. 제목이 이미 h1이라 본문은 `##`(h2)부터 시작합니다.
- 번역 글은 `source`가 꼭 있어야 해요.
- 읽는 시간은 본문 글자 수로 자동 계산됩니다.
- 역자 주는 `<TranslatorNote>`로 씁니다. import 없이 바로 쓸 수 있어요. 편집기에서 열리려면 여는 태그, 내용, 닫는 태그를 각각 다른 줄에 쓰세요(한 줄로 쓰면 편집기가 그 글을 열지 못하고, 테스트도 실패합니다).

```mdx
<TranslatorNote>
  원문의 “escape hatch”는 ‘탈출구’로 옮겼다.
</TranslatorNote>
```

- 폭·정렬을 고른 이미지는 `<Figure>`로 씁니다(`width`: `full` | `75` | `50`, `align`: `center` | `left` | `right`, `caption`은 선택).

```mdx
<Figure src="/images/posts/my-first-post/diagram.png" alt="리베이스 전후 그림" width="75" align="center" caption="리베이스 전후" />
```

- 코드 블록 오른쪽 위에 파일 이름을 보이려면 여는 줄에 `title="파일이름"`을 붙여요.

````mdx
```jsx title="Form.jsx"
export default function Form() {}
```
````

## 시리즈 추가하기

시리즈는 편집기에서 만들 수 없어요. 파일을 직접 고칩니다.

1. `src/content/series.yaml`에 항목을 추가합니다.

```yaml
- id: my-series
  title: "시리즈 제목"
  description: "한두 문장 소개."
  status: ongoing        # ongoing | complete
```

2. 이 시리즈에 넣을 글에서 **시리즈**와 **시리즈 순서**를 고릅니다(파일로 쓸 때는 `series: my-series`, `seriesOrder: 1`). 편집기의 시리즈 목록은 `series.yaml`을 읽어 만들어서, 새 시리즈는 다시 배포된 뒤 편집기에 보여요.

시리즈 페이지는 `/series/my-series/`로 자동 생성돼요.

## 설정 값 채우기

사이트 설정은 `src/site.config.ts` 한 곳에서 바꿉니다.

| 값 | 설명 |
| --- | --- |
| `url` | 배포 도메인 `https://blog.soggiebun.com`. 바꾸면 편집기 GitHub App의 callback URL도 바꿔야 해요([편집기 로그인 설정](#편집기-로그인-설정)). |
| `github` | 푸터의 GitHub 링크. 블로그 저장소가 비공개라 `null`로 둬요. |
| `giscus` | `repo`, `repoId`, `category`, `categoryId`. 비어 있으면 댓글 영역이 나오지 않아요([댓글](#댓글-giscus)). |

편집기 저장 위치(저장소 `soggiebun/soggiebun-blog`)는 `keystatic.config.tsx`의 `storage`에 있어요.

## 배포 (Cloudflare Workers)

GitHub 저장소를 Cloudflare Workers에 연결(Workers Builds)하면 `main`에 푸시할 때마다(편집기 저장 포함) 자동으로 빌드·배포돼요. 저장소가 비공개여도 됩니다.

1. Cloudflare 대시보드 → **Workers & Pages** → **Create** → **Import a repository**에서 `soggiebun/soggiebun-blog`를 고릅니다.
2. 설정:
   - 프로젝트(Worker) 이름: `soggiebun-blog` (빌드가 만드는 설정의 `name`이 `package.json`의 `name`이라 같아야 해요)
   - 빌드 명령: `npm run build`
   - 배포 명령: `npx wrangler deploy`
   - 빌드 변수는 따로 넣지 않아도 돼요. Node 버전은 저장소의 `.node-version`(24)을 따르고, 편집기 GitHub App 이름은 `astro.config.mjs`에 들어 있어요.
3. 저장하고 첫 배포를 기다려요. `https://soggiebun-blog.<계정>.workers.dev`에서 사이트가 보이면 됩니다.

알아 둘 것:

- 루트에 `wrangler.jsonc`가 없어요. `npm run build`가 `dist/server/wrangler.json`을 만들고 `npx wrangler deploy`가 그걸 씁니다. 정적 파일은 `dist/client`에서 올라가요.
- KV·Images 바인딩은 필요 없어요(`astro.config.mjs`에서 Astro 세션을 끄고 이미지 변환을 쓰지 않음). 필요한 바인딩은 정적 파일(`ASSETS`)뿐이에요.
- 로컬에서 배포 결과를 확인하려면 `npm run build && npm run preview`.

## 서브도메인 연결

`soggiebun.com`은 Cloudflare에 있으니 DNS를 따로 고칠 필요가 없어요.

1. Workers 프로젝트 → **Settings** → **Domains & Routes** → **Add** → **Custom domain**에 `blog.soggiebun.com`을 넣어요. DNS 레코드와 인증서는 자동으로 만들어져요.
2. `https://blog.soggiebun.com`이 열리는지 확인해요. `src/site.config.ts`의 `url`은 이미 이 주소예요.
3. `curl -I https://soggiebun-blog.<계정>.workers.dev/` 응답에 `X-Robots-Tag: noindex`가 있는지 확인해요. 없으면 같은 **Domains & Routes**에서 `workers.dev` 주소를 꺼서(Disable) 검색에 중복으로 잡히지 않게 하세요.

## 편집기 로그인 설정

배포된 `https://blog.soggiebun.com/keystatic`에서 GitHub로 로그인하려면 GitHub App이 필요해요. **도메인 연결을 먼저 마친 뒤** 합니다(App에 넣는 주소가 실제 도메인이어야 해요).

Keystatic의 "Create GitHub App" 자동 흐름은 개발 모드에서만 동작하고, 이 블로그의 개발 서버는 로컬 저장 모드라 그 화면이 나오지 않아요. 그래서 GitHub에서 직접 만듭니다.

1. 블로그 저장소를 **비공개(private)** 로 바꿔요. 편집기는 초안도 `main`에 커밋하기 때문이에요. (댓글은 [별도 공개 저장소](#댓글-giscus)를 씁니다.)
2. GitHub → **Settings** → **Developer settings** → **GitHub Apps** → **New GitHub App**:
   - GitHub App name: 예 `soggiebun Keystatic`
   - Homepage URL: `https://blog.soggiebun.com/keystatic`
   - Callback URL: `https://blog.soggiebun.com/api/keystatic/github/oauth/callback`
   - **Expire user authorization tokens**: 체크 유지(끄면 로그인 실패)
   - **Request user authorization (OAuth) during installation**: 체크
   - Webhook **Active**: 체크 해제
   - Repository permissions: **Contents** Read and write, **Metadata** Read-only, **Pull requests** Read-only
   - Where can this GitHub App be installed: **Only on this account**
3. 만든 App 화면에서:
   - **Client ID**를 적어 둬요 → `KEYSTATIC_GITHUB_CLIENT_ID`
   - **Generate a new client secret**으로 만든 값 → `KEYSTATIC_GITHUB_CLIENT_SECRET`
   - App 공개 주소 `https://github.com/apps/<slug>`의 `<slug>` → `astro.config.mjs`의 `githubAppSlug` 기본값(지금은 `soggiebun-keystatic`). 빌드 변수 `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`로 덮어쓸 수도 있어요.
   - **Install App**에서 내 계정에 설치하고 **Only select repositories** → `soggiebun-blog`를 고릅니다.
4. 로그인 쿠키 서명용 임의 문자열을 하나 만들어요 → `KEYSTATIC_SECRET`
   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
5. Workers 프로젝트 → **Settings**:
   - **Variables and Secrets**(런타임)에 `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`을 **Secret**으로 넣어요.
6. slug를 바꿨다면 커밋을 푸시해 다시 배포해요(slug는 빌드 때 편집기 화면에 들어가서 런타임 변수로는 안 돼요).
7. 다른 기기에서 `https://blog.soggiebun.com/keystatic` → GitHub 로그인 → 글 하나 저장 → 저장소에 커밋이 생기고 → 자동 배포까지 되는지 확인해요.

비밀값이 빠져 있으면 `/api/keystatic/*`가 500 오류를 내요(사이트의 다른 페이지는 영향 없음). 로컬에서 배포 모드를 시험할 때는 같은 값을 `.dev.vars`에 넣되 커밋하지 마세요.

> **주소를 바꾸면** GitHub App의 Homepage URL과 Callback URL을 새 주소로 다시 설정해야 로그인이 됩니다.

편집기 화면과 API에는 `X-Robots-Tag: noindex, nofollow` 헤더가 붙고, `robots.txt`에서 막혀 있고, 사이트맵에 들어가지 않아요.

## 댓글 (giscus)

giscus는 **공개** 저장소의 Discussions에 댓글을 저장해요. 블로그 저장소는 비공개라서 댓글 전용 공개 저장소를 따로 둡니다.

지금 쓰는 저장소는 [`soggiebun/blog-comments`](https://github.com/soggiebun/blog-comments)이고, 값은 이미 `src/site.config.ts`에 들어 있어요. 저장소를 새로 만들 때만 아래를 따라 하세요.

1. 공개 저장소를 만들고 Discussions를 켜요. 내용은 README 하나면 돼요.
   ```sh
   gh repo create soggiebun/blog-comments --public --add-readme
   gh repo edit soggiebun/blog-comments --enable-discussions
   ```
2. [giscus 앱](https://github.com/apps/giscus/installations/new)을 설치해요. **Repository access**는 **Only select repositories**로 하고 댓글 저장소 하나만 고르세요. **All repositories**로 하면 비공개 블로그 저장소의 Discussions에도 권한이 생겨요. 범위는 나중에 GitHub **Settings → Applications → giscus → Configure**에서 바꿀 수 있어요.
3. 카테고리는 Discussions를 켤 때 기본으로 생기는 `Announcements`를 써요(답글은 독자도 달 수 있고 새 글은 저장소 주인만 만들 수 있어요).
4. `repoId`와 `categoryId`를 가져와요. [giscus.app](https://giscus.app)에서 저장소와 카테고리를 고르면(매핑은 `pathname`) 나오고, 다음 주소로도 볼 수 있어요. 앱이 설치되어 있지 않으면 `giscus is not installed on this repository`가 나와요.
   ```sh
   curl "https://giscus.app/api/discussions/categories?repo=soggiebun/blog-comments"
   ```
5. `repo`, `repoId`, `category`, `categoryId`를 `src/site.config.ts`의 `giscus`에 넣고 푸시해요.

## 검색 노출

검색에 잘 잡히게 하려고 사이트가 자동으로 해 주는 것(사이트맵, RSS, `robots.txt`, 글 메타 정보, 404 페이지)은 이미 들어 있어요. 직접 챙길 것만 적습니다.

### 글 쓸 때

[글 쓰는 법](#글-쓰는-법)의 규칙이 곧 검색 규칙이에요. 특히 파일 이름(영어 소문자·하이픈, 주소가 됨), `description`(80자 안팎 권장, 160자 상한), 본문 `##`부터 시작(`#` 금지)을 지켜 주세요. 본문 이미지에는 `alt`를 꼭 쓰세요.

### 도메인을 연결하면

- `src/site.config.ts`의 `url`은 이미 `https://blog.soggiebun.com`이에요. 다른 주소로 바꾸면 고치고 다시 배포하세요(자리표시자 주소면 모든 페이지가 `noindex`).
- `*.workers.dev` 주소는 `public/_headers`의 규칙으로 `X-Robots-Tag: noindex`가 붙어서 검색에 중복으로 잡히지 않아요. 확인이 안 되면 Workers 설정에서 `workers.dev` 주소를 끄세요.
- 예전에 만든 Cloudflare Pages 프로젝트(`*.pages.dev`)가 있으면 지우세요. 남아 있으면 같은 글이 다른 주소로 검색에 잡힐 수 있어요.

### 검색엔진 등록 (배포·도메인 연결 뒤, 직접)

**1. 배포 확인**

- 실제 도메인의 페이지 소스에 `noindex`가 없고 canonical이 실제 도메인인지 확인해요.
- `https://<도메인>/robots.txt`, `/sitemap-index.xml`, `/rss.xml`이 열리는지 확인해요.
- `curl -I https://soggiebun-blog.<계정>.workers.dev/` 응답 헤더에 `X-Robots-Tag: noindex`가 있는지 확인해요.
- `https://<도메인>/robots.txt`에 `Disallow: /keystatic`이 있고, `curl -I https://<도메인>/keystatic`에 `X-Robots-Tag: noindex, nofollow`가 있는지 확인해요.
- `https://<도메인>/no-such-page/`가 404로 나오는지 확인해요.

**2. Google Search Console**

1. 속성을 추가해요. DNS를 직접 관리한다면 **도메인 속성**(DNS TXT 레코드)을 권장해요. 나중에 다른 서브도메인도 같이 보입니다. 아니면 URL 접두어 속성 + HTML 태그 방식으로 받은 `content` 값을 `src/site.config.ts`의 `SITE.verification.google`에 넣고 배포하세요.
2. Sitemaps 메뉴에 `sitemap-index.xml`을 제출해요.
3. URL 검사로 홈과 글 1편에 "색인 생성 요청"을 해요.
4. [리치 결과 테스트](https://search.google.com/test/rich-results)에 글 1편을 넣어 BlogPosting·BreadcrumbList가 오류 없이 읽히는지 확인해요.

**3. 네이버 서치어드바이저** ([searchadvisor.naver.com](https://searchadvisor.naver.com))

1. 웹마스터 도구 → 사이트 등록에 `https://<서브도메인>`을 입력해요. 소유 확인은 **HTML 태그** 방식으로, 받은 `content` 값을 `SITE.verification.naver`에 넣고 배포한 뒤 확인하세요.
2. 요청 → 사이트맵 제출에 `https://<도메인>/sitemap-index.xml`을 넣어요. 오류가 나면 `sitemap-0.xml`을 직접 제출하세요.
3. 요청 → RSS 제출에 `https://<도메인>/rss.xml`을 넣어요.
4. 검증 → robots.txt에서 수집 허용을 확인하고, 웹 페이지 최적화로 글 1편을 점검해요.
5. (선택) 새 글을 올린 직후 빨리 반영하고 싶으면 요청 → 웹 페이지 수집에 글 주소를 넣어요.

**4. 2~4주 뒤 점검**

- 구글 `site:<도메인>`, 네이버 웹문서 탭 `site:<도메인>`으로 색인을 확인해요.
- Search Console 페이지 색인 보고서에 "크롤링됨 - 현재 색인이 생성되지 않음"이나 "중복" 항목이 있으면 해당 주소를 확인하세요.
- PageSpeed Insights로 글 1편의 모바일 점수를 확인해요.

**5. (선택)** Bing 웹마스터 도구(Search Console에서 가져오기), Daum 웹마스터도구에도 등록할 수 있어요.
