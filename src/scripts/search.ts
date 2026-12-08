const dialog = document.getElementById('search-dialog') as HTMLDialogElement | null;
const mount = document.getElementById('search-mount');
const fallback = document.getElementById('search-fallback');

let opener: HTMLElement | null = null;
let loading: Promise<boolean> | null = null;
let ready = false;

declare global {
  interface Window {
    PagefindUI?: new (opts: Record<string, unknown>) => unknown;
  }
}

const assetLoads = new Map<string, Promise<void>>();

// 같은 주소는 한 번만 넣는다. 실패하면 다음 시도에서 새로 넣을 수 있게 비우고 요소도 치운다.
function loadAsset(tag: 'script' | 'link', url: string): Promise<void> {
  const cached = assetLoads.get(url);
  if (cached) return cached;
  const promise = new Promise<void>((resolve, reject) => {
    const el = document.createElement(tag);
    if (el instanceof HTMLScriptElement) el.src = url;
    else if (el instanceof HTMLLinkElement) {
      el.rel = 'stylesheet';
      el.href = url;
    }
    el.onload = () => resolve();
    el.onerror = () => {
      el.remove();
      assetLoads.delete(url);
      reject(new Error(url));
    };
    document.head.appendChild(el);
  });
  assetLoads.set(url, promise);
  return promise;
}

// 색인 번들은 빌드 산출물이라 처음 열 때만 불러온다. dev 서버에는 없으므로 실패해도 안내만 보인다.
function ensureUi(): Promise<boolean> {
  if (ready) return Promise.resolve(true);
  loading ??= (async () => {
    try {
      await Promise.all([
        loadAsset('link', '/pagefind/pagefind-ui.css'),
        loadAsset('script', '/pagefind/pagefind-ui.js'),
      ]);
      if (!window.PagefindUI || !mount) return false;
      new window.PagefindUI({
        element: mount,
        showSubResults: false,
        showImages: false,
        resetStyles: false,
        autofocus: true,
        translations: {
          placeholder: '제목·본문·주제에서 찾기',
          clear_search: '지우기',
          load_more: '결과 더 보기',
          zero_results: '[SEARCH_TERM]에 맞는 글이 없어요',
          many_results: '[SEARCH_TERM] 결과 [COUNT]개',
          one_result: '[SEARCH_TERM] 결과 [COUNT]개',
          searching: '[SEARCH_TERM] 찾는 중...',
          filters_label: '주제',
        },
      });
      ready = true;
      return true;
    } catch {
      loading = null;
      return false;
    }
  })();
  return loading;
}

function focusInput(): void {
  dialog?.querySelector<HTMLInputElement>('input')?.focus();
}

async function open(from: HTMLElement | null): Promise<void> {
  if (!dialog || dialog.open) return;
  opener = from;
  dialog.showModal();
  const ok = await ensureUi();
  if (fallback) fallback.hidden = ok;
  if (mount) mount.hidden = !ok;
  if (ok) focusInput();
}

if (dialog) {
  document.querySelectorAll<HTMLElement>('[data-search-open]').forEach((btn) => {
    btn.addEventListener('click', () => void open(btn));
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else void open(document.activeElement as HTMLElement | null);
    }
  });

  dialog.querySelector('[data-search-close]')?.addEventListener('click', () => dialog.close());

  // 배경(::backdrop) 클릭은 dialog 자신이 target이 된다.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    opener?.focus();
    opener = null;
  });
}
