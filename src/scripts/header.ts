const COLLAPSE_AFTER = 140;
const THRESHOLD = 4;

const header = document.querySelector<HTMLElement>('header.site-header');
const button = document.querySelector<HTMLButtonElement>('button[aria-controls="topics-menu"]');
const menu = document.getElementById('topics-menu');

function isOpen(): boolean {
  return button?.getAttribute('aria-expanded') === 'true';
}

function setOpen(open: boolean): void {
  if (!button || !menu) return;
  button.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
  if (open) header?.classList.remove('is-collapsed');
}

if (button && menu) {
  button.addEventListener('click', () => setOpen(!isOpen()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!isOpen()) return;
    const target = e.target as Node;
    if (!menu.contains(target) && !button.contains(target)) setOpen(false);
  });
  menu.addEventListener('focusout', (e) => {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (isOpen() && next && !menu.contains(next) && !button.contains(next)) setOpen(false);
  });
}

// 좁은 화면에서 현재 메뉴 항목이 오른쪽에 가려지면 다 보일 만큼만 밀어 둔다.
function showCurrent(): void {
  const row = document.querySelector<HTMLElement>('.site-header__links-scroll');
  const current = row?.querySelector('[aria-current="page"]');
  if (!row || !current) return;
  const hidden = current.getBoundingClientRect().right - row.getBoundingClientRect().right;
  if (hidden > 0) row.scrollLeft += Math.ceil(hidden);
}
showCurrent();
// 글꼴이 늦게 오면 항목 폭이 달라진다.
document.fonts.ready.then(showCurrent);

let lastY = window.scrollY;
window.addEventListener(
  'scroll',
  () => {
    if (!header) return;
    const y = window.scrollY;
    const delta = y - lastY;
    if (y <= COLLAPSE_AFTER) {
      header.classList.remove('is-collapsed');
    } else if (delta > THRESHOLD && !isOpen()) {
      header.classList.add('is-collapsed');
    } else if (delta < -THRESHOLD) {
      header.classList.remove('is-collapsed');
    }
    lastY = y;
  },
  { passive: true },
);
