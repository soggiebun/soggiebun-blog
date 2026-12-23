// 웹 글쓰기 편집기(Keystatic) 설정. 입력칸은 src/lib/schema.ts의 글 스키마,
// src/lib/project-schema.ts의 프로젝트 스키마와 1:1로 맞춘다.
import { config, collection, fields } from '@keystatic/core';
import { block, wrapper } from '@keystatic/core/content-components';
// 편집기는 브라우저에서도 돌므로 파일을 직접 읽지 않고 텍스트로 가져온다.
import seriesYaml from './src/content/series.yaml?raw';
import { seriesOptions } from './src/lib/series-options';
import { SLUG_RE, SOURCE_URL_RE } from './src/lib/field-rules';

// 이미지는 public/images/posts/<글 파일 이름>/에 저장되고 본문에는 /images/posts/<글 파일 이름>/<파일>로 들어간다.
const IMAGE_DIR = { directory: 'public/images/posts', publicPath: '/images/posts/' } as const;

const widthOptions = [
  { label: '본문 폭', value: 'full' },
  { label: '75%', value: '75' },
  { label: '50%', value: '50' },
] as const;
const alignOptions = [
  { label: '가운데', value: 'center' },
  { label: '왼쪽', value: 'left' },
  { label: '오른쪽', value: 'right' },
] as const;

// 프로젝트 이미지와 영상은 public/images/portfolio/<slug>/ 아래에 칸 이름대로 저장된다(예: problem/media/image.webp).
const PROJECT_DIR = { directory: 'public/images/portfolio', publicPath: '/images/portfolio/' } as const;

const longText = (label: string, description?: string) => fields.text({ label, description, multiline: true });
const body = () => longText('본문', '빈 줄로 문단을 나눠요.');

/** 이미지 + 대체 글. 이미지를 넣었으면 대체 글도 써야 공개할 수 있다. */
const picture = (size?: string) => ({
  image: fields.image({ label: '이미지', description: size, ...PROJECT_DIR }),
  alt: fields.text({ label: '대체 글', description: '이미지를 넣었으면 꼭 써 주세요.' }),
});
const screen = (label: string) =>
  fields.object(
    {
      ...picture('영상을 넣으면 재생 전 정지 화면으로 써요.'),
      video: fields.file({ label: '영상 (mp4)', description: '선택. 상세에서는 계속 반복되고, 목록과 소개 카드에서는 마우스를 올릴 때만 재생돼요. 첫 장면을 이미지와 같게 만든 소리 없는 mp4.', ...PROJECT_DIR }),
    },
    { label },
  );
const diagram = () =>
  fields.object(
    { ...picture('SVG나 PNG, 폭 880px'), caption: fields.text({ label: '캡션', description: '화면에는 나오지 않고 화면 낭독기가 구조도 이름으로 읽어요.' }) },
    { label: '구조도', description: '대체 글에는 무엇이 어디로 흐르는지 적어요.' },
  );
const mockup = (size: string) =>
  fields.object(
    {
      ...picture(`${size}. 영상 칸에는 정지 화면을 넣어요.`),
      caption: fields.text({ label: '캡션', description: '화면에는 나오지 않아요.' }),
      video: fields.file({ label: '영상 (mp4)', description: '영상 칸에만 넣어요. 소리 없는 mp4.', ...PROJECT_DIR }),
    },
    { label: '목업', description: size },
  );
const choice = (label: string, size: string) =>
  fields.object(
    { title: fields.text({ label: '작은 제목' }), body: body(), diagram: diagram(), media: mockup(size) },
    { label },
  );

