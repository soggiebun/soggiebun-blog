// 그래픽 카드는 하나라, 작업 폴더가 달라도 한 번에 하나만 찍게 막는다
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};

/** 잠그고, 푸는 함수를 돌려준다. 이미 찍는 중이면 누가 쓰는지 알리며 실패한다. */
export function lock(file = path.join(os.tmpdir(), 'portfolio-mockup.lock')) {
  const mine = JSON.stringify({ pid: process.pid, dir: process.cwd() });
  const take = () => fs.writeFileSync(file, mine, { flag: 'wx' });
  try {
    take();
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    let owner = {};
    try {
      owner = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      // 쓰다 만 잠금은 버린다
    }
    if (owner.pid && alive(owner.pid))
      throw new Error(`다른 곳에서 목업을 찍고 있어요(프로세스 ${owner.pid}, ${owner.dir}). 끝난 뒤에 다시 실행해 주세요`);
    fs.rmSync(file, { force: true });
    take();
  }
  const release = () => {
    process.off('exit', release);
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === mine) fs.rmSync(file, { force: true });
  };
  process.on('exit', release);
  return release;
}
