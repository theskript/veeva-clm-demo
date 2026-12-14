export const SLIDES = ['home', 'mechanism', 'evidence', 'safety'];
export const REQUIRED_EMAIL_TOKENS = ['{{userName}}', '{{customText}}', '{{insertEmailFragment}}'];

const imagesWithoutAlt = (html) => (html.match(/<img\b[^>]*>/gi) ?? []).filter((tag) => !/\salt="/.test(tag));

export function slideProblems(html, slides = SLIDES) {
  const problems = [];
  if (!/<meta[^>]+name="viewport"[^>]+width=1024/.test(html)) problems.push('no 1024 px viewport');
  if (!/<body[^>]+data-slide="[^"]+"/.test(html)) problems.push('no data-slide on body');
  if (/(?:src|href)="https?:\/\//i.test(html)) problems.push('external resource: a presentation must work offline');
  const library = html.indexOf('shared/veeva-library.js');
  const clm = html.indexOf('shared/clm.js');
  if (library === -1 || clm === -1 || library > clm) problems.push('the library script must load before clm.js');
  if (imagesWithoutAlt(html).length) problems.push('image without alt text');
  for (const match of html.matchAll(/data-go="([^"]+)"/g)) {
    if (!slides.includes(match[1])) problems.push(`navigation to unknown key message: ${match[1]}`);
  }
  return problems;
}

export function emailProblems(html) {
  const problems = [];
  for (const token of REQUIRED_EMAIL_TOKENS) {
    if (!html.includes(token)) problems.push(`missing token ${token}`);
  }
  if (!/href="\{\{unsubscribe_product_link\}\}"/.test(html)) problems.push('the unsubscribe link must use {{unsubscribe_product_link}}');
  if (/<script\b/i.test(html)) problems.push('script in an email');
  if (/<link\b[^>]*stylesheet/i.test(html)) problems.push('external stylesheet in an email');
  if (!/width="600"/.test(html)) problems.push('no 600 px content table');
  if (imagesWithoutAlt(html).length) problems.push('image without alt text');
  return problems;
}
