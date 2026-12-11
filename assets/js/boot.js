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

// Loaded in <head> before the page is drawn, so the saved theme applies without a flash
// and a visitor can be sent to their language first. Kept as a file (not inline) for the
// Content-Security-Policy.
(() => {
  const d = document.documentElement;
  let saved = null;
  try {
    saved = localStorage.getItem('lang');
    if (localStorage.getItem('theme') === 'light') d.dataset.theme = 'light';
  } catch (e) { /* storage blocked: keep the defaults */ }

  // The site's languages and their address prefixes, from <html data-langs="en:,es:/es,pt:/pt">
  const prefixes = {};
  (d.dataset.langs || '').split(',').filter(Boolean).forEach(pair => {
    const [code, prefix] = pair.split(':');
    prefixes[code] = prefix || '';
  });
  const defaultLang = d.dataset.defaultLang;

  // The 404 page holds every language; mark the one of the address that was asked for
  const asked = location.pathname.match(/^\/([a-z]{2})(\/|$)/);
  if (asked && asked[1] in prefixes) d.dataset.pathLang = asked[1];

  // On a page in the default language, go to the same page in the language the visitor
  // picked in Settings, or else the language of their browser, when the site has it
  if (d.dataset.pageLang !== defaultLang || d.dataset.notFound !== undefined) return;
  const browser = ((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
  const wanted = saved || browser;
  if (wanted && wanted !== defaultLang && wanted in prefixes) {
    location.replace(prefixes[wanted] + location.pathname + location.search + location.hash);
  }
})();

// Home page intro (main.js): the logo opens big and shrinks into the hero.
// Skipped when the visitor asked their system for reduced motion.
if (/^\/([a-z]{2}\/)?(index\.html)?$/.test(location.pathname)
    && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
  document.documentElement.classList.add('intro');
}
