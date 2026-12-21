//
// Copyright (C) 2006 - 2026 Ley del Caos
// Copyright (C) 2017 - 2026 Deivid Ignacio Parra (Deivid21)
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//


// ── Language ────────────────────────────────────────────
// Each page is in one language; its interface text comes from _data/i18n/<lang>.yml
const I18N = JSON.parse(document.getElementById('i18n-data')?.textContent || '{}');
const t = key => I18N[key] || key;

// Remember the language picked in Settings, so boot.js doesn't send the visitor elsewhere
document.addEventListener('click', e => {
  const choice = e.target.closest('[data-lang-choice]');
  if (choice) try { localStorage.setItem('lang', choice.dataset.langChoice); } catch {}
});

// ── Theme: dark (default) ⇄ light ───────────────────────
(() => {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const root = document.documentElement;
  const current = () => (root.dataset.theme === 'light' ? 'light' : 'dark');
  const label = () => { const l = t('theme_' + current()); btn.title = l; btn.setAttribute('aria-label', l); };
  // Browser/system bar color (theme-color) follows the page background
  const bar = document.querySelector('meta[name="theme-color"]');
  const paintBar = () => { if (bar) bar.content = getComputedStyle(root).getPropertyValue('--bg').trim(); };
  btn.addEventListener('click', () => {
    if (current() === 'dark') {
      root.dataset.theme = 'light';
      try { localStorage.setItem('theme', 'light'); } catch {}
    } else {
      delete root.dataset.theme;
      try { localStorage.removeItem('theme'); } catch {}
    }
    label();
    paintBar();
  });
  label();
  paintBar();
})();

