// Redraws the ASCII contribution map inside README.md between the chakra markers.
// Usage: node scripts/chakra-map.mjs [--mock]
// In CI it needs GH_TOKEN (or GITHUB_TOKEN); without one, CI refuses to run
// so sample data can never overwrite the real map.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const README = resolve(ROOT, 'README.md');
const MAP_JSON = resolve(ROOT, 'docs', 'chakra.json');
const START = '<!-- chakra:start -->';
const END = '<!-- chakra:end -->';

const LOGIN = process.env.PROFILE_LOGIN || 'Sakshamcozykun';
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const FORCE_MOCK = process.argv.includes('--mock');
const IN_CI = Boolean(process.env.CI);

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAY_LABELS = { 1: 'Mon', 3: 'Wed', 5: 'Fri' };

// Contribution count -> glyph. Zero stays blank so active weeks carry the picture.
const LEVELS = [
  { max: 2, glyph: '.' },
  { max: 4, glyph: ':' },
  { max: 7, glyph: '+' },
  { max: 11, glyph: '*' },
  { max: 19, glyph: '#' },
  { max: Infinity, glyph: '@' },
];

function glyphFor(count) {
  if (count <= 0) return '  ';
  return LEVELS.find((level) => count <= level.max).glyph.repeat(2);
}

function utcDate(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function streakStats(days) {
  let longest = 0;
  let run = 0;
  for (const day of days) {
    run = day.contributionCount > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  // If today has no contributions yet, keep the streak that ends yesterday.
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].contributionCount === 0) i -= 1;
  for (; i >= 0 && days[i].contributionCount > 0; i -= 1) current += 1;

  const best = days.reduce(
    (top, day) => (day.contributionCount > top.contributionCount ? day : top),
    days[0] ?? { contributionCount: 0 },
  );

  return { current, longest, best: best.contributionCount };
}

function renderMap(weeks, { sample = false } = {}) {
  const days = weeks
    .flatMap((week) => week.contributionDays)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (days.length === 0) throw new Error('The contribution calendar returned no days.');

  const total = days.reduce((sum, day) => sum + day.contributionCount, 0);
  const activeDays = days.filter((day) => day.contributionCount > 0).length;
  const { current, longest, best } = streakStats(days);
  const lastDate = days.at(-1).date;

  // Column 0..4 are the weekday labels; week columns start at column 5 and are 2 chars wide.
  const LEFT = 5;
  const WIDTH = LEFT + weeks.length * 2;
  const header = Array(WIDTH).fill(' ');

  // Label a month above the week that contains its first day.
  for (let wi = 0; wi < weeks.length; wi += 1) {
    const firstOfMonth = weeks[wi].contributionDays.find((day) => utcDate(day.date).getUTCDate() === 1);
    if (!firstOfMonth) continue;
    const name = MONTHS[utcDate(firstOfMonth.date).getUTCMonth()];
    const x = LEFT + wi * 2;
    for (let k = 0; k < name.length && x + k < WIDTH; k += 1) header[x + k] = name[k];
  }

  const lines = [''.padEnd(LEFT) + header.slice(LEFT).join('').trimEnd()];

  for (let weekday = 0; weekday < 7; weekday += 1) {
    const label = (DAY_LABELS[weekday] || '').padEnd(LEFT);
    let row = '';
    for (const week of weeks) {
      const day = week.contributionDays.find((entry) => entry.weekday === weekday);
      row += day ? glyphFor(day.contributionCount) : '  ';
    }
    lines.push((label + row).trimEnd());
  }

  lines.push('');
  lines.push(
    `${total} contributions in the last year   longest streak ${longest}d   current streak ${current}d   best day ${best}`,
  );
  lines.push(
    `density  . : + * # @   ${sample ? 'sample data' : `through ${lastDate}`}`.trimEnd(),
  );

  return { text: lines.join('\n'), total, activeDays, current, longest, best, lastDate, sample };
}

function mockWeeks() {
  const end = new Date();
  const endIso = isoDate(end);
  const start = addDays(end, -364 - end.getUTCDay());
  const weeks = [];
  let seed = 42;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  let hot = 0;
  for (let date = start; isoDate(date) <= endIso; date = addDays(date, 1)) {
    if (date.getUTCDay() === 0 || weeks.length === 0) weeks.push({ contributionDays: [] });
    if (random() < 0.04) hot = 3 + Math.floor(random() * 7);
    const active = hot > 0 || random() < 0.1;
    if (hot > 0) hot -= 1;
    weeks.at(-1).contributionDays.push({
      date: isoDate(date),
      weekday: date.getUTCDay(),
      contributionCount: active ? 1 + Math.floor(random() * random() * 11) : 0,
    });
  }
  return weeks;
}

async function fetchLiveWeeks() {
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            weeks {
              contributionDays { date weekday contributionCount }
            }
          }
        }
      }
    }
  `;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'chakra-map',
    },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || body.errors) {
    throw new Error(`GitHub GraphQL failed (${res.status}): ${JSON.stringify(body?.errors || body)}`);
  }
  const weeks = body.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks) || weeks.length === 0) {
    throw new Error(`No contribution calendar returned for "${LOGIN}".`);
  }
  return weeks;
}

function updateReadme(block) {
  const readme = readFileSync(README, 'utf8');
  const start = readme.indexOf(START);
  const end = readme.indexOf(END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`README.md must contain ${START} before ${END}.`);
  }
  const next =
    readme.slice(0, start + START.length) +
    ['', '', '```text', block, '```', ''].join('\n') +
    readme.slice(end);
  if (next === readme) return false;
  writeFileSync(README, next);
  return true;
}

function updateMapJson(map) {
  const payload = {
    text: map.text,
    total: map.total,
    activeDays: map.activeDays,
    current: map.current,
    longest: map.longest,
    best: map.best,
    lastDate: map.lastDate,
    sample: map.sample,
  };
  const next = `${JSON.stringify(payload, null, 2)}\n`;
  if (existsSync(MAP_JSON) && readFileSync(MAP_JSON, 'utf8') === next) return false;
  mkdirSync(dirname(MAP_JSON), { recursive: true });
  writeFileSync(MAP_JSON, next);
  return true;
}

export { renderMap, mockWeeks, streakStats, glyphFor };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sample = FORCE_MOCK || !TOKEN;
  if (sample && IN_CI) {
    console.error('No GitHub token in CI; refusing to overwrite the real map with sample data.');
    process.exit(1);
  }
  const weeks = sample ? mockWeeks() : await fetchLiveWeeks();
  const map = renderMap(weeks, { sample });
  const changed = updateReadme(map.text);
  const jsonChanged = updateMapJson(map);
  console.log(
    `${changed ? 'updated README.md' : 'README.md is current'}; ` +
      `${jsonChanged ? 'updated docs/chakra.json' : 'docs/chakra.json is current'}: ` +
      `${map.total} contributions, ${map.activeDays} active days, longest ${map.longest}d, ` +
      `current ${map.current}d${sample ? ' (sample data)' : ''}`,
  );
}
