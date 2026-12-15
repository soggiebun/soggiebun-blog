// 웹 글쓰기 편집기(Keystatic) 설정. 입력칸은 src/lib/schema.ts의 글 스키마와 1:1로 맞춘다.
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
  },
});
