// 목록과 소개 카드의 영상. 카드에 마우스를 올리거나 키보드 초점이 가면 처음부터 반복하고, 벗어나면 정지 화면으로 돌아간다.
// 터치와 "움직임 줄이기"에서는 정지 화면만 보인다. 영상의 첫 장면은 정지 화면과 같은 그림이다.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

function setup(video: HTMLVideoElement): void {
  const card = video.closest<HTMLElement>('article');
  if (!card) return;
  let hovered = false;
  let focused = false;

  const update = () => {
    if ((hovered || focused) && !calm.matches) {
      if (!video.paused) return;
      if (!video.hasAttribute('src')) video.src = video.dataset.hoverSrc!;
      video.play().catch(() => {}); // 받기 전에 벗어나면 거절된다. 정지 화면이 남는다.
    } else {
      video.pause();
      if (video.hasAttribute('src')) video.currentTime = 0;
    }
  };

  card.addEventListener('pointerenter', (e) => {
    hovered = e.pointerType !== 'touch';
    update();
  });
  card.addEventListener('pointerleave', () => {
    hovered = false;
    update();
  });
  card.addEventListener('focusin', (e) => {
    focused = (e.target as HTMLElement).matches(':focus-visible');
    update();
  });
  card.addEventListener('focusout', () => {
    focused = false;
    update();
  });
  video.addEventListener('error', () => {
    // 받지 못하면 정지 화면으로 되돌린다.
    video.removeAttribute('src');
    video.load();
  });
  calm.addEventListener('change', update);
  video.muted = true;
}

document.querySelectorAll<HTMLVideoElement>('video[data-hover-src]').forEach(setup);

export {}; // 다른 스크립트와 이름이 겹치지 않게 모듈로 둔다.
