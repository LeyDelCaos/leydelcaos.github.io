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


// ── Language (EN default, ES optional) ──────────────────
const I18N = JSON.parse(document.getElementById('i18n-data')?.textContent || '{}');

// A language picked with the EN/ES toggle wins; otherwise follow the system language
function systemLang() {
  const first = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  return first.slice(0, 2).toLowerCase() === 'es' ? 'es' : 'en';
}

function getLang() {
  try {
    const saved = localStorage.getItem('lang');
    return saved === 'es' || saved === 'en' ? saved : systemLang();
  } catch { return systemLang(); }
}

function t(key) {
  const lang = document.documentElement.lang;
  return (I18N[lang] && I18N[lang][key]) || (I18N.en && I18N.en[key]) || key;
}

function applyLang(lang, remember = true) {
  document.documentElement.lang = lang;
  if (remember) try { localStorage.setItem('lang', lang); } catch {}

  // Interface strings from _data/i18n.yml
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });

  // Per-item translations: data-es="…" (titles, notes, descriptions)
  document.querySelectorAll('[data-es]').forEach(el => {
    if (!el.dataset.en) el.dataset.en = el.textContent;
    el.textContent = lang === 'es' ? el.dataset.es : el.dataset.en;
  });
}

document.getElementById('lang-toggle')?.addEventListener('click', () => {
  applyLang(document.documentElement.lang === 'es' ? 'en' : 'es');
});

if (getLang() === 'es') applyLang('es', false);  // don't save it, so the system language keeps deciding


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
  document.getElementById('lang-toggle')?.addEventListener('click', label);
  label();
  paintBar();
})();

// ── Mobile menu ─────────────────────────────────────────
(() => {
  const btn = document.getElementById('menu-toggle');
  const links = document.getElementById('nav-links');
  if (!btn || !links) return;
  const set = open => { links.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', () => set(!links.classList.contains('open')));
  links.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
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
document.addEventListener('click', e => {
  const toggle = e.target.closest('[data-show-toggle]');
  if (!toggle) return;
  const panel = document.getElementById(toggle.getAttribute('aria-controls'));
  if (!panel) return;
  e.preventDefault();  // the thumbnail is a link to the flyer; open the panel instead
  const open = panel.hidden;
  panel.hidden = !open;
  panel.closest('.show').querySelectorAll('[data-show-toggle]').forEach(el => el.setAttribute('aria-expanded', open));
});

// ── Shows: a shared link (/shows/#show-…) opens and highlights that show ─
(() => {
  const openFromHash = () => {
    const show = location.hash.startsWith('#show-') && document.getElementById(location.hash.slice(1));
    if (!show || !show.classList.contains('show')) return;
    const panel = show.querySelector('.show-details');
    if (panel) {
      panel.hidden = false;
      show.querySelectorAll('[data-show-toggle]').forEach(el => el.setAttribute('aria-expanded', true));
    }
    show.classList.add('show-target');
    setTimeout(() => show.classList.remove('show-target'), 2400);
    show.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
})();

// ── Gallery videos: swap the thumbnail for the player on click
document.querySelectorAll('[data-youtube]').forEach(btn => {
  btn.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.className = 'embed embed-video';
    frame.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.youtube}?autoplay=1`;
    frame.title = btn.getAttribute('aria-label').replace(/^▶ /, '');
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    frame.allowFullscreen = true;
    btn.replaceWith(frame);
  });
});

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
  const label = btn.querySelector('[data-i18n]');
  navigator.clipboard.writeText(btn.dataset.email).then(() => {
    label.textContent = t('email_copied');
    btn.classList.add('copied');
    setTimeout(() => { label.textContent = t('copy_email'); btn.classList.remove('copied'); }, 1600);
  }, () => {});
});
