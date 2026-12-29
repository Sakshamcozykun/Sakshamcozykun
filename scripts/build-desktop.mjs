// Builds the Red Hat 9 / GNOME 2 "Shrike" desktop illustration used at the
// top of the profile README and the matching wallpaper for the live desktop.
// Usage: node scripts/build-desktop.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = resolve(ROOT, 'assets');
const DOCS = resolve(ROOT, 'docs');
const MAP_DATA = resolve(DOCS, 'chakra.json');

const UI = "Tahoma, Verdana, 'DejaVu Sans', sans-serif";
const MONO = "Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'Courier New', monospace";

const snapshot = existsSync(MAP_DATA) ? JSON.parse(readFileSync(MAP_DATA, 'utf8')) : null;
const contributions = snapshot?.total ?? 508;
const longest = snapshot?.longest ?? 10;

const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const wallpaperDefs = `
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#155b88"/>
      <stop offset="0.46" stop-color="#0a3a5e"/>
      <stop offset="1" stop-color="#03182c"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.8" cy="0.18" r="0.62">
      <stop offset="0" stop-color="#6ac9ee" stop-opacity="0.42"/>
      <stop offset="0.55" stop-color="#2478a8" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#03182c" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ribA" x1="0" y1="0" x2="1" y2="0.6">
      <stop offset="0" stop-color="#6fd1f2" stop-opacity="0.38"/>
      <stop offset="0.55" stop-color="#2b82b8" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#0b3d63" stop-opacity="0.06"/>
    </linearGradient>
    <linearGradient id="ribB" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#0a2f4f" stop-opacity="0.05"/>
      <stop offset="0.5" stop-color="#1e77ad" stop-opacity="0.3"/>
      <stop offset="1" stop-color="#78d3f1" stop-opacity="0.2"/>
    </linearGradient>
    <linearGradient id="ribC" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffb15c" stop-opacity="0.0"/>
      <stop offset="0.5" stop-color="#ff9d4d" stop-opacity="0.15"/>
      <stop offset="1" stop-color="#ffb15c" stop-opacity="0.0"/>
    </linearGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.8">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000811" stop-opacity="0.42"/>
    </radialGradient>`;

const wallpaper = `
  <g id="wallpaper">
    <rect width="960" height="600" fill="url(#wall)"/>
    <rect width="960" height="600" fill="url(#glow)"/>
    <path d="M-90 470 C 110 300 300 540 540 372 C 720 244 852 258 1050 336 L1050 600 L-90 600 Z" fill="url(#ribA)"/>
    <path d="M-70 128 C 140 60 270 240 500 142 C 710 52 846 26 1030 96 L1030 -20 L-70 -20 Z" fill="url(#ribB)"/>
    <path d="M-40 522 C 190 420 360 588 640 432 C 808 340 902 338 1020 378" fill="none" stroke="#86dbf5" stroke-opacity="0.3" stroke-width="1.8"/>
    <path d="M-40 548 C 200 456 390 612 670 470 C 820 392 910 380 1020 406" fill="none" stroke="#86dbf5" stroke-opacity="0.16" stroke-width="1.2"/>
    <path d="M-30 226 C 150 148 306 296 520 212 C 700 142 830 112 1020 170" fill="none" stroke="url(#ribC)" stroke-width="26" stroke-linecap="round"/>
    <path d="M30 92 C 180 40 300 150 470 98 C 640 46 780 34 950 66" fill="none" stroke="#a8e6fb" stroke-opacity="0.16" stroke-width="1.2"/>
    <ellipse cx="792" cy="176" rx="250" ry="150" fill="#ff9a4d" opacity="0.035" transform="rotate(-14 792 176)"/>
    <rect width="960" height="600" fill="url(#vignette)"/>
  </g>`;