// ── Side menu: opens from the right ─────────────────────
(() => {
  const menu = document.getElementById('site-menu');
  const toggle = document.getElementById('menu-toggle');
  const backdrop = document.querySelector('.menu-backdrop');
  if (!menu || !toggle || !backdrop) return;
  let closeTimer;
  const open = () => {
    clearTimeout(closeTimer);
    menu.hidden = backdrop.hidden = false;
    requestAnimationFrame(() => document.documentElement.classList.add('menu-open'));
    toggle.setAttribute('aria-expanded', 'true');
    menu.querySelector('.menu-links a')?.focus({ preventScroll: true });
  };
  const close = (focusBack = true) => {
    if (menu.hidden) return;
    document.documentElement.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    closeTimer = setTimeout(() => { menu.hidden = backdrop.hidden = true; }, 250);
    if (focusBack) toggle.focus({ preventScroll: true });
  };
  toggle.addEventListener('click', () => (menu.hidden ? open() : close()));
  document.querySelectorAll('[data-menu-close]').forEach(el => el.addEventListener('click', () => close()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  menu.addEventListener('click', e => { if (e.target.closest('.menu-links a')) close(false); });
})();

// ── Settings menu: theme, Chaos Mode and language ───
(() => {
  const btn = document.querySelector('[data-settings-toggle]');
  const panel = document.getElementById('settings-panel');
  if (!btn || !panel) return;
  const set = open => { panel.hidden = !open; btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', () => set(panel.hidden));
  document.addEventListener('click', e => { if (!e.target.closest('.settings')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
})();

// ── Shows: split upcoming and past by today's date ──────
(() => {
  const upcoming = document.querySelector('[data-shows="upcoming"]');
  if (!upcoming) return;
  const past = document.querySelector('[data-shows="past"]');
  const today = new Date().toLocaleDateString('en-CA');  // YYYY-MM-DD in local time

  [...upcoming.children].forEach(show => {
    if (show.dataset.date >= today) return;
    show.classList.add('past');
    // Past shows keep the place as plain text, without the map link
    show.querySelectorAll('a.show-location').forEach(link => {
      const place = document.createElement('span');
      place.className = link.className;
      place.append(...link.childNodes);
      link.replaceWith(place);
    });
    past ? past.prepend(show) : show.remove();  // newest past show first
  });

  const limit = Number(upcoming.dataset.limit) || Infinity;
  [...upcoming.children].slice(limit).forEach(show => show.remove());

  if (!upcoming.children.length) {
    upcoming.hidden = true;
    document.querySelector('[data-shows-empty]')?.removeAttribute('hidden');
  }
  if (past?.children.length) document.querySelector('[data-shows-past-section]')?.removeAttribute('hidden');
})();

// ── Shows: "More info" panel (button and flyer thumbnail) ─
// The thumbnail leaves the row while the panel shows the flyers, so they don't show twice
function setShowOpen(show, open) {
  const panel = show.querySelector('.show-details');
  if (!panel || panel.hidden === !open) return;
  if (open) panel.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
  panel.hidden = !open;
  show.classList.toggle('is-open', open);
  show.querySelectorAll('[data-show-toggle]').forEach(el => el.setAttribute('aria-expanded', open));
}

document.addEventListener('click', e => {
  const toggle = e.target.closest('[data-show-toggle]');
  if (!toggle) return;
  const show = toggle.closest('.show');
  if (!show?.querySelector('.show-details')) return;
  e.preventDefault();  // the thumbnail is a link to the flyer; open the panel instead
  setShowOpen(show, !show.classList.contains('is-open'));
});

// ── Shows: a shared link (/shows/#show-…) opens and highlights that show ─
(() => {
  const openFromHash = () => {
    const show = location.hash.startsWith('#show-') && document.getElementById(location.hash.slice(1));
    if (!show || !show.classList.contains('show')) return;
    setShowOpen(show, true);
    show.classList.add('show-target');
    setTimeout(() => show.classList.remove('show-target'), 2400);
    show.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
})();

// ── Viewer: images, albums and videos open in a pop-up (see _includes/lightbox.html)
(() => {
  const box = document.querySelector('.lightbox');
  if (!box) return;
  const img = box.querySelector('img');
  const video = box.querySelector('.lightbox-video');
  const caption = box.querySelector('.lightbox-caption');
  const counter = box.querySelector('.lightbox-counter');
  let items = [], index = 0;

  // Caption of an image: data-caption, or the text of its figure's caption
  const captionOf = link => {
    if (link.dataset.caption) return link.dataset.caption;
    const cap = link.closest('figure')?.querySelector('figcaption');
    if (!cap) return link.querySelector('img')?.alt || '';
    // A copy without links; also shows what the grid hides
    const copy = cap.cloneNode(true);
    copy.querySelectorAll('a').forEach(el => el.remove());
    const clean = el => el.textContent.replace(/\s+/g, ' ').replace(/ ·\s*$/, '').trim();
    const parts = [...copy.children];
    const lines = [parts.filter(el => !el.matches('ul, small')).map(clean).filter(Boolean).join(' · ')];
    parts.filter(el => el.matches('ul')).forEach(ul => lines.push(...[...ul.children].map(clean)));  // line-up
    parts.filter(el => el.matches('small')).forEach(el => lines.push(clean(el)));                     // credit
    return lines.filter(Boolean).join('\n') || link.querySelector('img')?.alt || '';
  };

  const show = i => {
    index = (i + items.length) % items.length;
    img.src = items[index].src;
    img.alt = items[index].alt || '';
    caption.textContent = items[index].caption;
    counter.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
    box.classList.toggle('single', items.length < 2);
  };

  const open = (list, start = 0) => {
    items = list;
    img.hidden = false; video.hidden = true; video.replaceChildren();
    show(start);
    box.showModal();
  };

  // Albums: data-lightbox="url|url|…"
  document.querySelectorAll('[data-lightbox]').forEach(link => link.addEventListener('click', e => {
    e.preventDefault();
    const cap = captionOf(link), alt = link.querySelector('img')?.alt;
    open(link.dataset.lightbox.split('|').map(src => ({ src, caption: cap, alt })));
  }));

  // Groups: every link with the same data-lightbox-group, starting at the one clicked
  document.querySelectorAll('[data-lightbox-group]').forEach(link => link.addEventListener('click', e => {
    e.preventDefault();
    const group = [...document.querySelectorAll(`[data-lightbox-group="${link.dataset.lightboxGroup}"]`)]
      .filter(l => !l.hasAttribute('data-lightbox-skip'));  // an album's opener isn't an image of its own
    open(group.map(l => ({ src: l.href, caption: captionOf(l), alt: l.querySelector('img')?.alt || captionOf(l) })),
      Math.max(group.indexOf(link), 0));
  }));

  // Large video thumbnails: fall back to the HQ image when YouTube has no maxres one
  document.querySelectorAll('img[data-fallback]').forEach(img => {
    const useFallback = () => { img.src = img.dataset.fallback; img.removeAttribute('data-fallback'); };
    if (img.complete && img.naturalWidth === 0) useFallback();
    else img.addEventListener('error', useFallback, { once: true });
  });

  // Videos: data-youtube="ID" plays in the viewer
  document.querySelectorAll('[data-youtube]').forEach(btn => btn.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.className = 'embed embed-video';
    frame.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.youtube}?autoplay=1`;
    frame.title = btn.getAttribute('aria-label').replace(/^▶ /, '');
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    frame.allowFullscreen = true;
    items = [];
    img.hidden = true; img.removeAttribute('src');
    video.replaceChildren(frame); video.hidden = false;
    caption.textContent = captionOf(btn); counter.textContent = '';
    box.classList.add('single');
    box.showModal();
  }));

  box.addEventListener('close', () => video.replaceChildren());  // stops the video
  box.querySelectorAll('[data-lightbox-step]').forEach(btn =>
    btn.addEventListener('click', () => show(index + Number(btn.dataset.lightboxStep))));
  box.querySelector('[data-lightbox-close]').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });  // click outside
  box.addEventListener('keydown', e => {
    if (items.length < 2) return;
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });

  // Swipe on touch screens
  let startX = null;
  box.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (startX === null || items.length < 2) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();

// ── Gallery: filter the videos by group (all shown without JavaScript) ──
(() => {
  const bar = document.querySelector('[data-video-filters]');
  const grid = document.querySelector('[data-video-grid]');
  if (!bar || !grid) return;
  const chips = [...bar.querySelectorAll('[data-filter]')];
  bar.hidden = false;
  bar.addEventListener('click', e => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    const group = chip.dataset.filter;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    grid.querySelectorAll('figure[data-group]').forEach(f => { f.hidden = group !== 'all' && f.dataset.group !== group; });
  });
})();

// ── Home intro: the big logo shrinks into the hero logo, every time the page opens ──
(() => {
  const root = document.documentElement;
  const overlay = document.querySelector('[data-intro]');
  if (!overlay || !root.classList.contains('intro')) { overlay?.remove(); return; }
  const logo = overlay.querySelector('.intro-logo');
  const target = document.querySelector('.hero-logo');
  const DURATION = 900;
  let state = 'waiting';

  // Hand over to the real logo: show it, fade the copy out on top of it, then remove the overlay
  const finish = () => {
    if (state === 'done') return;
    state = 'done';
    root.classList.remove('intro', 'intro-photo');  // the rest of the page fades in (CSS)
    overlay.classList.add('is-leaving', 'is-done');
    setTimeout(() => overlay.remove(), 350);
  };

  // Moves the copy frame by frame and reads where the hero logo is on every frame,
  // so it still lands right on it if the page shifts while fonts or images load
  const shrink = () => {
    if (state !== 'waiting') return;
    if (!target) return finish();
    state = 'moving';
    window.scrollTo(0, 0);
    logo.style.animation = 'none';  // stop the CSS entrance and the safety timers
    overlay.style.animation = 'none';
    const from = logo.getBoundingClientRect();
    overlay.classList.add('is-leaving');
    root.classList.add('intro-photo');  // the band photo fades in behind the logo as it moves
    const ease = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const t0 = performance.now();
    const step = now => {
      if (state !== 'moving') return;
      const k = ease(Math.min((now - t0) / DURATION, 1));
      const to = target.getBoundingClientRect();
      const scale = 1 + (to.width / from.width - 1) * k;
      logo.style.transform = `translate(${(to.left - from.left) * k}px, ${(to.top - from.top) * k}px) scale(${scale})`;
      if (k < 1) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  };

  // A tap or a key skips straight to the page
  overlay.addEventListener('click', finish);
  document.addEventListener('keydown', finish, { once: true });
  logo.addEventListener('error', finish, { once: true });

  // Start once the logo is shown and the fonts are in, so the hero has its final layout
  const logoReady = logo.complete ? Promise.resolve() : new Promise(r => logo.addEventListener('load', r, { once: true }));
  const fontsReady = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const minTime = new Promise(r => setTimeout(r, 1100));
  Promise.all([logoReady, minTime, Promise.race([fontsReady, new Promise(r => setTimeout(r, 2500))])]).then(shrink);
})();

// ── Site search: header button, "/" or Ctrl+K; searches /search.json ──
(() => {
  const box = document.querySelector('[data-search]');
  if (!box) return;
  const input = box.querySelector('[data-search-input]');
  const list = box.querySelector('[data-search-results]');
  const empty = box.querySelector('[data-search-empty]');
  let index = null, loading = null, lastFocus = null, active = -1;

  // Lowercase, without accents: "cancion" finds "Canción", "pos" finds "Posesión"
  const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const load = () => loading || (loading = fetch(box.dataset.index)
    .then(r => r.json())
    .then(data => { index = data.map(e => ({ ...e, ft: fold(e.t), fs: fold(e.s), fx: fold(e.x) })); })
    .catch(() => { loading = null; }));

  const score = (e, terms) => {
    let total = 0;
    for (const term of terms) {
      if (e.ft.startsWith(term) || e.ft.includes(' ' + term)) total += 30;
      else if (e.ft.includes(term)) total += 20;
      else if (e.fs.includes(term)) total += 8;
      else if (e.fx.includes(term)) total += 2;
      else return 0;  // every word has to match somewhere
    }
    return total + (e.k === 'page' ? 1 : 0);
  };

  const render = () => {
    const terms = fold(input.value).split(/\s+/).filter(Boolean);
    list.replaceChildren();
    active = -1;
    if (!terms.length || !index) { empty.hidden = true; return; }
    const hits = index.map(e => [score(e, terms), e]).filter(([s]) => s > 0)
      .sort((a, b) => b[0] - a[0]).slice(0, 30);
    empty.hidden = hits.length > 0;
    for (const [, e] of hits) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = e.u;
      const kind = document.createElement('span');
      kind.className = 'search-kind';
      kind.textContent = t('search_kind_' + e.k);
      const title = document.createElement('strong');
      title.textContent = e.t;
      a.append(kind, title);
      if (e.s) { const small = document.createElement('small'); small.textContent = e.s; a.append(small); }
      a.addEventListener('click', close);  // same-page links (a show on /shows/) still close the search
      li.append(a);
      list.append(li);
    }
  };

  const move = step => {
    const links = [...list.querySelectorAll('a')];
    if (!links.length) return;
    active = (active + step + links.length) % links.length;
    links.forEach((l, i) => l.classList.toggle('is-active', i === active));
    links[active].scrollIntoView({ block: 'nearest' });
  };

  function open() {
    if (!box.hidden) return;
    lastFocus = document.activeElement;
    input.placeholder = t('search_placeholder');
    box.setAttribute('aria-label', t('search'));
    box.hidden = false;
    document.documentElement.classList.add('search-open');
    input.focus();
    input.select();
    load().then(render);
  }
  function close() {
    if (box.hidden) return;
    box.hidden = true;
    document.documentElement.classList.remove('search-open');
    lastFocus?.focus?.();
  }

  document.querySelectorAll('[data-search-open]').forEach(btn => btn.addEventListener('click', open));
  box.querySelector('[data-search-close]').addEventListener('click', close);
  box.addEventListener('click', e => { if (e.target === box) close(); });  // click outside the panel
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      const link = list.querySelectorAll('a')[Math.max(active, 0)];
      if (link) { e.preventDefault(); link.click(); }
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return close();
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      open();
    }
  });
})();

// ── Copy link buttons (shows and release pages) ─────────
document.addEventListener('click', e => {
  const btn = e.target.closest('.copy-link');
  if (!btn || !navigator.clipboard) return;
  const url = new URL(btn.dataset.href, location.origin).href;
  const label = btn.querySelector('.copy-tip');
  navigator.clipboard.writeText(url).then(() => {
    label.textContent = t('link_copied');
    btn.classList.add('copied');
    setTimeout(() => { label.textContent = t('copy_link'); btn.classList.remove('copied'); }, 1600);
  }, () => {});
});

// ── Contact: copy the email address ─────────────────────
document.addEventListener('click', e => {
  const btn = e.target.closest('.copy-email');
  if (!btn || !navigator.clipboard) return;
  const label = btn.querySelector('span');
  navigator.clipboard.writeText(btn.dataset.email).then(() => {
    label.textContent = t('email_copied');
    btn.classList.add('copied');
    setTimeout(() => { label.textContent = t('copy_email'); btn.classList.remove('copied'); }, 1600);
  }, () => {});
});

// ── Merch: Instagram can't prefill a message, so copy the order and open the chat
document.querySelectorAll('[data-merch-order]').forEach(btn => btn.addEventListener('click', () => {
  const size = btn.closest('.card-body')?.querySelector('[data-merch-size]')?.value;
  const item = btn.dataset.name + (size ? ` (${t('size')} ${size})` : '');
  const text = `${t('order_message')}: ${item}, ${btn.dataset.price}`;
  navigator.clipboard?.writeText(text).catch(() => {});
  const label = btn.querySelector('span');
  label.textContent = t('order_copied');
  setTimeout(() => { label.textContent = t('buy_instagram'); }, 4000);
}));

// ── Kombat of Chaos: besides its link in the menu, the Konami code or seven taps on the footer logo open it ──
// The game lives in its own repository (LeyDelCaos/kombat-of-chaos), in the same languages.
(() => {
  const GAME = 'https://leydelcaos.com/kombat-of-chaos';
  const d = document.documentElement;
  const prefix = ((d.dataset.langs || '').split(',').find(p => p.startsWith(d.dataset.pageLang + ':')) || ':').split(':')[1];
  const open = () => { location.href = GAME + prefix + '/'; };
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
  let at = 0;
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    at = e.code === code[at] ? at + 1 : (e.code === code[0] ? 1 : 0);
    if (at === code.length) open();
  });
  const logo = document.querySelector('.footer-logo');
  let taps = 0, last = 0;
  logo?.addEventListener('click', () => {
    const now = Date.now();
    taps = now - last < 600 ? taps + 1 : 1; last = now;
    if (taps >= 7) open();
  });
})();

// ── Install as an app ───────────────────────────────────
// The service worker (sw.js) lets browsers offer installing; the "Install app" button in
// Settings shows only where that's possible, and on iPhone/iPad it explains how to do it by hand.
(() => {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let toast, timer;
  const notify = key => {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = t(key);
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 4000);
  };

  // "Install the game" (side menu) opens Kombat of Chaos on its own Install app. Inside the
  // installed site the game would open in the site's window, where it can't be installed, so
  // Android hands it to the browser and other systems say to open it there.
  if (standalone) {
    document.querySelectorAll('[data-install-game]').forEach(link => link.addEventListener('click', e => {
      e.preventDefault();
      if (/android/i.test(navigator.userAgent)) {
        const url = new URL(link.href);
        location.href = 'intent://' + url.host + url.pathname + url.search
          + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(url.href) + ';end';
      } else {
        notify('install_game_browser');
      }
    }));
  }

  const buttons = document.querySelectorAll('[data-install]');
  if (!buttons.length || standalone) return;
  const show = on => buttons.forEach(b => { b.hidden = !on; });

  let prompt = null;
  // Chrome, Edge, Samsung Internet…: keep the browser's install prompt for the button
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    prompt = e;
    show(true);
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    show(false);
    notify('install_done');
  });
  // Safari on iPhone/iPad has no prompt: the button explains the Share menu instead
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) show(true);

  buttons.forEach(b => b.addEventListener('click', async () => {
    if (prompt) {
      prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === 'accepted') show(false);
      prompt = null;
    } else if (ios) {
      notify('install_ios');
    }
  }));
})();
