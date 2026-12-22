# 프로젝트 예시

화면을 확인하려고 만든 가짜 글이에요. 실제 사실은 하나도 없어요.

- `PORTFOLIO_FIXTURES=1`이면 블로그가 `src/content/projects` 대신 이 폴더를 읽어요.
- Cloudflare 빌드(`WORKERS_CI`)에서는 켜지지 않고 오류로 멈춰요.
- `web-full`·`mobile-full`: 그 틀의 모든 칸(모바일앱형은 화면 모음이 없어요)
- `web-min`·`mobile-min`: 공개 필수 칸만(`mobile-min`은 영문 이름과 요약문도 있어요)
- `web-full`의 영문 이름과 표제 둘째 줄은 띄어쓰기 없는 긴 글이에요. 넘치지 않는지 봐요.
- `mobile-full`의 표제는 줄바꿈 없는 긴 한 줄이에요. 넓은 화면에서 두 줄로 나뉘는지 봐요.
- `upcoming`: 공개 예정, 제목만
- 이미지는 `/apple-touch-icon.png`, 영상은 `/images/portfolio/fixture.mp4`(파일은 없고 테스트가 가로채요)
