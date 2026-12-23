import { z } from 'astro/zod';
import { SOURCE_URL_RE } from './field-rules';
import type { Hex } from './project-colors';

export type Media = { image: string; alt: string; caption?: string; video?: string };
export type Diagram = { image: string; alt: string; caption?: string };
export type Screen = { image: string; alt: string; video?: string };

export type ProjectData = {
  title: string;
  titleEn?: string; // 영문 이름. 상세 맨 위와 공유 이미지의 큰 글자
  status: 'draft' | 'upcoming' | 'published';
  order?: number;
  kind: 'web' | 'mobile';
  color?: Hex;
  heroFill?: boolean; // 모바일앱형 상세 위쪽 전체를 대표색으로 채운다
  platform?: string;
  headline?: string; // 표제. 영문 이름 바로 아래
  summary?: string; // 한 줄 설명
  outcome?: string; // 결과 한 줄
  role?: string;
  startDate?: Date;
  endDate?: Date;
  tech: string[];
  links: { label: string; url: string }[];
  screens: { web1?: Screen; web2?: Screen; phone1?: Screen; phone2?: Screen; phone3?: Screen };
  heroCaption?: string;
  cardImage?: Omit<Screen, 'video'>;
  objectImage?: string;
  problem: { say?: string; body?: string; media?: Media };
  goals: { body?: string; media?: Media };
  approach: { say?: string; body?: string; diagram?: Diagram; media?: Media };
  choice1: { title?: string; body?: string; diagram?: Diagram; media?: Media };
  choice2: { title?: string; body?: string; diagram?: Diagram; media?: Media };
  gallery: { body?: string; media?: Media };
  result: { say?: string; body?: string; media?: Media };
  proof: { body?: string };
  regrets: { body?: string };
};

