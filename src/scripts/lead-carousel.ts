const INTERVAL = 6000;
const PAUSE_ICON = '<path d="M9 6v12M15 6v12" />';
const PLAY_ICON = '<path d="M8 5.5v13l10-6.5z" fill="currentColor" />';

export function initLeadCarousel(root: HTMLElement): void {
  const track = root.querySelector<HTMLElement>('.lead-carousel__track')!;
  const slides = [...root.querySelectorAll<HTMLElement>('[data-slide]')];
  const dots = [...root.querySelectorAll<HTMLElement>('[data-go]')];
  const pos = root.querySelector<HTMLElement>('.lead-carousel__pos')!;
  const toggle = root.querySelector<HTMLElement>('[data-toggle]')!;
  const icon = toggle.querySelector('svg')!;
  const n = slides.length;
  const pad = (v: number) => String(v).padStart(2, '0');

  let index = 0;
  let userPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hovering = false;
  let focusWithin = false;
  let timer: number | undefined;

  const schedule = () => {
    window.clearTimeout(timer);
    timer = undefined;
    const stopped = userPaused || hovering || focusWithin;
    track.setAttribute('aria-live', stopped ? 'polite' : 'off');
    if (stopped) return;
    timer = window.setTimeout(() => go(index + 1), INTERVAL);
  };

  const go = (i: number) => {
    index = ((i % n) + n) % n;
    track.style.transform = `translateX(-${index * 100}%)`;
    slides.forEach((s, k) => s.toggleAttribute('inert', k !== index));
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === index)));
    pos.textContent = `${pad(index + 1)} / ${pad(n)}`;
    schedule();
  };

  const renderToggle = () => {
    toggle.setAttribute('aria-label', userPaused ? '자동 넘김 재생' : '자동 넘김 일시정지');
    icon.innerHTML = userPaused ? PLAY_ICON : PAUSE_ICON;
  };

  root.querySelector<HTMLElement>('.lead-carousel__controls')!.hidden = false;
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  root.querySelector('[data-prev]')!.addEventListener('click', () => go(index - 1));
  root.querySelector('[data-next]')!.addEventListener('click', () => go(index + 1));
  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    renderToggle();
    schedule();
  });

  root.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovering = true;
    schedule();
  });
  root.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovering = false;
    schedule();
  });
  root.addEventListener('focusin', () => {
    focusWithin = true;
    schedule();
  });
  root.addEventListener('focusout', (e) => {
    if (e.relatedTarget instanceof Node && root.contains(e.relatedTarget)) return;
    focusWithin = false;
    schedule();
  });

  renderToggle();
  schedule();
}
