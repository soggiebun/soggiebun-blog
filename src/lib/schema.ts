import { z } from 'astro/zod';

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
      // 편집기에서 시리즈 "없음"을 고르면 `series: ''`로 저장된다. 빈 문자열은 "없음"으로 본다.
      series: z.preprocess((v) => (v === '' ? undefined : v), seriesRef.optional()),
      seriesOrder: z.number().int().positive().optional(),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
      // Keystatic은 비어 있는 source를 `source: {}`로 저장한다. 키가 하나도 없으면 "없음"으로 본다.
      source: z.preprocess(
        (v) => (v && typeof v === 'object' && Object.keys(v).length === 0 ? undefined : v),
        z
          .object({
            title: z.string(),
            url: z.string().url(),
            site: z.string(),
            translatedAt: z.string(),
          })
          .optional(),
      ),
    })
    .superRefine((data, ctx) => {
      if (data.topic === 'translation' && !data.source) {
        ctx.addIssue({
          code: 'custom',
          path: ['source'],
          message: '번역 글에는 source가 필요해요',
        });
      }
    });
}