const iconDefs = `
    <linearGradient id="titleActive" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7db8e6"/>
      <stop offset="0.12" stop-color="#4b92cc"/>
      <stop offset="0.5" stop-color="#2c6cab"/>
      <stop offset="0.86" stop-color="#1d4f88"/>
      <stop offset="1" stop-color="#173f70"/>
    </linearGradient>
    <linearGradient id="titleIdle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9c3cf"/>
      <stop offset="0.45" stop-color="#8b97a6"/>
      <stop offset="1" stop-color="#6d7989"/>
    </linearGradient>
    <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fbf9f4"/>
      <stop offset="0.2" stop-color="#ece8df"/>
      <stop offset="0.72" stop-color="#d8d3c9"/>
      <stop offset="1" stop-color="#c4beb3"/>
    </linearGradient>
    <linearGradient id="panelButton" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.48" stop-color="#eeeae2"/>
      <stop offset="0.52" stop-color="#ded9cf"/>
      <stop offset="1" stop-color="#cbc5ba"/>
    </linearGradient>
    <linearGradient id="taskPressed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#aba69c"/>
      <stop offset="0.2" stop-color="#c3beb4"/>
      <stop offset="0.6" stop-color="#d5d0c6"/>
      <stop offset="1" stop-color="#c8c2b8"/>
    </linearGradient>
    <linearGradient id="btnGlass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.5" stop-color="#dfe6ee"/>
      <stop offset="1" stop-color="#b2c0ce"/>
    </linearGradient>
    <linearGradient id="btnClose" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe9e3"/>
      <stop offset="0.5" stop-color="#efb4a6"/>
      <stop offset="1" stop-color="#c97463"/>
    </linearGradient>
    <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#57b6e6"/>
      <stop offset="1" stop-color="#0f3f6a"/>
    </linearGradient>
    <linearGradient id="folderFront" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6fb4e8"/>
      <stop offset="0.45" stop-color="#3c84c4"/>
      <stop offset="1" stop-color="#245f9c"/>
    </linearGradient>
    <linearGradient id="folderBack" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2867a2"/>
      <stop offset="1" stop-color="#194b7d"/>
    </linearGradient>
    <linearGradient id="hatCrown" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#f05a45"/>
      <stop offset="0.5" stop-color="#c92d23"/>
      <stop offset="1" stop-color="#8e1813"/>
    </linearGradient>
    <linearGradient id="hatBrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c83025"/>
      <stop offset="1" stop-color="#7c120e"/>
    </linearGradient>
    <linearGradient id="bin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#e3e9ee"/>
      <stop offset="0.45" stop-color="#b7c2cd"/>
      <stop offset="1" stop-color="#7f8c99"/>
    </linearGradient>
    <filter id="winShadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#01101e" flood-opacity="0.48"/>
    </filter>
    <filter id="iconShadow" x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#00101e" flood-opacity="0.5"/>
    </filter>`;

const hat = (x, y, scale) => `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="1" cy="10" rx="22" ry="6.5" fill="#4d0c09" opacity="0.35"/>
    <ellipse cx="0" cy="7" rx="21" ry="6.5" fill="url(#hatBrim)"/>
    <path d="M-13 6 C -15 -4 -11 -15 0 -20 C 11 -15 15 -4 13 6 C 8 10 -8 10 -13 6 Z" fill="url(#hatCrown)"/>
    <path d="M-12.5 3.5 C -6 7.2 6 7.2 12.5 3.5 L 13 6.5 C 7 10 -7 10 -13 6.5 Z" fill="#7a130f"/>
    <path d="M-7 -12 C -4 -16 0 -17.5 3 -18" fill="none" stroke="#ffb09f" stroke-opacity="0.5" stroke-width="1.6" stroke-linecap="round"/>
  </g>`;

function iconComputer(x, y) {
  return `
  <g transform="translate(${x} ${y})" filter="url(#iconShadow)">
    <rect x="4" y="5" width="40" height="28" rx="3" fill="#c8d1da" stroke="#3e4d5b" stroke-width="1.4"/>
    <rect x="8" y="9" width="32" height="19" rx="1.2" fill="url(#screen)"/>
    <path d="M10 23 C 17 15 22 22 29 14 C 32 11 36 11 39 13 L 39 27 L 10 27 Z" fill="#8ed6f4" opacity="0.25"/>
    <rect x="19" y="33" width="10" height="5" fill="#8f9ca9"/>
    <rect x="11" y="38" width="26" height="4.5" rx="2" fill="#b7c2cc" stroke="#50606f" stroke-width="1"/>
    <circle cx="34" cy="40.2" r="1" fill="#4ade80"/>
  </g>`;
}

