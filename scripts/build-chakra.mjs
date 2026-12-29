// Builds assets/chakra.svg: a 60-frame, ASCII-only terminal animation.
// The SVG is plain text + CSS keyframes (no script, no raster frames).
// Usage: node scripts/build-chakra.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../assets/chakra.svg');

const FPS = 12;
const TYPE_FRAMES = 8; // two characters per frame, ending on the full command
const SPIN_FRAMES = 36; // 3s, one full pattern cycle
const DISSOLVE_FRAMES = 6; // 0.5s
const IDLE_FRAMES = 11; // 0.92s
const TOTAL_FRAMES = TYPE_FRAMES + SPIN_FRAMES + DISSOLVE_FRAMES + IDLE_FRAMES;
const DURATION = TOTAL_FRAMES / FPS;

const CMD = './chakra --spin';
const STATIC_FRAME = TYPE_FRAMES + 18; // a full-orb frame used for reduced motion

const COLOR = {
  bg: '#0b0d14',
  ink: '#eef0f5',
  secondary: '#a3a9b8',
  muted: '#7a8296',
  accent: '#ff8a3d',
};

// Prompt + orb geometry. The card is 600 x 300 with a quiet 36px margin.
const GRID = {
  promptX: 36,
  promptY: 42,
  leafX: 486,
  leafY: [42, 64, 86],
  orbX: 300,
  orbY: 86,
  orbRows: 9,
  orbCols: 23,
  lineHeight: 22,
};

const SHADES = [' ', '.', ':', '-', '+', '*', '#', '@'];
const LEAF = [' .--.  ', '( @  )~', " `--'  "];

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

// A sphere drawn with a rotating three-arm spiral. Character density carries
// the light; the brightest arm turns orange as the pattern sweeps across.
function orbRows(phase) {
  const { orbRows: rows, orbCols: cols } = GRID;
  const out = [];
  const halfW = (cols - 1) / 2;
  const halfH = (rows - 1) / 2;

  for (let r = 0; r < rows; r++) {
    let line = '';
    for (let c = 0; c < cols; c++) {
      const u = (c - halfW) / halfW;
      const v = ((halfH - r) / halfH) / 1.12;
      const rr = u * u + v * v;
      let ch = ' ';

      if (rr <= 1) {
        const z = Math.sqrt(Math.max(0, 1 - rr));
        const x0 = u * Math.cos(phase) + z * Math.sin(phase);
        const z0 = -u * Math.sin(phase) + z * Math.cos(phase);
        const lon = Math.atan2(x0, z0);
        const lat = Math.asin(Math.max(-1, Math.min(1, v)));
        const wave = 0.5 + 0.5 * Math.sin(3 * lon + 4 * lat);
        const intensity = (0.3 + 0.7 * z) * (0.42 + 0.58 * wave);
        const index = Math.max(
          1,
          Math.min(SHADES.length - 1, Math.round(intensity * (SHADES.length - 1))),
        );
        ch = SHADES[index];
      }
      line += ch;
    }
    out.push(line);
  }
  return out;
}

function fillFor(ch) {
  if (ch === ' ' || ch === '.') return COLOR.muted;
  if (ch === ':' || ch === '-') return COLOR.secondary;
  if (ch === '+' || ch === '*') return COLOR.ink;
  return COLOR.accent;
}

function runs(text, fill) {
  return `<tspan fill="${fill}">${escapeXml(text)}</tspan>`;
}

function promptMarkup(typed) {
  const command = CMD.slice(0, typed);
  return [
    '<text x="36" y="42" xml:space="preserve" font-size="16">',
    runs('saksham@github', COLOR.secondary),
    runs(':', COLOR.muted),
    runs('~', COLOR.ink),
    runs('$ ', COLOR.accent),
    command ? runs(command, COLOR.ink) : '',
    runs('_', COLOR.accent),
    '</text>',
  ].join('');
}

function orbMarkup(rows) {
  return rows
    .map((row, r) => {
      if (!row.trim()) return '';
      // Split a row into colour runs so each character keeps its shade.
      let spans = '';
      let start = 0;
      for (let c = 1; c <= row.length; c++) {
        if (c === row.length || fillFor(row[c]) !== fillFor(row[start])) {
          spans += runs(row.slice(start, c), fillFor(row[start]));
          start = c;
        }
      }
      const y = GRID.orbY + r * GRID.lineHeight;
      return `<text x="${GRID.orbX}" y="${y}" text-anchor="middle" xml:space="preserve" font-size="16">${spans}</text>`;
    })
    .join('');
}

