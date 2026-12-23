---
paths: ["src/content/**", "keystatic.config.tsx", "src/lib/schema.ts"]
---

# 콘텐츠·Keystatic 함정

- `trailingSlash: 'always'`는 Keystatic 라우트와 API를 404로 만든다. 켜지 않는다.
- `<TranslatorNote>`는 여러 줄 형식으로 쓴다. 한 줄 `<TranslatorNote>…</TranslatorNote>`는 편집기에서 열리지 않는다.
- Cloudflare 어댑터는 build·preview에서만 켠다. dev는 어댑터 없이 Node로 돌아야 편집기가 파일에 저장한다.
- pagefind는 `dist/client`를 쓴다(`pagefind --site dist/client`).
- 원문 정보(`source`)가 없는 번역 글은 발행 빌드가 실패한다. 그대로 둔 정책이다.
- 이미지는 `public/images/posts/<slug>/`에 둔다.
- 프로젝트가 공개 상태인데 필수 칸이 비면 블로그 전체 배포가 멈춘다.
- 프로젝트 이미지는 `public/images/portfolio/<slug>/`에 있다. 초안이라도 push하면 주소로 열 수 있다.
- OG 테스트는 느리다. 필요할 때만 돌리고 시간 제한을 넉넉히 잡는다.
