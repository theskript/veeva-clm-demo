import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SLIDES, emailProblems, slideProblems } from '../src/checks.mjs';
import { build } from '../scripts/build.mjs';

const require = createRequire(import.meta.url);
const clm = require('../presentation/shared/clm.js');
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function fakeLibrary() {
  const calls = [];
  globalThis.com = { veeva: { clm: {
    gotoSlide: (key, presentation) => calls.push(['gotoSlide', key, presentation]),
    createRecord: (object, fields, callback) => { calls.push(['createRecord', object, fields]); callback?.(); },
  } } };
  return calls;
}

test('every key message has a folder and passes the slide checks', () => {
  assert.deepEqual(readdirSync(new URL('../presentation', import.meta.url)).filter((name) => name !== 'shared').sort(), [...SLIDES].sort());
  for (const slide of SLIDES) assert.deepEqual(slideProblems(read(`presentation/${slide}/index.html`)), [], slide);
});

test('the slide checks catch an external resource, a bad order and an unknown target', () => {
  const good = read('presentation/home/index.html');
  assert.ok(slideProblems(good.replace('../shared/styles.css', 'https://example.com/a.css')).some((p) => p.includes('external')));
  assert.ok(slideProblems(good.replace('shared/veeva-library.js', 'shared/other.js')).some((p) => p.includes('library')));
  assert.ok(slideProblems(good.replace('data-go="mechanism"', 'data-go="nowhere"')).some((p) => p.includes('unknown')));
});

test('go() asks the CLM library for the key message zip of the presentation', () => {
  const calls = fakeLibrary();
  assert.equal(clm.go('mechanism'), true);
  assert.deepEqual(calls, [['gotoSlide', 'LUM_EN_DEMO_2026_mechanism.zip', 'LUM_EN_DEMO_2026']]);
});

test('track() writes a clickstream record with the description', () => {
  const calls = fakeLibrary();
  assert.equal(clm.track('Go to safety'), true);
  assert.deepEqual(calls, [['createRecord', 'Call_Clickstream_vod__c', { Track_Element_Description_vod__c: 'Go to safety' }]]);
});

test('an unknown key message throws, and a missing library is tolerated', () => {
  fakeLibrary();
  assert.throws(() => clm.go('nowhere'), /Unknown slide/);
  delete globalThis.com;
  assert.equal(clm.go('home'), false);
  assert.equal(clm.track('x'), false);
});

test('the approved email has its tokens, an unsubscribe link and no script', () => {
  assert.deepEqual(emailProblems(read('email/approved-email.html')), []);
});

test('the email checks catch a missing unsubscribe link, a missing token and a script', () => {
  const good = read('email/approved-email.html');
  assert.ok(emailProblems(good.replace('{{unsubscribe_product_link}}', '#')).some((p) => p.includes('unsubscribe')));
  assert.ok(emailProblems(good.replace('{{customText}}', '')).some((p) => p.includes('customText')));
  assert.ok(emailProblems(good.replace('</body>', '<script>1</script></body>')).some((p) => p.includes('script')));
});

test('every remaining slide rule has a test that breaks it', () => {
  const good = read('presentation/home/index.html');
  assert.ok(slideProblems(good.replace('width=1024', 'width=device-width')).some((p) => p.includes('viewport')));
  assert.ok(slideProblems(good.replace(' data-slide="home"', '')).some((p) => p.includes('data-slide')));
  assert.ok(slideProblems(good.replace('</main>', '<img src="a.png"></main>')).some((p) => p.includes('alt')));
});

test('every remaining email rule has a test that breaks it', () => {
  const good = read('email/approved-email.html');
  assert.ok(emailProblems(good.replace('{{userName}}', '')).some((p) => p.includes('userName')));
  assert.ok(emailProblems(good.replace('{{insertEmailFragment}}', '')).some((p) => p.includes('insertEmailFragment')));
  assert.ok(emailProblems(good.replace('</head>', '<link rel="stylesheet" href="a.css"></head>')).some((p) => p.includes('stylesheet')));
  assert.ok(emailProblems(good.replaceAll('width="600"', 'width="700"')).some((p) => p.includes('600')));
  assert.ok(emailProblems(good.replace('</body>', '<img src="a.png"></body>')).some((p) => p.includes('alt')));
});

test('a failing email stops the build before any slide is zipped', () => {
  const base = mkdtempSync(join(tmpdir(), 'clm-base-'));
  cpSync(new URL('../presentation', import.meta.url), join(base, 'presentation'), { recursive: true });
  mkdirSync(join(base, 'email'));
  writeFileSync(join(base, 'email', 'approved-email.html'), read('email/approved-email.html').replace('{{unsubscribe_product_link}}', '#'));
  const out = mkdtempSync(join(tmpdir(), 'clm-out-'));
  assert.throws(() => build(out, base), /email/);
  assert.deepEqual(readdirSync(out), []);
});

test('the build writes one zip per key message with index.html at its root', () => {
  const out = mkdtempSync(join(tmpdir(), 'clm-demo-'));
  const zips = build(out);
  assert.equal(zips.length, SLIDES.length);
  for (const name of zips) {
    const listing = execFileSync('zipinfo', ['-1', join(out, name)], { encoding: 'utf8' }).split('\n').filter(Boolean);
    for (const required of ['index.html', 'thumb.png', 'shared/clm.js', 'shared/styles.css', 'shared/veeva-library.js']) assert.ok(listing.includes(required), `${name} lacks ${required}`);
    const html = execFileSync('unzip', ['-p', join(out, name), 'index.html'], { encoding: 'utf8' });
    assert.ok(!html.includes('../shared/'), `${name} still points outside the package`);
  }
});