function leafMarkup() {
  return [
    `<g fill="${COLOR.accent}" opacity="0.88" font-size="16">`,
    ...LEAF.map(
      (line, i) =>
        `<text x="${GRID.leafX}" y="${GRID.leafY[i]}" xml:space="preserve">${escapeXml(line)}</text>`,
    ),
    '</g>',
  ].join('');
}

function hash01(r, c) {
  return (((r + 1) * 73856093) ^ ((c + 1) * 19349663)) % 1000 / 1000;
}

function buildFrames() {
  const frames = [];

  // 1. Type the command, two characters per frame.
  for (let i = 0; i < TYPE_FRAMES; i++) {
    frames.push({ typed: Math.min(CMD.length, (i + 1) * 2), orb: null });
  }

  // 2. Command complete; the chakra orb spins for three seconds.
  const sweep = (Math.PI * 2) / 3; // the three-arm pattern repeats after 120 degrees
  for (let k = 0; k < SPIN_FRAMES; k++) {
    frames.push({
      typed: CMD.length,
      orb: orbRows((k * sweep) / SPIN_FRAMES),
    });
  }

  // 3. The orb breaks up into characters.
  const lastOrb = orbRows((sweep * (SPIN_FRAMES - 1)) / SPIN_FRAMES);
  for (let k = 0; k < DISSOLVE_FRAMES; k++) {
    const keep = 1 - (k + 1) / DISSOLVE_FRAMES;
    frames.push({
      typed: CMD.length,
      orb: lastOrb.map((row, r) =>
        [...row]
          .map((ch, c) => (ch !== ' ' && hash01(r, c) > keep ? ' ' : ch))
          .join(''),
      ),
    });
  }

  // 4. Quiet prompt before the loop restarts.
  for (let k = 0; k < IDLE_FRAMES; k++) {
    frames.push({ typed: CMD.length, orb: null });
  }

  return frames;
}

function pct(n) {
  return `${Number(n.toFixed(3))}%`;
}

function buildCss() {
  const boundaries = Array.from({ length: TOTAL_FRAMES + 1 }, (_, i) =>
    i === TOTAL_FRAMES ? 100 : Math.round((i * 100000) / TOTAL_FRAMES) / 1000,
  );

  const keyframes = boundaries.slice(0, TOTAL_FRAMES).map((start, i) => {
    const end = boundaries[i + 1];
    if (i === 0) {
      return `@keyframes k0{0%,${pct(end - 0.001)}{opacity:1}${pct(end)},100%{opacity:0}}`;
    }
    if (i === TOTAL_FRAMES - 1) {
      return `@keyframes k${i}{0%,${pct(start - 0.001)}{opacity:0}${pct(start)},100%{opacity:1}}`;
    }
    return `@keyframes k${i}{0%,${pct(start - 0.001)}{opacity:0}${pct(start)},${pct(end - 0.001)}{opacity:1}${pct(end)},100%{opacity:0}}`;
  });

  const rules = boundaries.slice(0, TOTAL_FRAMES).map(
    (_, i) => `.f${i}{animation:k${i} ${DURATION}s linear infinite}`,
  );

  return [
    '.d{opacity:0}',
    `#f${STATIC_FRAME}{opacity:1}`,
    ...rules,
    ...keyframes,
    '@media (prefers-reduced-motion: reduce){.d{animation:none!important}}',
  ].join('\n');
}

function buildSvg() {
  const frames = buildFrames();
  if (frames.length !== TOTAL_FRAMES) {
    throw new Error(`Expected ${TOTAL_FRAMES} frames, got ${frames.length}`);
  }

  const groups = frames.map((frame, i) => {
    const content = promptMarkup(frame.typed) + (frame.orb ? orbMarkup(frame.orb) : '');
    return `<g id="f${i}" class="d f${i}">${content}</g>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300" role="img" aria-labelledby="title desc" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace" font-weight="500">
<title id="title">chakra --spin</title>
<desc id="desc">An ASCII terminal prompt runs ./chakra --spin. A sphere made of characters rotates as a chakra swirl, then breaks back into characters. A small orange leaf spiral sits in the corner.</desc>
<style>
${buildCss()}
</style>
<rect x="0.5" y="0.5" width="599" height="299" rx="12" fill="${COLOR.bg}" stroke="${COLOR.ink}" stroke-opacity="0.08"/>
${leafMarkup()}
${groups.join('\n')}
</svg>
`;
}

const svg = buildSvg();
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg);
console.log(`wrote ${OUT} (${TOTAL_FRAMES} frames, ${(svg.length / 1024).toFixed(1)} KB)`);
