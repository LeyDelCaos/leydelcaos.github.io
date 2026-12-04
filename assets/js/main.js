//
// Copyright (C) 2026 Ley del Caos
// Website by Deivid Ignacio Parra (Deivid21)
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
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });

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


// ── Theme: system (default) → light → dark ──────────────
(() => {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const order = ['auto', 'light', 'dark'];
  const current = () => document.documentElement.dataset.theme || 'auto';
  const label = () => { const l = t('theme_' + current()); btn.title = l; btn.setAttribute('aria-label', l); };
  // Browser/system bars (theme-color): both tags start with their scheme's color
  // (set in head.html); a picked theme paints both with that color
  const metas = [...document.querySelectorAll('meta[name="theme-color"]')];
  const schemeOf = m => (m.media.includes('dark') ? 'dark' : 'light');
  const bars = Object.fromEntries(metas.map(m => [schemeOf(m), m.content]));
  const paintBars = () => metas.forEach(m => {
    m.content = bars[current() === 'auto' ? schemeOf(m) : current()];
  });
  btn.addEventListener('click', () => {
    const next = order[(order.indexOf(current()) + 1) % order.length];
    if (next === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    try { next === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', next); } catch {}
    label();
    paintBars();
  });
  document.getElementById('lang-toggle')?.addEventListener('click', label);
  label();
  paintBars();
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