function iconHome(x, y) {
  return `
  <g transform="translate(${x} ${y})" filter="url(#iconShadow)">
    <rect x="11" y="21" width="27" height="20" fill="#f2e0bb" stroke="#6a5638" stroke-width="1.3"/>
    <path d="M24 6 L 45 23 L 3 23 Z" fill="#c23b2f" stroke="#701c16" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M24 9 L 39 21.5 L 9 21.5 Z" fill="#e05a45" opacity="0.55"/>
    <rect x="31" y="9" width="5" height="9" fill="#9a6b4a" stroke="#6a5638" stroke-width="1"/>
    <rect x="19.5" y="28" width="9" height="13" fill="#2e6fa8" stroke="#173f63" stroke-width="1.2"/>
    <circle cx="26.3" cy="35" r="0.9" fill="#ffe6a3"/>
    <rect x="31" y="28" width="5.5" height="6" fill="#8bd0f0" stroke="#3c6f92" stroke-width="1"/>
  </g>`;
}

function folder(x, y, scale = 1) {
  return `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M5 12 C 5 9.8 6.8 8 9 8 L 19 8 L 23 12 L 39 12 C 41.2 12 43 13.8 43 16 L 43 36 C 43 38.2 41.2 40 39 40 L 9 40 C 6.8 40 5 38.2 5 36 Z" fill="url(#folderBack)" stroke="#12395f" stroke-width="1.3"/>
    <rect x="14" y="13" width="21" height="14" rx="1" fill="#f8f4e8" stroke="#b7ad98" stroke-width="1"/>
    <path d="M17 18 H 31 M 17 22 H 28" stroke="#9a927f" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M5 17 L 43 17 L 43 36 C 43 38.2 41.2 40 39 40 L 9 40 C 6.8 40 5 38.2 5 36 Z" fill="url(#folderFront)" stroke="#12395f" stroke-width="1.3"/>
    <path d="M8 19.5 L 40 19.5" stroke="#b9e0fb" stroke-opacity="0.55" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M8 37.5 L 40 37.5" stroke="#10385f" stroke-opacity="0.35" stroke-width="1.5"/>
  </g>`;
}

function iconProjects(x, y) {
  return `<g filter="url(#iconShadow)">${folder(x, y)}</g>`;
}

function iconTerminal(x, y) {
  return `
  <g transform="translate(${x} ${y})" filter="url(#iconShadow)">
    <rect x="4" y="7" width="40" height="33" rx="3" fill="#dfe4e9" stroke="#374552" stroke-width="1.4"/>
    <path d="M4 10 C 4 8.3 5.3 7 7 7 L 41 7 C 42.7 7 44 8.3 44 10 L 44 16 L 4 16 Z" fill="url(#titleActive)"/>
    <rect x="7" y="18.5" width="34" height="18.5" rx="1" fill="#0f1b28"/>
    <text x="11" y="31.5" font-family="${MONO}" font-size="12" font-weight="700" fill="#f6f1e5">&gt;_</text>
    <rect x="28" y="24.5" width="5" height="8" fill="#ff8a3d"/>
  </g>`;
}

function iconMap(x, y) {
  const cells = [];
  const tones = ['#2f6fa8', '#4f93c9', '#f0a15a', '#3b7fb7', '#1f527f', '#f6c177', '#d9773f', '#5fa5d6'];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if ((r * 4 + c) % 5 === 3) continue;
      cells.push(
        `<rect x="${11 + c * 6.6}" y="${21 + r * 6.4}" width="5" height="4.8" rx="0.8" fill="${tones[(r * 3 + c * 2) % tones.length]}"/>`,
      );
    }
  }
  return `
  <g transform="translate(${x} ${y})" filter="url(#iconShadow)">
    <rect x="5" y="7" width="38" height="35" rx="3" fill="#f8f5ee" stroke="#415466" stroke-width="1.4"/>
    <path d="M5 10 C 5 8.3 6.3 7 8 7 L 40 7 C 41.7 7 43 8.3 43 10 L 43 17 L 5 17 Z" fill="url(#titleActive)"/>
    <circle cx="9.5" cy="12" r="1.1" fill="#f7f4ec" opacity="0.8"/>
    <text x="15" y="14.4" font-family="${UI}" font-size="5.4" font-weight="700" fill="#ffffff" letter-spacing="0.3">CONTRIBUTIONS</text>
    ${cells.join('')}
    <g transform="translate(32.5 31) rotate(-12)">
      <path d="M0 4 C -7 -1 -3 -8 2 -5 C 6 -2 2 3 -1 1" fill="none" stroke="#d9541e" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  </g>`;
}

