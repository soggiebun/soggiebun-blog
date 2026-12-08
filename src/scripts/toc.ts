function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
const targets = links
  .map((a) => document.getElementById(safeDecode(a.hash.slice(1))))
  .filter((el): el is HTMLElement => el !== null);

if (links.length > 0 && targets.length === links.length) {
  const LINE = 140;
  let ticking = false;

  const update = () => {
    ticking = false;
    let active = 0;
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    if (atBottom && window.scrollY > 0) {
      active = targets.length - 1;
    } else {
      targets.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= LINE) active = i;
      });
    }
    links.forEach((a, i) => {
      if (i === active) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };

  const schedule = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  // 제목이 화면 위쪽 영역을 지날 때 다시 계산한다(스크롤 이벤트는 rAF로 묶는다).
  const io = new IntersectionObserver(schedule, { rootMargin: `-${LINE}px 0px -60% 0px`, threshold: [0, 1] });
  targets.forEach((el) => io.observe(el));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}
