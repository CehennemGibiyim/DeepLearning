// WCAG contrast checker (manual reference). Prints ratios for the key design
// pairs; exits 1 if any pair is below 4.5:1. Not part of CI.
// Usage: node scripts/contrast.mjs

const pairs = [
  ['body text (dark)', '#e8eaf0', '#0b0e14'],
  ['h1 heading (dark)', '#f1f1f5', '#0b0e14'],
  ['muted paragraph (dark)', '#9299a7', '#0b0e14'],
  ['section-heading muted (dark)', '#818897', '#11151c'],
  ['nav item inactive (dark)', '#9097a5', '#0e1118'],
  ['nav item active (dark)', '#b5a2ff', '#1d1b2a'],
  ['nav group label (dark)', '#8a93a5', '#0e1118'],
  ['primary button (white on #7254e8)', '#ffffff', '#7254e8'],
  ['primary button blue accent (#3a5cc4)', '#ffffff', '#3a5cc4'],
  ['primary button green accent (#1d7a5c)', '#ffffff', '#1d7a5c'],
  ['secondary button (dark)', '#c5c9d2', '#171b24'],
  ['chip text (dark)', '#a4aab5', '#131720'],
  ['toast (dark)', '#d5eadf', '#20251f'],
  ['offline badge pill (dark)', '#d5a76e', '#2a2219'],
  ['copy-button (dark)', '#b8c6ff', '#171b24'],
  ['eyebrow (dark)', '#9b85ed', '#0b0e14'],
  // light theme
  ['body text (light)', '#1d2434', '#eef1f7'],
  ['h1 heading (light)', '#171e2e', '#eef1f7'],
  ['p/small (light)', '#5c6779', '#ffffff'],
  ['card small (light)', '#5c6779', '#ffffff'],
  ['nav inactive (light)', '#4c576e', '#ffffff'],
  ['nav active (light)', '#5b3df0', '#e9e4ff'],
  ['button secondary (light)', '#3c4a63', '#f2f4fa'],
  ['copy-button (light)', '#3c4a63', '#f2f4fa'],
  ['chip (light)', '#4c576e', '#ffffff'],
  ['eyebrow (light)', '#5b3df0', '#eef1f7'],
  ['chip bold (light)', '#d9b274', '#2a231a'],
  ['toast (light)', '#1d2434', '#ffffff'],
  ['offline banner (light)', '#5c3d10', '#fdeeda'],
  ['offline banner b (light)', '#7a4a08', '#fdeeda'],
  ['low confidence (light)', '#7a4d00', '#fff3d6'],
  ['h3 (light)', '#171e2e', '#ffffff'],
  ['meta small inside panels (light)', '#5c6779', '#eef1f7'],
  ['nav hover (light)', '#171e2e', '#eef1fa'],
];

function lum(hex) {
  const m = hex.match(/^#?([0-9a-f]{6})$/i);
  if (!m) throw new Error('bad hex ' + hex);
  const n = parseInt(m[1], 16);
  const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const f = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function ratio(a, b) {
  const l1 = lum(a), l2 = lum(b);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

let fails = 0;
for (const [label, fg, bg] of pairs) {
  const r = ratio(fg, bg);
  const status = r >= 4.5 ? 'PASS' : r >= 3.0 ? 'WARN' : 'FAIL';
  if (r < 4.5) fails += 1;
  console.log(`${status.padEnd(5)} ${r.toFixed(2)}  ${label}  (${fg} on ${bg})`);
}
console.log(`\n${fails} pair(s) below 4.5:1`);
process.exitCode = fails ? 1 : 0;