function iconTrash(x, y) {
  return `
  <g transform="translate(${x} ${y})" filter="url(#iconShadow)">
    <path d="M14 16 L 34 16 L 31 42 L 17 42 Z" fill="url(#bin)" stroke="#46535f" stroke-width="1.4"/>
    <path d="M19 20 L 20 38 M 24 20 L 24 38 M 29 20 L 28 38" stroke="#6e7c89" stroke-opacity="0.65" stroke-width="1.2"/>
    <rect x="10.5" y="11" width="27" height="5.5" rx="2.2" fill="#c4ced7" stroke="#46535f" stroke-width="1.3"/>
    <path d="M19 11 L 19 7.5 C 19 6.4 19.9 5.5 21 5.5 L 27 5.5 C 28.1 5.5 29 6.4 29 7.5 L 29 11" fill="none" stroke="#46535f" stroke-width="1.5"/>
    <path d="M15 13.5 L 20 4 L 27 8 L 25 13.5 Z" fill="#fbf6ea" stroke="#b9ad96" stroke-width="1"/>
  </g>`;
}

const desktopIcons = [
  { label: 'Computer', x: 26, y: 16, art: iconComputer },
  { label: 'Home', x: 26, y: 92, art: iconHome },
  { label: 'Projects', x: 26, y: 168, art: iconProjects },
  { label: 'Terminal', x: 26, y: 244, art: iconTerminal },
  { label: 'Chakra Map', x: 26, y: 320, art: iconMap },
  { label: 'Trash', x: 26, y: 396, art: iconTrash },
]
  .map(
    ({ label, x, y, art }) => `
  <g>
    ${art(x, y)}
    <text x="${x + 24}" y="${y + 59}" text-anchor="middle" font-family="${UI}" font-size="11.2" font-weight="700" fill="#f4fbff" stroke="#052039" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round">${esc(label)}</text>
  </g>`,
  )
  .join('');

const orb = [
  '        .:+*#*+:.        ',
  '     .+#@@@@@@@@#+.      ',
  '   :#@@@@#*++*#@@@@:     ',
  '  +@@@#:.  ..  .:#@@@+   ',
  '  *@@*:   .::.   :*@@*   ',
  '  +@@@#:.  ..  .:#@@@+   ',
  '   :#@@@@#*++*#@@@@:     ',
  '     .+#@@@@@@@@#+.      ',
  '        .:+*#*+:.        ',
];

function orbRow(line, baseline) {
  // Colour the dense ring hot orange and the inner sparkle amber.
  const hot = line.replace(/ /g, '&#160;');
  const inner = line.includes('.::.') || line.includes('..');
  return `<text x="296" y="${baseline}" font-family="${MONO}" font-size="14" font-weight="700" fill="${inner ? '#ea580c' : '#c2410c'}" xml:space="preserve">${hot}</text>`;
}

const terminalRows = [
  `<text x="278" y="100" font-family="${MONO}" font-size="13.4" fill="#1b2531"><tspan fill="#1f5f99" font-weight="700">saksham@shrike:~$</tspan> ./chakra --whoami</text>`,
  `<text x="278" y="119" font-family="${MONO}" font-size="13.4" fill="#1b2531">Saksham Gupta · CSE @ JIIT Noida · designer + developer</text>`,
  `<text x="278" y="157" font-family="${MONO}" font-size="13.4" fill="#1b2531"><tspan fill="#1f5f99" font-weight="700">saksham@shrike:~$</tspan> ls projects/</text>`,
  `<text x="278" y="176" font-family="${MONO}" font-size="13.4" fill="#1b2531">classroom-bulk-downloader/  kamui/      sharesplit/</text>`,
  `<text x="278" y="195" font-family="${MONO}" font-size="13.4" fill="#1b2531">lan-transfer-buddy/         goimg/      rootquest/</text>`,
  `<text x="278" y="233" font-family="${MONO}" font-size="13.4" fill="#1b2531"><tspan fill="#1f5f99" font-weight="700">saksham@shrike:~$</tspan> ./chakra --spin</text>`,
  ...orb.map((line, i) => orbRow(line, 252 + i * 19)),
  `<text x="278" y="423" font-family="${MONO}" font-size="13.4" fill="#1b2531"><tspan fill="#1f5f99" font-weight="700">saksham@shrike:~$</tspan> <tspan class="cursor" fill="#1b2531">█</tspan></text>`,
  `<text x="532" y="266" font-family="${MONO}" font-size="12.6" font-weight="700" fill="#b43a10">chakra/9.1</text>`,
  `<text x="532" y="287" font-family="${MONO}" font-size="12.4" fill="#1b2531"><tspan fill="#6b7785">repos  </tspan>06 shipped</text>`,
  `<text x="532" y="305" font-family="${MONO}" font-size="12.4" fill="#1b2531"><tspan fill="#6b7785">contrib</tspan> ${String(contributions).padStart(2, '0')} this year</text>`,
  `<text x="532" y="323" font-family="${MONO}" font-size="12.4" fill="#1b2531"><tspan fill="#6b7785">streak </tspan>${longest}d longest</text>`,
  `<text x="532" y="341" font-family="${MONO}" font-size="12.4" fill="#1b2531"><tspan fill="#6b7785">stack  </tspan>go · ts · c#</text>`,
  `<text x="532" y="359" font-family="${MONO}" font-size="12.4" fill="#1b2531"><tspan fill="#6b7785">mode   </tspan>sage</text>`,
].join('\n    ');

