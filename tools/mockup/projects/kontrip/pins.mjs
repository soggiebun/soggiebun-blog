// 지도를 핀이 모인 곳까지 옮기고 확대하는 함수.
const pinBox = (page) => page.evaluate(() => {
  const r = [...document.querySelectorAll('[data-rank]')].map((el) => el.getBoundingClientRect()).filter((b) => b.width > 0);
  const x = r.map((b) => b.x + b.width / 2), y = r.map((b) => b.y + b.height);
  return { count: r.length, x: (Math.min(...x) + Math.max(...x)) / 2, y: (Math.min(...y) + Math.max(...y)) / 2, w: Math.max(...x) - Math.min(...x) };
});
// 휴대폰에서는 손가락, 컴퓨터에서는 마우스로 끈다.
async function drag(page, from, to) {
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await (touch ? send('touchStart', from) : page.mouse.move(from.x, from.y).then(() => page.mouse.down()));
  for (let i = 1; i <= 10; i++) {
    const p = { x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 };
    await (touch ? send('touchMove', p) : page.mouse.move(p.x, p.y));
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(150);
  await (touch ? send('touchEnd') : page.mouse.up());
}
// 핀 다섯 개가 화면 안에 있고 다른 요소에 가려지지 않았는지 본다. 휴대폰은 앱의 목록이 지도를 덮어 covered개까지 넘어간다.
export async function assertPinsClear(page, covered = 0) {
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-rank]')].filter((el) => {
    const r = el.getBoundingClientRect();
    return [0.15, 0.5, 0.85].some((k) => { const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height * k); return !hit || !el.contains(hit); });
  }).map((el) => el.dataset.rank));
  const { count } = await pinBox(page);
  if (hidden.length > covered || count < 5) throw new Error(`가려진 핀: ${hidden.join(', ')} (보이는 핀 ${count}개)`);
}
// 지도를 옮기면 나오는 재검색 단추를 눌러 없앤다.
export async function research(page) {
  const button = page.getByRole('button', { name: '이 지역 재검색' });
  if (await button.isVisible()) { await button.click(); await button.waitFor({ state: 'hidden' }); }
}
// 지도는 전국으로 열리고, 겹친 핀은 앱이 하나만 남기고 숨긴다. 휠로 핀이 모인 곳까지 확대하고 끌어서 핀의 가운데를 target에 놓는다.
export async function zoomToPins(page, minWidth, zoomAt, target = zoomAt) {
  // 지도 바탕 그림이 뜨기 전의 휠은 무시된다.
  await page.waitForFunction(() => { const t = [...document.images].filter((i) => /daumcdn|kakaocdn/.test(i.src)); return t.length >= 4 && t.every((i) => i.complete); }, null, { timeout: 15_000 });
  await page.waitForTimeout(800);
  let box = await pinBox(page);
  // 제주는 처음 열리는 지도의 왼쪽 아래에 있다. 핀이 나올 때까지 지도를 오른쪽 위로 끈다.
  for (let i = 0; i < 12 && box.count === 0; i++) {
    await drag(page, { x: zoomAt.x + 60, y: zoomAt.y + 40 }, { x: zoomAt.x + 100, y: zoomAt.y - 70 });
    await page.waitForTimeout(500);
    box = await pinBox(page);
  }
  if (box.count === 0) throw new Error('핀을 찾지 못함');
  const center = async (target) => {
    for (let i = 0; i < 4 && Math.hypot(target.x - box.x, target.y - box.y) > 12; i++) {
      // 핀이 아닌 지도 바탕을 잡아 끈다. 한 번에 200px까지만 움직인다.
      const dx = Math.max(-200, Math.min(200, target.x - box.x)), dy = Math.max(-200, Math.min(200, target.y - box.y));
      const from = { x: target.x - dx / 2 + 135, y: target.y - dy / 2 };
      await drag(page, from, { x: from.x + dx, y: from.y + dy });
      await page.waitForTimeout(350);
      box = await pinBox(page);
    }
  };
  for (let i = 0; i < 14 && (box.count < 5 || box.w < minWidth); i++) {
    await center(zoomAt);
    await page.mouse.move(zoomAt.x, zoomAt.y + 14);
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(600);
    box = await pinBox(page);
    if (box.count === 0) throw new Error('핀이 화면에서 사라짐');
  }
  await center(target);
  if (box.count < 5 || box.w < minWidth) throw new Error(`핀이 벌어지지 않음: ${JSON.stringify(box)}`);
  console.log('핀 위치', JSON.stringify(box));
}
