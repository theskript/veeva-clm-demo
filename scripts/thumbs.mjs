import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SLIDES } from '../src/checks.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

for (const slide of SLIDES) {
  const target = join(root, 'presentation', slide, 'thumb.png');
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1024,768', `--screenshot=${target}`, `file://${join(root, 'presentation', slide, 'index.html')}`], { stdio: 'ignore' });
  console.log(`wrote ${slide}/thumb.png`);
}