const windowButtons = (right, y, closeTone = true) => {
  const cx = [right - 44, right - 25, right - 6];
  return `
    <g>
      <circle cx="${cx[0]}" cy="${y}" r="7" fill="url(#btnGlass)" stroke="#163d6b" stroke-width="1"/>
      <rect x="${cx[0] - 3.2}" y="${y + 1.2}" width="6.4" height="1.6" fill="#23425f"/>
      <circle cx="${cx[1]}" cy="${y}" r="7" fill="url(#btnGlass)" stroke="#163d6b" stroke-width="1"/>
      <rect x="${cx[1] - 2.9}" y="${y - 2.9}" width="5.8" height="5.8" fill="none" stroke="#23425f" stroke-width="1.4"/>
      <circle cx="${cx[2]}" cy="${y}" r="7" fill="url(#${closeTone ? 'btnClose' : 'btnGlass'})" stroke="#163d6b" stroke-width="1"/>
      <path d="M${cx[2] - 2.5} ${y - 2.5} L${cx[2] + 2.5} ${y + 2.5} M${cx[2] + 2.5} ${y - 2.5} L${cx[2] - 2.5} ${y + 2.5}" stroke="#4f1c14" stroke-width="1.5" stroke-linecap="round"/>
    </g>`;
};

const PW = { x: 86, y: 112, w: 332, h: 382, side: 126 };
const projectsWindow = `
  <g filter="url(#winShadow)">
    <rect x="${PW.x}" y="${PW.y}" width="${PW.w}" height="${PW.h}" rx="6" fill="#f6f4ee" stroke="#4e6176" stroke-width="1.2"/>
    <path d="M${PW.x} ${PW.y + 6} C ${PW.x} ${PW.y + 2.7} ${PW.x + 2.7} ${PW.y} ${PW.x + 6} ${PW.y} L ${PW.x + PW.w - 6} ${PW.y} C ${PW.x + PW.w - 2.7} ${PW.y} ${PW.x + PW.w} ${PW.y + 2.7} ${PW.x + PW.w} ${PW.y + 6} L ${PW.x + PW.w} ${PW.y + 28} L ${PW.x} ${PW.y + 28} Z" fill="url(#titleIdle)"/>
    <rect x="${PW.x}" y="${PW.y + 28}" width="${PW.w}" height="20" fill="#efede7"/>
    <line x1="${PW.x}" y1="${PW.y + 48}" x2="${PW.x + PW.w}" y2="${PW.y + 48}" stroke="#c7c3ba"/>
    <text x="${PW.x + 24}" y="${PW.y + 19}" font-family="${UI}" font-size="11.6" font-weight="700" fill="#ffffff">Projects — File Manager</text>
    <g opacity="0.85">
      <circle cx="${PW.x + PW.w - 44}" cy="${PW.y + 14}" r="6.5" fill="#cfd6de" stroke="#53657a"/>
      <rect x="${PW.x + PW.w - 47}" y="${PW.y + 15}" width="6" height="1.4" fill="#46586c"/>
      <circle cx="${PW.x + PW.w - 26}" cy="${PW.y + 14}" r="6.5" fill="#cfd6de" stroke="#53657a"/>
      <rect x="${PW.x + PW.w - 28.8}" y="${PW.y + 11.2}" width="5.6" height="5.6" fill="none" stroke="#46586c" stroke-width="1.3"/>
      <circle cx="${PW.x + PW.w - 8}" cy="${PW.y + 14}" r="6.5" fill="#d8c5c1" stroke="#53657a"/>
    </g>
    <text x="${PW.x + 12}" y="${PW.y + 42}" font-family="${UI}" font-size="9.4" fill="#4f5b67">File   Edit   View   Go   Bookmarks   Help</text>
    <rect x="${PW.x}" y="${PW.y + 48}" width="${PW.side}" height="${PW.h - 48}" fill="#dfe6ee"/>
    <line x1="${PW.x + PW.side}" y1="${PW.y + 48}" x2="${PW.x + PW.side}" y2="${PW.y + PW.h}" stroke="#b2bdc8"/>
    <text x="${PW.x + 12}" y="${PW.y + 68}" font-family="${UI}" font-size="8.6" font-weight="700" fill="#667687" letter-spacing="0.6">PLACES</text>
    <g font-family="${UI}" font-size="10.8" fill="#33404d">
      <rect x="${PW.x + 6}" y="${PW.y + 78}" width="7" height="6" rx="1" fill="#c23b2f"/>
      <text x="${PW.x + 20}" y="${PW.y + 90}">Home</text>
      <rect x="${PW.x + 6}" y="${PW.y + 102}" width="${PW.side - 12}" height="22" rx="2" fill="#3c79b4"/>
      <path d="M${PW.x + 11} ${PW.y + 108} h 8 l 2.5 2 h 5 v 6 h -15.5 z" fill="#f3d37a"/>
      <text x="${PW.x + 32}" y="${PW.y + 117}" fill="#ffffff" font-weight="700">Projects</text>
      <rect x="${PW.x + 8}" y="${PW.y + 130}" width="10" height="10" rx="5" fill="#4b5561"/>
      <text x="${PW.x + 24}" y="${PW.y + 140}">GitHub</text>
      <rect x="${PW.x + 8}" y="${PW.y + 156}" width="10" height="10" rx="5" fill="#7f8b97"/>
      <text x="${PW.x + 24}" y="${PW.y + 166}">Trash</text>
    </g>
    <rect x="${PW.x + PW.side}" y="${PW.y + 48}" width="${PW.w - PW.side}" height="26" fill="#f4f2ec"/>
    <line x1="${PW.x + PW.side}" y1="${PW.y + 74}" x2="${PW.x + PW.w}" y2="${PW.y + 74}" stroke="#d6d2c8"/>
    <rect x="${PW.x + PW.side}" y="${PW.y + 74}" width="${PW.w - PW.side}" height="${PW.h - 74}" fill="#fbfaf7"/>
    ${folder(PW.x + 130, PW.y + 88, 0.8)}
    <text x="${PW.x + 149}" y="${PW.y + 139}" text-anchor="middle" font-family="${UI}" font-size="8.8" fill="#3a4652">kamui</text>
    ${folder(PW.x + 130, PW.y + 146, 0.8)}
    <text x="${PW.x + 149}" y="${PW.y + 197}" text-anchor="middle" font-family="${UI}" font-size="8.8" fill="#3a4652">goimg</text>
    ${folder(PW.x + 130, PW.y + 204, 0.8)}
  </g>`;

