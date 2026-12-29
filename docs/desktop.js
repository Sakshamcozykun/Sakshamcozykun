/* Shrike Linux 9 — a tiny GNOME 2 / Red Hat 9 desktop that actually works. */
(() => {
  'use strict';

  const DATA = window.PROFILE_DATA;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value) =>
    String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const ico = (name, extra = '') =>
    `<svg class="ico ${extra}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)');

  const storage = {
    get(key) {
      try { return sessionStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { sessionStorage.setItem(key, value); } catch { /* private mode */ }
    },
  };

  const bootEl = $('#boot');
  const bootLog = $('#bootLog');
  const screenEl = $('#screen');
  const desktopEl = $('#desktop');
  const desktopIconsEl = $('#desktopIcons');
  const windowsLayer = $('#windows');
  const tasksEl = $('#tasks');
  const startMenu = $('#startMenu');
  const menuBtn = $('#menuBtn');
  const contextMenu = $('#contextMenu');
  const leafMark = $('#leafMark');
  const clockEl = $('#clock');

  const isCompact = () => window.innerWidth <= 760;
  const workSize = () => ({ w: desktopEl.clientWidth, h: desktopEl.clientHeight });

  // ------------------------------------------------------------- boot flow
  const BOOT_LINES = [
    ['shrike bios v1.09  (c) 2003', ''],
    ['Detecting IDE drives ... ', 'hda, hdc'],
    ['Mounting /home/saksham ... ', 'ok'],
    ['Starting chakra daemon ... ', 'ok'],
    ['Starting GNOME 2.2 (Metacity) ... ', 'ok'],
  ];
  let bootDone = false;
  let bootTimers = [];

  function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    bootTimers.forEach(clearTimeout);
    bootTimers = [];
    bootEl.classList.add('done');
    bootEl.setAttribute('aria-hidden', 'true');
    storage.set('shrike-booted', '1');
    startDesktop();
  }

  function runBoot({ force = false } = {}) {
    const params = new URLSearchParams(location.search);
    const skip = !force && (params.has('noboot') || storage.get('shrike-booted') || reducedMotion.matches);
    if (skip) {
      bootDone = true;
      bootEl.classList.add('done');
      bootEl.setAttribute('aria-hidden', 'true');
      startDesktop();
      return;
    }
    bootDone = false;
    bootTimers.forEach(clearTimeout);
    bootTimers = [];
    bootEl.classList.remove('done');
    bootEl.removeAttribute('aria-hidden');
    bootLog.textContent = '';
    const bar = $('.boot-bar span', bootEl);
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';
    BOOT_LINES.forEach(([label, result], index) => {
      bootTimers.push(
        setTimeout(() => {
          if (bootDone) return;
          const line = document.createElement('div');
          line.innerHTML = `${esc(label)}${result ? `<span class="ok">${esc(result)}</span>` : ''}`;
          bootLog.append(line);
        }, 90 + index * 260),
      );
    });
    const delay = reducedMotion.matches ? 250 : 1650;
    bootTimers.push(setTimeout(finishBoot, delay));
  }

  bootEl.addEventListener('click', finishBoot);
  window.addEventListener(
    'keydown',
    (event) => {
      if (!bootDone) {
        event.preventDefault();
        event.stopPropagation();
        finishBoot();
      }
    },
    true,
  );

  function startDesktop() {
    const params = new URLSearchParams(location.search);
    const requested = params.get('app');
    const work = workSize();

    if (requested && APP_META[requested]) {
      openApp(requested);
    } else if (isCompact()) {
      openApp('files');
    } else if (work.w >= 900 && work.h >= 560) {
      // Start with Files behind and Terminal in front, like the README picture.
      const filesW = Math.min(760, work.w - 40);
      const filesH = Math.min(480, work.h - 40);
      const termW = Math.min(660, work.w - 40);
      const termH = Math.min(430, work.h - 40);
      openApp('files', {
        rect: {
          left: clamp(Math.round(work.w * 0.15), 8, work.w - filesW - 8),
          top: clamp(Math.round(work.h * 0.12), 8, work.h - filesH - 8),
          w: filesW,
          h: filesH,
        },
      });
      openApp('terminal', {
        rect: {
          left: clamp(Math.round(work.w * 0.42), 8, work.w - termW - 8),
          top: clamp(Math.round(work.h * 0.09), 8, work.h - termH - 8),
          w: termW,
          h: termH,
        },
      });
    } else {
      openApp('terminal');
    }
    if (window.innerWidth > 760) focusWindow(state.active);
  }

  // ------------------------------------------------------------------ clock
  function updateClock() {
    const now = new Date();
    const day = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    clockEl.textContent = `${day}, ${time}`;
    clockEl.dateTime = now.toISOString();
    clockEl.title = now.toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'medium' });
  }
  updateClock();
  setInterval(updateClock, 15000);

  // -------------------------------------------------------------- app registry
  const APP_META = {
    terminal: { title: 'saksham@shrike: ~', icon: 'terminal', w: 660, h: 430, render: renderTerminal, init: initTerminal },
    files: { title: 'Projects — File Manager', icon: 'folder', w: 760, h: 480, render: renderFiles, init: initFiles },
    map: { title: 'Chakra Map — contributions', icon: 'map', w: 880, h: 540, render: renderMap, init: initMap },
    about: { title: 'About Saksham — Text Editor', icon: 'about', w: 600, h: 470, render: renderAbout },
    trash: { title: 'Trash', icon: 'trash', w: 430, h: 300, render: renderTrash },
  };

  const DESKTOP_ICONS = [
    { app: 'about', label: 'Computer', icon: 'computer' },
    { app: 'files', place: 'home', label: 'Home', icon: 'home' },
    { app: 'files', label: 'Projects', icon: 'folder' },
    { app: 'terminal', label: 'Terminal', icon: 'terminal' },
    { app: 'map', label: 'Chakra Map', icon: 'map' },
    { app: 'trash', label: 'Trash', icon: 'trash' },
  ];

  // ---------------------------------------------------------------- desktop icons
  desktopIconsEl.innerHTML = DESKTOP_ICONS.map(
    (item) =>
      `<button type="button" class="desk-icon" data-app="${item.app}"${item.place ? ` data-place="${item.place}"` : ''} aria-label="Open ${esc(item.label)}">${ico(item.icon)}<span>${esc(item.label)}</span></button>`,
  ).join('');

  function openIcon(button) {
    const place = button.dataset.place;
    openApp(button.dataset.app, place ? { place } : {});
  }

  function selectIcon(button) {
    $$('.desk-icon').forEach((el) => el.classList.toggle('selected', el === button));
  }

  $$('.desk-icon').forEach((button) => {
    button.addEventListener('click', (event) => {
      selectIcon(button);
      if (coarsePointer.matches || event.detail === 0) openIcon(button);
    });
    button.addEventListener('dblclick', () => openIcon(button));
  });

  desktopEl.addEventListener('pointerdown', (event) => {
    if (event.target === desktopEl) $$('.desk-icon').forEach((el) => el.classList.remove('selected'));
  });
  leafMark.addEventListener('click', () => openApp('trash'));

  // -------------------------------------------------------------- window manager
  const state = { windows: new Map(), z: 10, active: null, cascade: 0 };

  function createWindowEl(appId, meta) {
    const el = document.createElement('section');
    el.className = 'window inactive';
    el.dataset.app = appId;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', meta.title);
    el.tabIndex = -1;
    el.innerHTML = `
      <header class="titlebar">
        ${ico(meta.icon)}
        <span class="win-title">${esc(meta.title)}</span>
        <div class="win-controls">
          <button type="button" class="win-btn" data-act="minimize" title="Minimize" aria-label="Minimize">–</button>
          <button type="button" class="win-btn" data-act="maximize" title="Maximize" aria-label="Maximize">□</button>
          <button type="button" class="win-btn close" data-act="close" title="Close" aria-label="Close">×</button>
        </div>
      </header>
      <div class="window-body">${meta.render()}</div>`;
    return el;
  }

  function openApp(appId, opts = {}) {
    const meta = APP_META[appId];
    if (!meta) return null;
    closeMenus();

    const existing = state.windows.get(appId);
    if (existing) {
      if (opts.place && existing.controller && existing.controller.setPlace) existing.controller.setPlace(opts.place);
      existing.minimized = false;
      existing.el.hidden = false;
      focusWindow(appId);
      return existing;
    }

    const el = createWindowEl(appId, meta);
    const record = { id: appId, appId, meta, el, minimized: false, maximized: false, controller: null };
    state.windows.set(appId, record);
    windowsLayer.append(el);

    const work = workSize();
    const compact = isCompact();
    let rect;
    if (opts.rect) {
      rect = { ...opts.rect };
    } else if (compact) {
      rect = { left: 6, top: 6, w: work.w - 12, h: work.h - 12 };
    } else {
      const w = Math.min(meta.w, work.w - 24);
      const h = Math.min(meta.h, work.h - 24);
      const shift = (state.cascade % 4) * 22;
      state.cascade += 1;
      rect = {
        left: clamp(Math.round((work.w - w) / 2 - 30 + shift), 8, work.w - w - 8),
        top: clamp(Math.round((work.h - h) / 2 - 24 + shift), 8, work.h - h - 8),
        w,
        h,
      };
    }
    applyRect(el, rect);
    state.z += 1;
    el.style.zIndex = String(state.z);

    if (meta.init) record.controller = meta.init(el, record, opts) || {};
    wireWindow(record);
    focusWindow(appId);
    return record;
  }

  function applyRect(el, rect) {
    el.style.left = `${rect.left}px`;
    el.style.top = `${rect.top}px`;
    el.style.width = `${rect.w}px`;
    el.style.height = `${rect.h}px`;
  }

  function wireWindow(record) {
    const { el, id } = record;
    el.addEventListener('pointerdown', () => {
      if (state.active !== id) focusWindow(id);
    }, true);

    el.querySelector('.win-controls').addEventListener('click', (event) => {
      const button = event.target.closest('[data-act]');
      if (!button) return;
      event.stopPropagation();
      if (button.dataset.act === 'minimize') minimizeWindow(id);
      else if (button.dataset.act === 'maximize') toggleMaximize(id);
      else if (button.dataset.act === 'close') closeApp(id);
    });

    const bar = el.querySelector('.titlebar');
    let drag = null;
    bar.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('.win-controls')) return;
      if (isCompact() || record.maximized) return;
      const rect = el.getBoundingClientRect();
      const work = desktopEl.getBoundingClientRect();
      drag = {
        pointerId: event.pointerId,
        dx: event.clientX - rect.left,
        dy: event.clientY - rect.top,
        w: rect.width,
        workLeft: work.left,
        workTop: work.top,
      };
      focusWindow(id);
      try { bar.setPointerCapture(event.pointerId); } catch { /* noop */ }
      event.preventDefault();
    });
    bar.addEventListener('pointermove', (event) => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const work = workSize();
      const left = clamp(event.clientX - drag.dx - drag.workLeft, 0, Math.max(0, work.w - 80));
      const top = clamp(event.clientY - drag.dy - drag.workTop, 0, Math.max(0, work.h - 36));
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
    });
    const endDrag = (event) => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      drag = null;
      try { bar.releasePointerCapture(event.pointerId); } catch { /* noop */ }
    };
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);
    bar.addEventListener('dblclick', (event) => {
      if (event.target.closest('.win-controls')) return;
      if (!isCompact()) toggleMaximize(id);
    });
  }

  function focusWindow(id) {
    const record = state.windows.get(id);
    if (!record) return;
    if (record.minimized || record.el.hidden) {
      record.minimized = false;
      record.el.hidden = false;
    }
    state.z += 1;
    record.el.style.zIndex = String(state.z);
    state.active = id;
    state.windows.forEach((item, key) => item.el.classList.toggle('inactive', key !== id));
    renderTasks();
    if (record.controller && record.controller.onFocus) record.controller.onFocus();
  }

  function refreshActive() {
    const visible = Array.from(state.windows.values()).filter((item) => !item.minimized);
    if (visible.length === 0) {
      state.active = null;
      state.windows.forEach((item) => item.el.classList.add('inactive'));
      renderTasks();
      return;
    }
    visible.sort((a, b) => Number(a.el.style.zIndex || 0) - Number(b.el.style.zIndex || 0));
    focusWindow(visible[visible.length - 1].id);
  }

  function minimizeWindow(id) {
    const record = state.windows.get(id);
    if (!record) return;
    record.minimized = true;
    record.el.hidden = true;
    if (state.active === id) {
      refreshActive();
    } else {
      renderTasks();
    }
  }

  function toggleMaximize(id) {
    const record = state.windows.get(id);
    if (!record) return;
    record.maximized = !record.maximized;
    record.el.classList.toggle('maximized', record.maximized);
    const button = record.el.querySelector('[data-act="maximize"]');
    if (button) {
      button.title = record.maximized ? 'Restore' : 'Maximize';
      button.setAttribute('aria-label', button.title);
    }
    focusWindow(id);
  }

  function closeApp(id) {
    const record = state.windows.get(id);
    if (!record) return;
    record.el.remove();
    state.windows.delete(id);
    if (state.active === id) refreshActive();
    else renderTasks();
  }

  function renderTasks() {
    tasksEl.innerHTML = '';
    state.windows.forEach((record) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `task-btn${record.id === state.active ? ' active' : ''}${record.minimized ? ' minimized' : ''}`;
      button.title = record.meta.title;
      button.setAttribute('aria-label', `${record.minimized ? 'Restore' : 'Switch to'} ${record.meta.title}`);
      button.innerHTML = `${ico(record.meta.icon)}<span>${esc(record.meta.title)}</span>`;
      button.addEventListener('click', () => {
        if (record.minimized) {
          focusWindow(record.id);
        } else if (state.active === record.id) {
          minimizeWindow(record.id);
        } else {
          focusWindow(record.id);
        }
      });
      tasksEl.append(button);
    });
  }

  // ----------------------------------------------------------------- menus
  function closeMenus() {
    startMenu.hidden = true;
    contextMenu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleMenu(force) {
    const open = force !== undefined ? force : startMenu.hidden;
    contextMenu.hidden = true;
    startMenu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
  }

  menuBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu();
  });

  document.addEventListener('pointerdown', (event) => {
    if (!startMenu.hidden && !startMenu.contains(event.target) && !menuBtn.contains(event.target)) {
      toggleMenu(false);
    }
    if (!contextMenu.hidden && !contextMenu.contains(event.target)) contextMenu.hidden = true;
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!startMenu.hidden || !contextMenu.hidden) {
        toggleMenu(false);
        contextMenu.hidden = true;
        menuBtn.focus();
      }
    }
  });

  // Fill in external links in the start menu.
  $('#menuGithub').href = DATA.github;
  $('#menuLinkedin').href = DATA.linkedin;
  $('#menuEmail').href = `mailto:${DATA.email}`;

  $$('.menu-item[data-app], .quick-launch [data-app], .context-menu [data-app]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      openApp(button.dataset.app);
    });
  });
  $$('.menu-item[target="_blank"]').forEach((link) => link.addEventListener('click', () => toggleMenu(false)));

  function rebootDesktop() {
    closeMenus();
    state.windows.forEach((record) => record.el.remove());
    state.windows.clear();
    state.active = null;
    tasksEl.innerHTML = '';
    runBoot({ force: true });
  }
  $('#rebootBtn').addEventListener('click', rebootDesktop);
  $('#ctxReboot').addEventListener('click', rebootDesktop);

  desktopEl.addEventListener('contextmenu', (event) => {
    if (event.target.closest('.window, .desk-icon, .leaf-mark')) return;
    event.preventDefault();
    toggleMenu(false);
    contextMenu.hidden = false;
    const menuW = contextMenu.offsetWidth || 180;
    const menuH = contextMenu.offsetHeight || 150;
    contextMenu.style.left = `${clamp(event.clientX, 4, window.innerWidth - menuW - 4)}px`;
    contextMenu.style.top = `${clamp(event.clientY, 4, window.innerHeight - menuH - 4)}px`;
  });

  // Keep click events that start inside menus from reaching desktop handlers.
  startMenu.addEventListener('contextmenu', (event) => event.preventDefault());

  // Keep non-maximized windows inside the workspace when the viewport changes.
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (isCompact()) return;
      const work = workSize();
      state.windows.forEach((record) => {
        if (record.maximized) return;
        const el = record.el;
        const w = Math.min(parseFloat(el.style.width) || record.meta.w, work.w - 16);
        const h = Math.min(parseFloat(el.style.height) || record.meta.h, work.h - 16);
        const left = clamp(parseFloat(el.style.left) || 0, 0, Math.max(0, work.w - w));
        const top = clamp(parseFloat(el.style.top) || 0, 0, Math.max(0, work.h - h));
        applyRect(el, { left, top, w, h });
      });
    }, 120);
  });

  // ======================================================================
  //  Chakra map data
  // ======================================================================
  let mapCache = null;
  async function loadMapData() {
    if (mapCache) return mapCache;
    const res = await fetch(`chakra.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    mapCache = await res.json();
    return mapCache;
  }

  // ======================================================================
  //  Terminal
  // ======================================================================
  const FINAL_ORB = [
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
  const ORB_CHARS = ' .:+*#@';
  const TERM_COMMANDS = [
    'help', 'ls', 'repos', 'open', 'whoami', 'cat', 'neofetch', 'chakra', 'map',
    'projects', 'about', 'date', 'echo', 'uname', 'clear', 'pwd', 'sudo', 'exit', 'reboot', 'rm',
  ];

  function orbFrame(phase) {
    const W = 25;
    const H = 9;
    const rows = [];
    for (let r = 0; r < H; r += 1) {
      let line = '';
      for (let c = 0; c < W; c += 1) {
        const dx = (c - 12) / 10.3;
        const dy = (r - 4) / 4.15;
        const rr = Math.hypot(dx, dy);
        let v = -1;
        if (rr <= 1.04) {
          const a = Math.atan2(dy, dx);
          if (rr >= 0.82) {
            v = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(a * 4 + phase));
            if (v < 0.5) v = 0.5 + (v - 0.5) * 0.2;
          } else if (rr >= 0.55) {
            const w = 0.5 + 0.5 * Math.sin(a * 3 - phase * 1.6 + rr * 4);
            if (w > 0.48 && ((r + c + Math.round(phase)) % 2 === 0 || w > 0.72)) v = w;
          } else if (rr >= 0.26) {
            const w = 0.5 + 0.5 * Math.sin(a * 2 + phase + 1.1);
            if (w > 0.62) v = w * 0.8;
          } else {
            const w = 0.5 + 0.5 * Math.sin(phase * 2 + rr * 8);
            if (w > 0.55) v = w * 0.7;
          }
        }
        if (v >= 0) {
          const index = clamp(Math.round(v * 6), 1, 6);
          line += ORB_CHARS[index];
        } else {
          line += ' ';
        }
      }
      rows.push(line.replace(/\s+$/, ''));
    }
    return rows.join('\n');
  }

  const TUX = [
    String.raw`        .--.        `,
    String.raw`       |o_o |       `,
    String.raw`       |:_/ |       `,
    String.raw`      //   \ \      `,
    String.raw`     (|     | )     `,
    String.raw`    /'\_   _/'\     `,
    String.raw`    \___)=(___/     `,
  ].join('\n');

  function findRepo(name) {
    const needle = String(name || '').toLowerCase();
    if (!needle) return null;
    return (
      DATA.repos.find((repo) => repo.id === needle) ||
      DATA.repos.find(
        (repo) =>
          repo.short.toLowerCase() === needle ||
          repo.name.toLowerCase() === needle ||
          repo.title.toLowerCase() === needle ||
          (repo.aliases || []).includes(needle) ||
          repo.short.toLowerCase().includes(needle) ||
          repo.title.toLowerCase().includes(needle),
      ) ||
      null
    );
  }

  function renderTerminal() {
    return `
      <div class="terminal-app">
        <div class="app-menubar" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Terminal</span><span>Tabs</span><span>Help</span></div>
        <div class="term-screen" data-term-screen>
          <div class="term-out" data-term-out role="log" aria-live="polite" aria-label="Terminal output"></div>
          <form class="term-form" data-term-form autocomplete="off">
            <label for="termInput">saksham@shrike:~$</label>
            <input id="termInput" data-term-input name="command" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal command">
          </form>
        </div>
      </div>`;
  }

  function initTerminal(el) {
    const screen = $('[data-term-screen]', el);
    const out = $('[data-term-out]', el);
    const form = $('[data-term-form]', el);
    const input = $('[data-term-input]', el);
    const history = [];
    let historyIndex = 0;
    let busy = false;
    const prompt = '<span class="term-prompt">saksham@shrike:~$</span>';
    const scroll = () => { screen.scrollTop = screen.scrollHeight; };

    function print(html, cls = '') {
      const line = document.createElement('div');
      line.className = `term-line${cls ? ` ${cls}` : ''}`;
      line.innerHTML = html || '&nbsp;';
      out.append(line);
      scroll();
      return line;
    }
    function printCommand(command) {
      print(`${prompt} ${esc(command)}`, 'cmd');
    }
    function printLines(lines) {
      lines.forEach((item) => {
        if (Array.isArray(item)) print(item[0], item[1]);
        else print(item);
      });
    }
    function link(url, label) {
      return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
    }

    const openedAt = new Date();
    const loginStamp = `${openedAt.toDateString().slice(0, 3)} ${openedAt.toDateString().slice(4, 10)} ${openedAt.toTimeString().slice(0, 8)} ${openedAt.getFullYear()}`;
    print(`<span class="term-prompt">Shrike Linux 9 (Bluecurve)</span> · GNOME 2.2 · kernel 2.4.20-8`);
    print(`Last login: ${esc(loginStamp)} on tty1`, 'dim');
    print(`Type <span class="accent">help</span> to see what works here.`, 'dim');
    print('');

    function openUrl(url, label) {
      window.open(url, '_blank', 'noopener,noreferrer');
      print(`opening ${esc(label)} in a new tab…`, 'dim');
    }

    async function spinChakra() {
      if (busy) return;
      busy = true;
      input.disabled = true;
      print('');
      const pre = document.createElement('pre');
      pre.className = 'chakra-spin';
      out.append(pre);
      const duration = reducedMotion.matches ? 0 : 2200;
      const start = performance.now();
      await new Promise((resolve) => {
        const tick = (now) => {
          const progress = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
          pre.textContent = orbFrame(progress * Math.PI * 2 * 2.4);
          scroll();
          if (progress < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      pre.textContent = `${FINAL_ORB.join('\n')}\n\n  leaf spiral  ( @ )~`;
      print('');
      busy = false;
      input.disabled = false;
      input.focus();
      scroll();
    }

    async function runRaw(command) {
      const tokens = command.split(/\s+/).filter(Boolean);
      const cmd = (tokens[0] || '').toLowerCase().replace(/^\.\//, '');
      const args = tokens.slice(1);
      const rest = command.slice(tokens[0]?.length || 0).trim();
      const restLower = rest.toLowerCase();

      switch (cmd) {
        case 'help':
          printLines([
            ['<span class="accent">help</span>              this list', ''],
            '<span class="dim">ls [projects]     list files or repos</span>',
            '<span class="dim">repos             list repos with links</span>',
            '<span class="dim">open &lt;name&gt;       open a repo (try: open kamui)</span>',
            '<span class="dim">whoami            who is behind the desktop</span>',
            '<span class="dim">cat bio           short bio</span>',
            '<span class="dim">neofetch          system info</span>',
            '<span class="dim">chakra [--spin]   spin the ASCII chakra orb</span>',
            '<span class="dim">map               open the contribution map</span>',
            '<span class="dim">projects          open the Projects file manager</span>',
            '<span class="dim">about             open About Saksham</span>',
            '<span class="dim">date · uname -a · pwd · echo · clear · exit</span>',
            '<span class="dim">sudo · rm · reboot</span>',
          ]);
          break;
        case 'ls': {
          const target = (args[0] || '').replace(/^~\//, '').replace(/\/+$/, '').toLowerCase();
          if (target === 'projects' || target === 'project' || target === 'repos') {
            DATA.repos.forEach((repo) => print(`<span class="dim">drwxr-xr-x</span>  ${link(repo.url, `${repo.short}/`)}  <span class="dim">${esc(repo.language)}</span>`));
          } else if (args.length > 0) {
            print(`ls: cannot access '${esc(args[0])}': No such file or directory`, 'err');
          } else {
            print(`Desktop/  projects/  README.md  chakra.json  leaf.txt`);
          }
          break;
        }
        case 'repos':
          print('6 repositories:', 'dim');
          DATA.repos.forEach((repo) => {
            print(`${link(repo.url, repo.short)}  <span class="dim">${esc(repo.language)}</span>  ${esc(repo.description)}`);
          });
          print(`run <span class="accent">open &lt;name&gt;</span> to launch one in a new tab`, 'dim');
          break;
        case 'open': {
          if (!args.length) {
            print('usage: open <repo | github | linkedin | email | site>', 'err');
            break;
          }
          const key = restLower;
          const repo = findRepo(key);
          if (repo) {
            openUrl(repo.url, repo.title);
          } else if (key === 'github' || key === 'profile') {
            openUrl(DATA.github, 'GitHub profile');
          } else if (key === 'linkedin') {
            openUrl(DATA.linkedin, 'LinkedIn');
          } else if (key === 'email' || key === 'mail') {
            location.href = `mailto:${DATA.email}`;
            print(`opening mail to ${esc(DATA.email)}…`, 'dim');
          } else if (key === 'site' || key === 'desktop' || key === 'live') {
            openUrl(DATA.site, 'the live desktop');
          } else {
            print(`open: '${esc(key)}' does not match a repo. Try 'repos'.`, 'err');
          }
          break;
        }
        case 'whoami':
          print(`${esc(DATA.name)} · ${esc(DATA.tagline)}`);
          print(`frontend · full-stack · open source · pixel art · small tools`, 'dim');
          break;
        case 'cat': {
          const target = (args[0] || '').toLowerCase();
          if (['bio', 'bio.txt', 'readme', 'readme.md', 'about'].includes(target)) {
            print(esc(DATA.name), 'accent');
            print(esc(DATA.tagline), 'dim');
            print('');
            print(esc(DATA.bio));
          } else if (['links.txt', 'link', 'links', 'contact', 'contact.txt'].includes(target)) {
            print(`github    ${link(DATA.github, 'github.com/Sakshamcozykun')}`);
            print(`linkedin  ${link(DATA.linkedin, 'linkedin.com/in/saksham-gupta')}`);
            print(`email     ${link(`mailto:${DATA.email}`, DATA.email)}`);
          } else if (target === 'leaf.txt') {
            print('( @ )~', 'accent');
          } else if (target === 'chakra.json') {
            print(`that file lives in the Chakra Map app. try <span class="accent">map</span>`, 'dim');
          } else if (!target) {
            print('usage: cat <bio | links.txt | leaf.txt>', 'err');
          } else {
            print(`cat: ${esc(args[0])}: No such file or directory`, 'err');
          }
          break;
        }
        case 'neofetch': {
          const map = await loadMapData().catch(() => null);
          const contrib = map ? map.total : 508;
          const wrap = document.createElement('div');
          wrap.className = 'neo-wrap';
          wrap.innerHTML = `<pre class="neo-art">${esc(TUX)}</pre><pre class="neo-info"><span class="k">saksham@shrike</span>
<span class="k">--------------</span>
<span class="k">OS</span>      Shrike Linux 9 (Bluecurve)
<span class="k">Host</span>    JIIT Noida, India
<span class="k">Kernel</span>  2.4.20-8
<span class="k">Shell</span>   bash 2.05b
<span class="k">DE</span>      GNOME 2.2
<span class="k">WM</span>      Metacity
<span class="k">Theme</span>   Bluecurve
<span class="k">Terminal</span> gnome-terminal
<span class="k">CPU</span>     designer + developer
<span class="k">Repos</span>   6 shipped
<span class="k">Memory</span>  ${esc(contrib)} contributions / year</pre>`;
          out.append(wrap);
          scroll();
          break;
        }
        case 'chakra':
          if (args.includes('--map')) {
            print('opening Chakra Map…', 'dim');
            openApp('map');
          } else if (args.includes('--whoami')) {
            print(`${esc(DATA.name)} · ${esc(DATA.tagline)}`, 'accent');
            DATA.repos.forEach((repo) => print(`  ${link(repo.url, repo.short)}/  <span class="dim">${esc(repo.language)}</span>`));
            print('');
            await spinChakra();
          } else {
            await spinChakra();
          }
          break;
        case 'map':
        case 'contributions':
          print('opening Chakra Map…', 'dim');
          openApp('map');
          break;
        case 'projects':
        case 'files':
          print('opening Projects — File Manager…', 'dim');
          openApp('files');
          break;
        case 'about':
          print('opening About Saksham…', 'dim');
          openApp('about');
          break;
        case 'date':
          print(esc(new Date().toString()));
          break;
        case 'echo':
          print(esc(rest));
          break;
        case 'uname':
          print(args.includes('-a') ? 'Linux shrike 2.4.20-8 #1 Thu Mar 13 17:54:28 EST 2003 i686 GNU/Linux' : 'Linux');
          break;
        case 'pwd':
          print('/home/saksham');
          break;
        case 'clear':
          out.innerHTML = '';
          break;
        case 'sudo':
          print('saksham is not in the sudoers file. This incident will be reported.', 'err');
          print("hint: 'chakra' does not need root.", 'dim');
          break;
        case 'rm':
          if (restLower.includes('/')) print('rm: nice try. the leaf village stays online.', 'err');
          else print('rm: nothing removed. this desktop is a museum.', 'dim');
          break;
        case 'exit':
          closeApp('terminal');
          break;
        case 'reboot':
          print('Broadcast message: rebooting Shrike Linux 9…', 'dim');
          setTimeout(rebootDesktop, 380);
          break;
        default:
          print(`bash: ${esc(tokens[0])}: command not found. Try 'help'.`, 'err');
      }
    }

    async function submit(raw) {
      const command = raw.trim();
      if (busy) return;
      if (!command) {
        print(`${prompt} `, 'cmd');
        return;
      }
      history.push(command);
      historyIndex = history.length;
      printCommand(command);
      await runRaw(command);
      scroll();
      if (state.windows.has('terminal')) input.focus();
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (busy) return;
      const value = input.value;
      input.value = '';
      submit(value);
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (history.length === 0) return;
        historyIndex = Math.max(0, historyIndex - 1);
        input.value = history[historyIndex] || '';
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        historyIndex = Math.min(history.length, historyIndex + 1);
        input.value = history[historyIndex] || '';
      } else if (event.key === 'Tab') {
        event.preventDefault();
        const value = input.value;
        if (!value.includes(' ')) {
          const matches = TERM_COMMANDS.filter((item) => item.startsWith(value));
          if (matches.length === 1) input.value = matches[0];
          else if (matches.length > 1) print(matches.join('   '), 'dim');
        }
      } else if (event.key === 'l' && event.ctrlKey) {
        event.preventDefault();
        out.innerHTML = '';
      }
    });

    screen.addEventListener('pointerdown', (event) => {
      if (event.target.closest('a, input')) return;
      if (window.getSelection()?.toString()) return;
      setTimeout(() => input.focus(), 0);
    });

    return {
      onFocus() {
        if (!busy) setTimeout(() => input.focus(), 0);
      },
    };
  }

  // ======================================================================
  //  Files (Projects + Home)
  // ======================================================================
  const LANG_BADGE = {
    JavaScript: ['JS', '#a87316'],
    Go: ['GO', '#2386a8'],
    TypeScript: ['TS', '#3178c6'],
    'C#': ['C#', '#7a4da3'],
  };

  function renderFiles() {
    return `
      <div class="files-app">
        <div class="fm-toolbar">
          <button type="button" class="fm-nav-btn" data-fm-back title="Back" aria-label="Back">‹</button>
          <button type="button" class="fm-nav-btn" data-fm-fwd title="Forward" aria-label="Forward">›</button>
          <div class="fm-location" data-fm-location>~/projects</div>
          <input type="search" class="fm-search" data-fm-search placeholder="Search projects…" aria-label="Search projects">
        </div>
        <div class="fm-main">
          <aside class="fm-sidebar" aria-label="Places">
            <div class="fm-side-title">Places</div>
            <button type="button" class="fm-place" data-place="home">${ico('home')}<span>Home</span></button>
            <button type="button" class="fm-place active" data-place="projects">${ico('folder')}<span>Projects</span></button>
            <a class="fm-place" href="${esc(DATA.github)}" target="_blank" rel="noopener noreferrer">${ico('globe')}<span>GitHub</span></a>
            <button type="button" class="fm-place" data-open-app="trash">${ico('trash')}<span>Trash</span></button>
          </aside>
          <div class="fm-content" data-fm-content></div>
        </div>
        <div class="fm-status"><span data-fm-status>6 items</span><span data-fm-path>~/projects</span></div>
      </div>`;
  }

  function initFiles(el, record, opts) {
    const content = $('[data-fm-content]', el);
    const locationEl = $('[data-fm-location]', el);
    const statusEl = $('[data-fm-status]', el);
    const pathEl = $('[data-fm-path]', el);
    const searchEl = $('[data-fm-search]', el);
    const backBtn = $('[data-fm-back]', el);
    const fwdBtn = $('[data-fm-fwd]', el);
    const history = [opts.place === 'home' ? 'home' : 'projects'];
    let historyIndex = 0;
    let place = history[0];
    let query = '';

    function projectCard(repo) {
      const [badge, color] = LANG_BADGE[repo.language] || [repo.language.slice(0, 2).toUpperCase(), '#2d6cab'];
      return `
        <article class="file-card" style="--badge:${color}">
          <div class="file-head">
            <span class="file-badge" aria-hidden="true">${esc(badge)}</span>
            <a class="file-name" href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer">${esc(repo.title)}</a>
          </div>
          <p class="file-desc">${esc(repo.description)}</p>
          <div class="file-meta">
            <span class="file-lang">${esc(repo.language)}</span>
            <span class="file-links"><a class="file-open" href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer">repo ↗</a>${repo.site ? ` · <a class="file-open" href="${esc(repo.site)}" target="_blank" rel="noopener noreferrer">site ↗</a>` : ''}</span>
          </div>
        </article>`;
    }

    function renderContent() {
      if (place === 'home') {
        content.innerHTML = `
          <div class="fm-home">
            <button type="button" class="home-item" data-home-action="projects">${ico('folder')}<span>projects</span><small>folder · 6 repos</small></button>
            <button type="button" class="home-item" data-home-action="about">${ico('file')}<span>bio.txt</span><small>about Saksham</small></button>
            <button type="button" class="home-item" data-home-action="map">${ico('map')}<span>chakra.json</span><small>contribution map</small></button>
            <button type="button" class="home-item" data-home-action="about">${ico('file')}<span>links.txt</span><small>github · linkedin · email</small></button>
          </div>`;
      } else {
        const needle = query.trim().toLowerCase();
        const repos = DATA.repos.filter((repo) => {
          if (!needle) return true;
          return `${repo.title} ${repo.name} ${repo.short} ${repo.description} ${repo.language}`.toLowerCase().includes(needle);
        });
        if (repos.length === 0) {
          content.innerHTML = `<div class="fm-empty">No project matches “${esc(query.trim())}”.<br>Try “go”, “terminal”, or “typescript”.</div>`;
        } else {
          content.innerHTML = `<div class="fm-grid">${repos.map(projectCard).join('')}</div>`;
        }
        statusEl.textContent = needle ? `${repos.length} of ${DATA.repos.length} items` : `${DATA.repos.length} items`;
      }
      locationEl.textContent = place === 'home' ? '~' : '~/projects';
      pathEl.textContent = place === 'home' ? '~' : '~/projects';
      $$('.fm-place[data-place]', el).forEach((button) => button.classList.toggle('active', button.dataset.place === place));
      const searchElDisabled = place === 'home';
      searchEl.disabled = searchElDisabled;
      searchEl.style.opacity = searchElDisabled ? '.5' : '';
      searchEl.setAttribute('aria-disabled', String(searchElDisabled));
      backBtn.disabled = historyIndex <= 0;
      fwdBtn.disabled = historyIndex >= history.length - 1;
      if (place === 'home') statusEl.textContent = '4 items';
    }

    function navigate(next, { push = true, resetQuery = true } = {}) {
      if (push && next !== place) {
        history.splice(historyIndex + 1);
        history.push(next);
        historyIndex = history.length - 1;
      }
      if (resetQuery) {
        query = '';
        searchEl.value = '';
      }
      place = next;
      renderContent();
      content.scrollTop = 0;
    }

    $('.fm-sidebar', el).addEventListener('click', (event) => {
      const placeBtn = event.target.closest('[data-place]');
      if (placeBtn) {
        navigate(placeBtn.dataset.place);
        return;
      }
      const trashBtn = event.target.closest('[data-open-app]');
      if (trashBtn) openApp(trashBtn.dataset.openApp);
    });

    content.addEventListener('click', (event) => {
      const action = event.target.closest('[data-home-action]');
      if (!action) return;
      if (action.dataset.homeAction === 'projects') navigate('projects');
      else if (action.dataset.homeAction === 'about') openApp('about');
      else if (action.dataset.homeAction === 'map') openApp('map');
    });

    searchEl.addEventListener('input', () => {
      query = searchEl.value;
      if (place !== 'projects') {
        place = 'projects';
      }
      renderContent();
    });

    backBtn.addEventListener('click', () => {
      if (historyIndex <= 0) return;
      historyIndex -= 1;
      navigate(history[historyIndex], { push: false });
    });
    fwdBtn.addEventListener('click', () => {
      if (historyIndex >= history.length - 1) return;
      historyIndex += 1;
      navigate(history[historyIndex], { push: false });
    });

    renderContent();
    return {
      setPlace(next) {
        navigate(next === 'home' ? 'home' : 'projects');
      },
    };
  }

  // ======================================================================
  //  Chakra Map
  // ======================================================================
  function renderMap() {
    return `
      <div class="map-app">
        <div class="app-menubar" aria-hidden="true"><span>File</span><span>View</span><span>Go</span><span>Help</span></div>
        <div class="map-panel">
          <div class="map-stats">
            <div class="stat"><b data-map-total>—</b><span>contributions</span></div>
            <div class="stat"><b data-map-longest>—</b><span>longest streak</span></div>
            <div class="stat"><b data-map-current>—</b><span>current streak</span></div>
            <div class="stat"><b data-map-best>—</b><span>best day</span></div>
          </div>
          <div class="map-screen" data-map-screen><span class="map-loading">summoning chakra…</span></div>
          <div class="map-foot">
            <span>density <code>. : + * # @</code> · <span data-map-updated>waiting for the calendar</span></span>
            <a href="https://github.com/Sakshamcozykun/Sakshamcozykun/blob/main/.github/workflows/update-chakra-map.yml" target="_blank" rel="noopener noreferrer">redrawn every 6 hours ↗</a>
          </div>
        </div>
      </div>`;
  }

  function initMap(el) {
    const screen = $('[data-map-screen]', el);
    loadMapData()
      .then((data) => {
        if (!el.isConnected) return;
        $('[data-map-total]', el).textContent = String(data.total);
        $('[data-map-longest]', el).textContent = `${data.longest}d`;
        $('[data-map-current]', el).textContent = `${data.current}d`;
        $('[data-map-best]', el).textContent = String(data.best);
        screen.innerHTML = '';
        const pre = document.createElement('pre');
        pre.textContent = data.text;
        pre.setAttribute('aria-label', 'ASCII contribution map');
        screen.append(pre);
        $('[data-map-updated]', el).textContent = data.sample ? 'sample data' : `through ${data.lastDate}`;
      })
      .catch(() => {
        if (!el.isConnected) return;
        screen.innerHTML = `<span class="map-loading">chakra.json could not be loaded. Open the <a href="chakra.json" target="_blank" rel="noopener" style="color:#ffb072">raw file</a> or run the update workflow.</span>`;
      });
  }

  // ======================================================================
  //  About (Text Editor)
  // ======================================================================
  function renderAbout() {
    const s = DATA.stack;
    const lines = [
      { text: DATA.name, cls: 'title' },
      { text: DATA.tagline, cls: 'dim' },
      { text: '' },
      { text: DATA.bio },
      { text: '' },
      { text: '## stack', cls: 'h' },
      { text: `languages  ${s.languages}` },
      { text: `web        ${s.web}` },
      { text: `tools      ${s.tools}` },
      { text: '' },
      { text: '## links', cls: 'h' },
      { html: `github     <a href="${esc(DATA.github)}" target="_blank" rel="noopener noreferrer">github.com/Sakshamcozykun</a>` },
      { html: `linkedin   <a href="${esc(DATA.linkedin)}" target="_blank" rel="noopener noreferrer">linkedin.com/in/saksham-gupta</a>` },
      { html: `email      <a href="mailto:${esc(DATA.email)}">${esc(DATA.email)}</a>` },
      { text: '' },
      { text: '# the leaf spiral is ( @ )~', cls: 'dim' },
    ];
    return `
      <div class="about-app">
        <div class="app-menubar" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Search</span><span>Tools</span><span>Documents</span><span>Help</span></div>
        <div class="about-page" tabindex="0" aria-label="About Saksham">
          ${lines
            .map((line, index) => {
              const cls = line.cls ? ` ${line.cls}` : '';
              const body = line.html !== undefined ? line.html : esc(line.text);
              return `<div class="doc-line${cls}" data-n="${index + 1}"><span class="txt">${body || ' '}</span></div>`;
            })
            .join('')}
        </div>
      </div>`;
  }

  // ======================================================================
  //  Trash
  // ======================================================================
  function renderTrash() {
    return `
      <div class="trash-app">
        <div class="app-menubar" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Go</span><span>Help</span></div>
        <div class="trash-toolbar"><span>Trash</span><span>0 items</span></div>
        <div class="trash-body">
          ${ico('trash')}
          <p><strong>Trash is empty.</strong><br>Except for one leaf spiral that refuses to be deleted.</p>
          <div class="trash-leaf">( @ )~</div>
        </div>
      </div>`;
  }

  // ------------------------------------------------------------------- go
  runBoot();
})();
