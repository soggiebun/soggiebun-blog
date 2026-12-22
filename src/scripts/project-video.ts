// 상세의 영상. 화면에 들어올 때 받아서 재생하고 벗어나면 멈춘다.
// 직접 멈춘 영상은 멈춘 채로 두고, "움직임 줄이기"에서는 정지 화면만 보인다.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

function setup(video: HTMLVideoElement): void {
  const button = video.nextElementSibling as HTMLButtonElement;
  let visible = false;
  let held = false; // 직접 멈췄거나 받지 못했다. 단추를 눌러야 다시 재생한다.

  const render = () => {
    button.hidden = calm.matches;
    button.toggleAttribute('data-playing', !video.paused);
    button.setAttribute('aria-label', video.paused ? '영상 재생' : '영상 멈춤');
  };

  const play = () => {
    if (!video.hasAttribute('src')) video.src = video.dataset.src!;
    // 재생이 막히거나 바로 멈추면 거절된다. 실제 상태대로 단추만 맞춘다.
    video.play().catch(render);
  };

  /** 영상을 비워 정지 화면으로 되돌린다. */
  const reset = () => {
    video.removeAttribute('src');
    video.load();
    render();
  };

  const update = () => {
    if (visible && !held && !calm.matches) play();
    else video.pause();
  };

  button.addEventListener('click', () => {
    held = !video.paused;
    if (held) video.pause();
    else play();
  });
  video.addEventListener('play', render);
  video.addEventListener('pause', render);
  video.addEventListener('error', () => {
    held = true;
    reset();
  });
  calm.addEventListener('change', () => {
    if (calm.matches) reset();
    else render();
    update();
  });
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    update();
  }).observe(video);

  video.muted = true; // 자동 재생 조건
  render();
}

document.querySelectorAll<HTMLVideoElement>('video[data-src]').forEach(setup);