const terminalWindow = `
  <g filter="url(#winShadow)">
    <rect x="258" y="46" width="660" height="412" rx="6" fill="#fbfaf5" stroke="#1b4a7c" stroke-width="1.3"/>
    <path d="M258 52 C 258 48.7 260.7 46 264 46 L 912 46 C 915.3 46 918 48.7 918 52 L 918 74 L 258 74 Z" fill="url(#titleActive)"/>
    <line x1="259" y1="74.6" x2="917" y2="74.6" stroke="#143a65" stroke-width="1.2"/>
    <path d="M262 51 L 914 51" stroke="#b9dcf5" stroke-opacity="0.5" stroke-width="1"/>
    <g transform="translate(269 54) scale(0.4)">
      <rect x="0" y="0" width="44" height="44" rx="5" fill="#f5f2ea"/>
      <path d="M2 8 C 2 3 5 1 9 1 L 35 1 C 39 1 42 3 42 8 L 42 17 L 2 17 Z" fill="#2f6fab"/>
      <rect x="6" y="21" width="32" height="17" fill="#102033"/>
      <text x="11" y="34" font-family="${MONO}" font-size="12" font-weight="700" fill="#f6f1e5">&gt;_</text>
    </g>
    <text x="293" y="65" font-family="${UI}" font-size="12.2" font-weight="700" fill="#ffffff" stroke="#123a67" stroke-width="0.4" paint-order="stroke">saksham@shrike: ~</text>
    ${windowButtons(918, 60)}
    <rect x="259" y="75" width="658" height="382" fill="#fbfaf5" rx="0"/>
    <rect x="259" y="75" width="658" height="24" fill="#f4f1e8" opacity="0.55"/>
    <line x1="276" y1="88" x2="276" y2="448" stroke="#e4e0d4" stroke-width="1"/>
    ${terminalRows}
    <text x="888" y="441" text-anchor="end" font-family="${MONO}" font-size="11.4" font-weight="700" fill="#d9541e" opacity="0.85">( @ )~</text>
  </g>`;

