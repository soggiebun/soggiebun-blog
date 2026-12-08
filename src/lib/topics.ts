export type TopicId = 'study' | 'devlog' | 'translation' | 'essay';

export type Topic = {
  id: TopicId;
  label: string;
  coverBg: string;
  coverFg: string;
  pillBg: string;
  pillFg: string;
  dot: string;
};

export const TOPICS: readonly Topic[] = [
  { id: 'study', label: '공부 기록', coverBg: '#2f3a8f', coverFg: '#dcdff4', pillBg: '#dcdff4', pillFg: '#2f3a8f', dot: '#2f3a8f' },
  { id: 'devlog', label: '개발기', coverBg: '#d9381e', coverFg: '#fbe3dc', pillBg: '#fbe3dc', pillFg: '#d9381e', dot: '#d9381e' },
  { id: 'translation', label: '번역', coverBg: '#0f3d30', coverFg: '#cfe3dc', pillBg: '#cfe3dc', pillFg: '#0f3d30', dot: '#0f3d30' },
  { id: 'essay', label: '생각', coverBg: '#f2cf6b', coverFg: '#4a3808', pillBg: '#f2cf6b', pillFg: '#4a3808', dot: '#4a3808' },
];

export function getTopic(id: TopicId): Topic {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw new Error(`알 수 없는 주제: ${id}`);
  return t;
}