/** 편집기가 남기는 null, 빈 글, 빈 객체를 지워 "없음"으로 만든다. */
function clean(value: unknown): unknown {
  if (value === null) return undefined;
  if (typeof value === 'string') return value.trim() === '' ? undefined : value;
  if (Array.isArray(value)) return value.map(clean).filter((v) => v !== undefined);
  if (typeof value !== 'object' || value instanceof Date) return value;
  const entries = Object.entries(value)
    .map(([k, v]) => [k, clean(v)])
    .filter(([, v]) => v !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/** `lenient`(초안·공개 예정)면 형식이 틀린 값을 오류 대신 버린다. */
function fields(lenient: boolean) {
  const orElse = <S extends z.ZodTypeAny>(schema: S, fallback: z.output<S>) =>
    lenient ? schema.catch(fallback) : schema;
  const optional = <S extends z.ZodTypeAny>(schema: S) => orElse(schema.optional(), undefined);
  const list = <S extends z.ZodTypeAny>(item: S) =>
    orElse(
      z.array(optional(item)).transform((items) => items.filter((v) => v !== undefined) as z.output<S>[]),
      [],
    ).default([]);

  const text = optional(z.string());
  const alt = z.string({ error: '이미지를 넣었으면 대체 글도 써 주세요' });
  const image = z.string({ error: '이미지를 넣어 주세요' });
  // 이미지가 빠진 묶음은 초안·공개 예정이면 버려지고, 공개면 오류다. 완전히 빈 묶음은 clean이 이미 지웠다.
  const picture = <T extends z.ZodRawShape>(extra: T) => optional(z.object({ image, alt, ...extra }));
  const screen = picture({ video: text });
  const diagram = picture({ caption: text });
  const media = picture({ caption: text, video: text });
  const group = <T extends z.ZodRawShape>(shape: T) => orElse(z.object(shape), {} as never).default({} as never);
  const choice = group({ title: text, body: text, diagram, media });

  return z.object({
    title: z.string({ error: '제목을 써 주세요' }),
    titleEn: text,
    status: z.enum(['draft', 'upcoming', 'published']).default('draft'),
    order: optional(z.number().int()),
    kind: z.enum(['web', 'mobile']).default('web'),
    color: optional(z.string().regex(/^#[0-9a-fA-F]{6}$/, '대표색은 #22a6aa 모양으로 써 주세요')),
    heroFill: optional(z.boolean()),
    platform: text,
    headline: text,
    summary: text,
    outcome: text,
    role: text,
    startDate: optional(z.coerce.date()),
    endDate: optional(z.coerce.date()),
    tech: list(z.string()),
    links: list(
      z.object({
        label: z.string({ error: '링크 이름을 써 주세요' }),
        url: z
          .string({ error: '링크 주소를 써 주세요' })
          .regex(SOURCE_URL_RE, 'http:// 또는 https://로 시작하는 주소를 써 주세요'),
      }),
    ),
    screens: group({ web1: screen, web2: screen, phone1: screen, phone2: screen, phone3: screen }),
    heroCaption: text,
    cardImage: picture({}),
    objectImage: text,
    problem: group({ say: text, body: text, media }),
    goals: group({ body: text, media }),
    approach: group({ say: text, body: text, diagram, media }),
    choice1: choice,
    choice2: choice,
    gallery: group({ body: text, media }),
    result: group({ say: text, body: text, media }),
    proof: group({ body: text }),
    regrets: group({ body: text }),
  });
}

const draftSchema = fields(true);

const publishedSchema = fields(false).superRefine((value, ctx) => {
  const data = value as ProjectData;
  const need = (ok: unknown, path: string, message = '공개하려면 이 칸을 채워 주세요') => {
    if (!ok) ctx.addIssue({ code: 'custom', path: path.split('.'), message });
  };

  for (const key of ['color', 'platform', 'summary', 'outcome', 'role', 'startDate'] as const) {
    need(data[key], key);
  }
  need(data.tech.length > 0, 'tech', '공개하려면 기술을 하나 이상 넣어 주세요');
  const firstScreen = data.kind === 'mobile' ? 'phone1' : 'web1';
  need(data.screens[firstScreen], `screens.${firstScreen}`);
  need(data.problem.say, 'problem.say');
  need(data.problem.body, 'problem.body');
  need(data.approach.say, 'approach.say');
  need(data.approach.body, 'approach.body');
  need(
    data.approach.diagram || data.approach.media,
    'approach.media',
    '공개하려면 접근에 구조도나 목업 중 하나를 넣어 주세요',
  );
  need(data.result.say, 'result.say');
  need(data.result.body, 'result.body');
  need(data.proof.body, 'proof.body');

  const mobile = data.kind === 'mobile';
  need(!mobile || Object.keys(data.gallery).length === 0, 'gallery', '모바일앱형에는 화면 모음이 없어요');

  const textWithPicture = ['goals', 'choice1', 'choice2', ...(mobile ? [] : ['gallery' as const])] as const;
  for (const key of textWithPicture) {
    const section: { title?: string; body?: string; diagram?: Diagram; media?: Media } = data[key];
    const hasPicture = section.diagram || section.media;
    need(!hasPicture || section.title || section.body, `${key}.body`, '목업이나 구조도만 둘 수 없어요. 글도 써 주세요');
  }

  if (data.startDate && data.endDate) {
    need(data.endDate >= data.startDate, 'endDate', '종료일이 시작일보다 빨라요');
  }
});

/** projects 컬렉션 스키마. 필수 칸과 형식은 공개(`published`)일 때만 엄격하게 본다. */
export const projectSchema: z.ZodType<ProjectData> = z.unknown().transform((raw, ctx) => {
  const input = (clean(raw) ?? {}) as { status?: unknown };
  const result = (input.status === 'published' ? publishedSchema : draftSchema).safeParse(input);
  if (result.success) return result.data as ProjectData;
  for (const issue of result.error.issues) {
    ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
  }
  return z.NEVER;
});
