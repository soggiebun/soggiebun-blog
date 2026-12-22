import { describe, expect, test } from 'vitest';
import { inkOn, inputProblem, partsOf, phoneLayout } from '../../tools/mockup/lib/phone.mjs';

describe('휴대폰 전체 화면', () => {
  test('상태 표시줄, 앱, 제스처 막대를 더하면 844다', () => {
    const l = phoneLayout();
    expect([l.status, l.address, l.app, l.gesture]).toEqual([40, 0, 780, 24]);
    expect(l.status + l.address + l.app + l.gesture).toBe(844);
  });
  test('주소창을 넣으면 그만큼 앱 화면이 낮아진다', () => {
    const l = phoneLayout({ address: true });
    expect(l.address).toBeGreaterThan(0);
    expect(l.app).toBe(780 - l.address);
    expect(l.status + l.address + l.app + l.gesture).toBe(844);
  });
  test('캡처 크기가 다르면 필요한 크기를 알려 준다', () => {
    expect(inputProblem(1170, 2340, phoneLayout())).toBeNull();
    expect(inputProblem(1170, 2532, phoneLayout())).toMatch(/390×780.*1170×2340/);
    expect(inputProblem(1170, 2340, phoneLayout({ address: true }))).toMatch(/390×728.*1170×2184/);
  });
  test('바탕이 밝으면 짙은 글자, 어두우면 흰 글자를 쓴다', () => {
    expect(inkOn('#ffffff')).toBe('#17191c');
    expect(inkOn('#0066cc')).toBe('#ffffff');
  });
  test('주소는 글자로만 넣는다', () => {
    const html = partsOf({ bar: '#ffffff', nav: '#ffffff', time: '9:41', address: 'a<b>.example' }).html;
    expect(html).toContain('a&lt;b&gt;.example');
    expect(partsOf({ bar: '#ffffff', nav: '#ffffff', time: '9:41' }).html).not.toContain('id="address"');
  });
});
