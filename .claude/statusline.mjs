import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

try {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, 'utf8')) ?? {};
  } catch {
    input = {};
  }

  const pct = input?.context_window?.used_percentage;
  const hasPct = typeof pct === 'number' && Number.isFinite(pct);
  const rounded = hasPct ? Math.round(pct) : null;
  const parts = [`ctx ${hasPct ? rounded : '--'}%`];

  const model = input?.model?.display_name;
  if (model) parts.push(String(model));

  try {
    const cwd = input?.workspace?.current_dir || process.cwd();
    const branch = execSync('git rev-parse --abbrev-ref HEAD', {
      cwd,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    if (branch) parts.push(branch);
  } catch {
    // 브랜치를 알 수 없으면 생략
  }

  const warn = hasPct && rounded >= 40 ? '⚠ ' : '';
  console.log(warn + parts.join(' · '));
} catch {
  console.log('ctx --%');
}
process.exit(0);
