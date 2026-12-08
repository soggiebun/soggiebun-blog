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