export default config({
  // 개발(npm run dev)은 파일에 바로 저장, 배포된 사이트는 GitHub 저장소 main에 커밋한다.
  storage: import.meta.env.PROD
    ? { kind: 'github', repo: { owner: 'soggiebun', name: 'soggiebun-blog' } }
    : { kind: 'local' },
  ui: { brand: { name: 'soggiebun 글쓰기' } },
  collections: {
    posts: collection({
      label: '글',
      path: 'src/content/posts/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({
          name: { label: '제목', validation: { isRequired: true } },
          slug: {
            label: '파일 이름(주소)',
            description: '영어 소문자·숫자·하이픈. 한국어 제목에서 자동으로 만든 값은 쓰지 말고 직접 입력하세요.',
            // 빌드의 파일 이름 검사(src/lib/posts.ts isValidSlug)와 같은 규칙.
            validation: { pattern: { regex: SLUG_RE, message: '영어 소문자·숫자·하이픈만 쓸 수 있어요 (예: my-first-post)' } },
          },
        }),
        description: fields.text({
          label: '요약',
          multiline: true,
          validation: { length: { min: 1, max: 160 } },
        }),
        topic: fields.select({
          label: '주제',
          options: [
            { label: '공부 (study)', value: 'study' },
            { label: '개발 일지 (devlog)', value: 'devlog' },
            { label: '번역 (translation)', value: 'translation' },
            { label: '에세이 (essay)', value: 'essay' },
          ],
          defaultValue: 'study',
        }),
        date: fields.date({ label: '날짜', validation: { isRequired: true } }),
        cover: fields.text({
          label: '표지 문구',
          description: '줄바꿈이 그대로 표지 이미지의 줄바꿈이 됩니다.',
          multiline: true,
        }),
        // 홈 대표 글 칸에만 쓰인다. 비워 두면 대표 글이 이미지 없이 글만 전체 폭으로 보인다.
        thumbnail: fields.image({
          label: '썸네일 이미지',
          description: '대표 글로 홈에 걸릴 때 왼쪽에 보입니다. 비워 두면 이미지 없이 글만 보여요.',
          ...IMAGE_DIR,
        }),
        series: fields.select({
          label: '시리즈',
          options: [{ label: '없음', value: '' }, ...seriesOptions(seriesYaml)],
          defaultValue: '',
        }),
        seriesOrder: fields.integer({ label: '시리즈 순서', validation: { min: 1 } }),
        featured: fields.checkbox({ label: '대표 글' }),
        draft: fields.checkbox({
          label: '초안 (발행 안 함)',
          description: '발행하려면 체크를 풀고 저장하세요.',
          defaultValue: true,
        }),
        source: fields.object(
          {
            title: fields.text({ label: '원문 제목' }),
            // fields.url은 프로토콜 없는 값(react.dev/x)도 받아 빌드가 깨질 수 있어, 스키마(z.string().url())가
            // 반드시 받는 모양만 허용하는 텍스트 칸으로 둔다. 저장 형식은 같다(문자열, 비우면 키 생략).
            url: fields.text({
              label: '원문 URL',
              description: 'https://로 시작하는 전체 주소',
              validation: { pattern: { regex: SOURCE_URL_RE, message: 'https://로 시작하는 전체 주소를 넣어 주세요' } },
            }),
            site: fields.text({ label: '사이트' }),
            translatedAt: fields.text({ label: '번역 시점 (YYYY-MM)' }),
          },
          {
            label: '원문 정보 (번역 글만)',
            description: '번역 글을 발행하려면 네 칸 모두 채워야 해요. 초안일 때는 비워 둬도 돼요.',
          },
        ),
        body: fields.mdx({
          label: '본문',
          options: { image: IMAGE_DIR },
          components: {
            TranslatorNote: wrapper({
              label: '역자 주',
              schema: {},
            }),
            // 속성 이름은 src/components/Figure.astro의 props와 같아야 한다.
            Figure: block({
              label: '이미지 (크기·위치)',
              schema: {
                src: fields.image({ label: '이미지', ...IMAGE_DIR, validation: { isRequired: true } }),
                alt: fields.text({ label: '대체 텍스트 (alt)', validation: { length: { min: 1 } } }),
                width: fields.select({ label: '폭', options: widthOptions, defaultValue: 'full' }),
                align: fields.select({ label: '정렬', options: alignOptions, defaultValue: 'center' }),
                caption: fields.text({ label: '캡션' }),
              },
              ContentView: ({ value }) => {
                const pct = value.width === 'full' ? 100 : Number(value.width);
                const margin =
                  value.align === 'left' ? '0 auto 0 0' : value.align === 'right' ? '0 0 0 auto' : '0 auto';
                const widthLabel = widthOptions.find((o) => o.value === value.width)?.label;
                const alignLabel = alignOptions.find((o) => o.value === value.align)?.label;
                return (
                  <figure style={{ width: `${pct}%`, margin, padding: 8, border: '1px dashed #aaa', borderRadius: 4 }}>
                    <div style={{ fontSize: 12, color: '#666' }}>
                      이미지 · {value.alt || '(alt 없음)'} · {widthLabel} · {alignLabel}
                    </div>
                    {value.caption && <figcaption style={{ fontSize: 13, marginTop: 4 }}>{value.caption}</figcaption>}
                  </figure>
                );
              },
            }),
          },
        }),
      },
    }),
    projects: collection({
      label: '프로젝트',
      path: 'src/content/projects/*',
      slugField: 'title',
      format: { data: 'yaml' },
      columns: ['title', 'status'],
      schema: {
        title: fields.slug({
          name: { label: '제목', description: '공개·공개 예정 모두 필수', validation: { isRequired: true } },
          slug: {
            label: '파일 이름(주소)',
            description: '영어 소문자·숫자·하이픈. 직접 입력하세요.',
            validation: { pattern: { regex: SLUG_RE, message: '영어 소문자·숫자·하이픈만 쓸 수 있어요 (예: my-app)' } },
          },
        }),
        titleEn: fields.text({ label: '영문 이름', description: '상세 페이지 맨 위와 공유 이미지에 가장 크게 나와요. 비우면 제목을 써요.' }),
        status: fields.select({
          label: '상태',
          description: '"공개"일 때만 필수 칸을 검사해요. 비어 있으면 빌드가 실패해요.',
          options: [
            { label: '초안 (발행 안 함)', value: 'draft' },
            { label: '공개 예정 (이름만)', value: 'upcoming' },
            { label: '공개', value: 'published' },
          ],
          defaultValue: 'draft',
        }),
        kind: fields.select({
          label: '틀',
          options: [
            { label: '웹앱형', value: 'web' },
            { label: '모바일앱형', value: 'mobile' },
          ],
          defaultValue: 'web',
        }),
        order: fields.integer({ label: '순서', description: '작은 숫자가 먼저 나와요.' }),
        heroFill: fields.checkbox({
          label: '상세 위쪽 전체를 대표색으로',
          description: '모바일앱형만. 끄면 휴대폰 뒤쪽만 대표색이에요.',
        }),
        color: fields.text({
          label: '대표색',
          description: '공개 필수. 앱의 브랜드 색 코드 (예: #22A6AA)',
          validation: { pattern: { regex: /^(?:#[0-9a-fA-F]{6})?$/, message: '#22a6aa 모양으로 써 주세요' } },
        }),
        platform: fields.text({ label: '플랫폼', description: '공개 필수. 예: 웹, iOS · Android' }),
        summary: fields.text({ label: '한 줄 설명', description: '공개 필수. 소개 페이지 카드와 검색 결과에 써요.' }),
        outcome: fields.text({ label: '결과 한 줄', description: '공개 필수. 목록에 나와요.' }),
        role: fields.text({ label: '역할', description: '공개 필수' }),
        startDate: fields.date({ label: '시작일', description: '공개 필수' }),
        endDate: fields.date({ label: '종료일', description: '비우면 진행 중이에요.' }),
        tech: fields.array(fields.text({ label: '기술' }), {
          label: '기술',
          description: '공개하려면 하나 이상',
          itemLabel: (props) => props.value,
        }),
        headline: longText(
          '표제',
          '앱 이름 바로 아래에 두 번째로 크게 나와요. 한 줄에 6~16자, 두 줄 정도가 가장 잘 보여요. 줄바꿈을 넣으면 그대로 지키고, 넣지 않으면 휴대폰에서(아주 길면 넓은 화면에서도) 띄어쓰기에서 줄이 나뉘어요. 비우면 나오지 않아요. 이모지와 한자는 공유 이미지에서 빈칸으로 나와요.',
        ),
        links: fields.array(
          fields.object({
            label: fields.text({ label: '링크 이름' }),
            url: fields.text({
              label: '주소',
              description: 'http:// 또는 https://로 시작하는 전체 주소',
              validation: { pattern: { regex: SOURCE_URL_RE, message: 'http:// 또는 https://로 시작하는 전체 주소를 넣어 주세요' } },
            }),
          }),
          { label: '링크', itemLabel: (props) => props.fields.label.value },
        ),
        screens: fields.object(
          {
            web1: screen('웹 화면 1'),
            web2: screen('웹 화면 2'),
            phone1: screen('휴대폰 화면 1'),
            phone2: screen('휴대폰 화면 2'),
            phone3: screen('휴대폰 화면 3'),
          },
          { label: '앱 화면 캡처', description: '공개 필수: 웹앱형은 웹 화면 1, 모바일앱형은 휴대폰 화면 1' },
        ),
        heroCaption: fields.text({ label: '첫 화면 캡션', description: '화면에는 나오지 않아요.' }),
        problem: fields.object(
          {
            say: fields.text({ label: '한 문장' }),
            body: body(),
            media: mockup('웹앱형: 영상 1280×720 · 모바일앱형: 1280×1600'),
          },
          { label: '과제', description: '공개 필수: 한 문장, 본문' },
        ),
        goals: fields.object(
          { body: body(), media: mockup('웹앱형: 1280×1280 · 모바일앱형: 영상 1280×720') },
          { label: '목표와 제약' },
        ),
        approach: fields.object(
          {
            say: fields.text({ label: '한 문장' }),
            body: body(),
            diagram: diagram(),
            media: mockup('웹앱형: 1920×1080 · 모바일앱형: 영상 720×900'),
          },
          { label: '접근', description: '공개 필수: 한 문장, 본문, 구조도나 목업 중 하나' },
        ),
        choice1: choice('선택 1', '웹앱형: 영상 720×900 · 모바일앱형: 1280×960'),
        choice2: choice('선택 2', '웹앱형: 1280×960 · 모바일앱형: 1920×1080'),
        gallery: fields.object(
          { body: body(), media: mockup('웹앱형: 1920×800') },
          { label: '화면 모음', description: '웹앱형만. 모바일앱형은 비워 두세요.' },
        ),
        result: fields.object(
          { say: fields.text({ label: '한 문장' }), body: body(), media: mockup('웹앱형·모바일앱형: 1920×1080') },
          { label: '결과', description: '공개 필수: 한 문장, 본문' },
        ),
        proof: fields.object({ body: body() }, { label: '확인한 방법', description: '공개 필수' }),
        regrets: fields.object({ body: body() }, { label: '아쉬운 점과 다음에 바꿀 점' }),
        cardImage: fields.object(picture(), { label: '카드 이미지', description: '소개 페이지 카드용 그림 (선택)' }),
        objectImage: fields.image({
          label: '물체 이미지',
          description: '다음 프로젝트 칸용 (선택). 1280×1280. 없으면 대표색 면을 써요.',
          ...PROJECT_DIR,
        }),
      },
    }),
  },
});