const panel = `
  <g filter="url(#winShadow)">
    <rect x="0" y="556" width="960" height="44" fill="url(#panel)"/>
    <line x1="0" y1="556.5" x2="960" y2="556.5" stroke="#ffffff" stroke-opacity="0.9"/>
    <line x1="0" y1="557.5" x2="960" y2="557.5" stroke="#a39c91"/>
    <rect x="6" y="562" width="106" height="32" rx="3" fill="url(#panelButton)" stroke="#8d877d"/>
    <path d="M8 565 H 110" stroke="#ffffff" stroke-opacity="0.9"/>
    ${hat(22, 575, 0.52)}
    <text x="37" y="583" font-family="${UI}" font-size="11.2" font-weight="700" fill="#24272b">Main Menu</text>
    <line x1="120" y1="564" x2="120" y2="592" stroke="#b3ada3"/>
    <line x1="121" y1="564" x2="121" y2="592" stroke="#f8f5ef"/>
    ${quickIconTerminal(128, 567)}
    ${quickIconFolder(158, 567)}
    ${quickIconGlobe(188, 567)}
    <line x1="218" y1="564" x2="218" y2="592" stroke="#b3ada3"/>
    <line x1="219" y1="564" x2="219" y2="592" stroke="#f8f5ef"/>
    <g>
      <rect x="226" y="563" width="166" height="30" rx="3" fill="url(#taskPressed)" stroke="#7e786f"/>
      ${miniTerminal(234, 568)}
      <text x="256" y="582" font-family="${UI}" font-size="10.8" font-weight="700" fill="#22262b">saksham@shrike: ~</text>
    </g>
    <g>
      <rect x="398" y="563" width="98" height="30" rx="3" fill="url(#panelButton)" stroke="#99938a"/>
      ${miniFolder(406, 568)}
      <text x="426" y="582" font-family="${UI}" font-size="10.8" fill="#2b3036">Projects</text>
    </g>
    <line x1="678" y1="564" x2="678" y2="592" stroke="#b3ada3"/>
    <line x1="679" y1="564" x2="679" y2="592" stroke="#f8f5ef"/>
    <g>
      <rect x="692" y="565" width="48" height="26" rx="2" fill="#bfb9ae" stroke="#8e887e"/>
      <rect x="696" y="569" width="18" height="8" rx="1" fill="#3c79b4"/>
      <rect x="717" y="569" width="18" height="8" rx="1" fill="#dedad2"/>
      <rect x="696" y="579" width="18" height="8" rx="1" fill="#dedad2"/>
      <rect x="717" y="579" width="18" height="8" rx="1" fill="#dedad2"/>
    </g>
    <line x1="752" y1="564" x2="752" y2="592" stroke="#b3ada3"/>
    <line x1="753" y1="564" x2="753" y2="592" stroke="#f8f5ef"/>
    <g transform="translate(766 568)">
      <path d="M2 9 H 7 L 13 4 V 18 L 7 13 H 2 Z" fill="#4e5b68"/>
      <path d="M16 8 C 18 10 18 12 16 14" fill="none" stroke="#4e5b68" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M19 5.5 C 22.5 9 22.5 13 19 16.5" fill="none" stroke="#4e5b68" stroke-width="1.4" stroke-linecap="round"/>
    </g>
    <g transform="translate(792 568)">
      <rect x="1" y="3" width="8" height="14" rx="1.5" fill="#4e5b68"/>
      <rect x="3" y="5" width="4" height="3" fill="#9ed46a"/>
      <rect x="9.5" y="7" width="2" height="6" fill="#4e5b68"/>
    </g>
    <line x1="816" y1="564" x2="816" y2="592" stroke="#b3ada3"/>
    <line x1="817" y1="564" x2="817" y2="592" stroke="#f8f5ef"/>
    <text x="950" y="583" text-anchor="end" font-family="${UI}" font-size="11.2" font-weight="700" fill="#262a2f">Wed Dec 30, 3:42 PM</text>
  </g>`;

