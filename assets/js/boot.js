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

// Loaded in <head> before the page is drawn, so the saved theme and language
// apply without a flash. Kept as a file (not inline) for the Content-Security-Policy.
try {
  const d = document.documentElement;
  const lang = localStorage.getItem('lang')
    || ((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
  if (lang === 'es') d.lang = 'es';
  if (localStorage.getItem('theme') === 'light') d.dataset.theme = 'light';
} catch (e) { /* storage blocked: keep the defaults */ }

// Home page intro (main.js): the logo opens big and shrinks into the hero.
// Skipped when the visitor asked their system for reduced motion.
if (/^\/(index\.html)?$/.test(location.pathname)
    && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
  document.documentElement.classList.add('intro');
}
