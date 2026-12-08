// 편집기(keystatic.config.tsx)와 빌드가 함께 쓰는 입력 규칙.
// 편집기 설정은 브라우저 번들에도 들어가므로 이 파일은 아무것도 import하지 않는다.

/** 글 파일 이름(주소): 영어 소문자·숫자, 하이픈은 사이에 하나씩. */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// 호스트 이름의 한 칸: 영문·숫자·하이픈(앞뒤 하이픈 없음). xn--(퓨니코드)는 브라우저 URL 해석에서 거부될 수 있어 뺀다.
const LABEL = String.raw`(?![Xx][Nn]--)[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?`;

/**
 * 원문 URL: 비어 있거나 http(s)://호스트[:포트][경로]. 호스트는 점이 하나 이상이고 마지막 칸은 영문(숫자면 IP로 해석돼 거부될 수 있다).
 * 이 모양이면 스키마의 `z.string().url()`도 통과한다.
 * Keystatic의 `fields.url`은 `react.dev/x`처럼 프로토콜 없는 값도 받아서(빌드는 거부) 이 정규식을 쓴다.
 */
export const SOURCE_URL_RE = new RegExp(
  String.raw`^(?:https?:\/\/(?:${LABEL}\.)+[A-Za-z]{2,}(?::\d{1,4})?(?:[/?#]\S*)?)?$`,
);