function quickIconTerminal(x, y) {
  return `<g transform="translate(${x} ${y})"><rect width="22" height="22" rx="2.5" fill="#2d6ca8" stroke="#173f68"/><rect x="3" y="5" width="16" height="11" rx="1" fill="#0d1a27"/><text x="6" y="13" font-family="${MONO}" font-size="7" font-weight="700" fill="#f8f4e9">&gt;_</text></g>`;
}
function quickIconFolder(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M2 6 L 8 6 L 10.5 8 H 20 V 19 H 2 Z" fill="#3a7fbf" stroke="#153d63"/><path d="M2 9 H 20 V 19 H 2 Z" fill="#5da2d8" stroke="#153d63"/></g>`;
}
function quickIconGlobe(x, y) {
  return `<g transform="translate(${x} ${y})"><circle cx="11" cy="11" r="9" fill="#3f8ccc" stroke="#173f68"/><ellipse cx="11" cy="11" rx="4" ry="9" fill="none" stroke="#cfe9fa" stroke-opacity="0.8"/><path d="M2 11 H 20 M 4 6.5 H 18 M 4 15.5 H 18" stroke="#cfe9fa" stroke-opacity="0.75" fill="none"/></g>`;
}
function miniTerminal(x, y) {
  return `<g transform="translate(${x} ${y})"><rect width="18" height="18" rx="2" fill="#2867a2" stroke="#173f68"/><rect x="2.5" y="4" width="13" height="9" fill="#0d1a27"/><text x="4.8" y="10.8" font-family="${MONO}" font-size="5.6" font-weight="700" fill="#f8f4e9">&gt;_</text></g>`;
}
function miniFolder(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M1 4 L 6 4 L 8 6 H 16 V 15 H 1 Z" fill="#3a7fbf" stroke="#153d63"/><path d="M1 6.5 H 16 V 15 H 1 Z" fill="#5da2d8" stroke="#153d63"/></g>`;
}

const css = `
    .cursor { animation: cursor-blink 1.05s steps(1, end) infinite; }
    @keyframes cursor-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .cursor { animation: none; opacity: 1; } }`;

const desktopSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" role="img" aria-labelledby="desktopTitle desktopDesc">
  <title id="desktopTitle">Saksham's Linux desktop</title>
  <desc id="desktopDesc">A Red Hat 9 and GNOME 2 style desktop with a blue wallpaper, six desktop icons, a grey bottom panel and an open terminal. The terminal greets Saksham Gupta, lists six projects and spins an orange ASCII chakra orb. A tiny orange leaf spiral sits in the corner.</desc>
  <style>${css}
  </style>
  <defs>${wallpaperDefs}${iconDefs}
  </defs>
  ${wallpaper}
  ${desktopIcons}
  ${projectsWindow}
  ${terminalWindow}
  ${panel}
</svg>
`;

const wallpaperSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">
  <defs>${wallpaperDefs}
  </defs>
  ${wallpaper}
</svg>
`;

mkdirSync(ASSETS, { recursive: true });
mkdirSync(DOCS, { recursive: true });
writeFileSync(resolve(ASSETS, 'desktop.svg'), desktopSvg);
writeFileSync(resolve(DOCS, 'wallpaper.svg'), wallpaperSvg);
console.log(
  `wrote assets/desktop.svg (${(Buffer.byteLength(desktopSvg) / 1024).toFixed(1)} KB) and docs/wallpaper.svg`,
);
