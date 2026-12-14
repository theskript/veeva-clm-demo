import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SLIDES, emailProblems, slideProblems } from '../src/checks.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PRESENTATION = 'LUM_EN_DEMO_2026';

export function build(outDir = join(root, 'dist'), base = root) {
  const email = readFileSync(join(base, 'email', 'approved-email.html'), 'utf8');
  const emailIssues = emailProblems(email);
  if (emailIssues.length) throw new Error(`email: ${emailIssues.join('; ')}`);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  for (const slide of SLIDES) {
    const source = join(base, 'presentation', slide);
    const html = readFileSync(join(source, 'index.html'), 'utf8');
    const problems = slideProblems(html);
    if (problems.length) throw new Error(`${slide}: ${problems.join('; ')}`);
    if (!existsSync(join(source, 'thumb.png'))) throw new Error(`${slide}: thumb.png is missing (run npm run thumbs)`);

    const stage = join(outDir, '.stage', slide);
    mkdirSync(stage, { recursive: true });
    writeFileSync(join(stage, 'index.html'), html.replaceAll('../shared/', 'shared/'));
    cpSync(join(source, 'thumb.png'), join(stage, 'thumb.png'));
    cpSync(join(base, 'presentation', 'shared'), join(stage, 'shared'), { recursive: true });
    execFileSync('zip', ['-r', '-X', '-q', join(outDir, `${PRESENTATION}_${slide}.zip`), '.'], { cwd: stage });
  }
  rmSync(join(outDir, '.stage'), { recursive: true, force: true });

  mkdirSync(join(outDir, 'email'), { recursive: true });
  writeFileSync(join(outDir, 'email', 'approved-email.html'), email);
  return SLIDES.map((slide) => `${PRESENTATION}_${slide}.zip`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of build()) console.log(`built ${name}`);
}
