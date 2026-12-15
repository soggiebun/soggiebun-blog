import { z } from 'astro/zod';

const sourceSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  site: z.string(),
  translatedAt: z.string(),
});

/**
 * posts 컬렉션 스키마. `reference()`는 astro:content에서만 쓸 수 있어 시리즈 참조 스키마를 인자로 받는다
 * (테스트에서는 z.string()을 넣는다).
 */
export function postSchemaFor<S extends z.ZodTypeAny>(seriesRef: S) {
  return z
    .object({
      title: z.string().min(1),
      description: z.string().min(1).max(160, 'description은 160자 이하로 써 주세요'),
      topic: z.enum(['study', 'devlog', 'translation', 'essay']),
      date: z.coerce.date(),
      cover: z.string().optional(),
      // 홈 대표 글 이미지. 편집기는 이미지를 지우면 null이나 빈 문자열을 남길 수 있어 "없음"으로 본다.
      thumbnail: z.preprocess((v) => (v === null || v === '' ? undefined : v), z.string().optional()),
      // 편집기에서 시리즈 "없음"을 고르면 `series: ''`로 저장된다. 빈 문자열은 "없음"으로 본다.
      series: z.preprocess((v) => (v === '' ? undefined : v), seriesRef.optional()),
      seriesOrder: z.number().int().positive().optional(),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
      // Keystatic은 비어 있는 source를 `source: {}`로 저장한다. 키가 하나도 없으면 "없음"으로 본다.
      // 형식 검사는 아래 superRefine에서 발행 번역 글에만 한다.
      source: z.preprocess(
        (v) => (v && typeof v === 'object' && Object.keys(v).length === 0 ? undefined : v),
        z.unknown().optional(),
      ),
    })
    .superRefine((data, ctx) => {
      // 초안은 공개 빌드에서 빠지므로 쓰다 만 원문 정보를 허용한다. 발행 번역 글만 엄격하게 본다.
      if (data.topic !== 'translation' || data.draft) return;
      if (data.source === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['source'],
          message: '번역 글에는 source가 필요해요',
        });
        return;
      }
      const r = sourceSchema.safeParse(data.source);
      if (!r.success) {
        for (const issue of r.error.issues) {
          ctx.addIssue({ code: 'custom', path: ['source', ...issue.path], message: issue.message });
        }
      }
    })
    // 형식이 맞지 않는 source(초안 번역 글, 번역 아닌 글)는 없는 것으로 본다.
    .transform((data) => ({ ...data, source: sourceSchema.safeParse(data.source).data }));
}
