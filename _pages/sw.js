---
#
# Copyright (C) 2006 - 2026 Ley del Caos
# Copyright (C) 2017 - 2026 Deivid Ignacio Parra (Deivid21)
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
#

# The service worker, rendered by Jekyll so its cache name changes with every build
layout: null
permalink: /sw.js
---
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

// It doesn't cache the site: pages always load from the network. It only keeps the offline
// page of each language (and the logo it shows) to show when a page can't be reached, which
// also lets browsers offer to install the site as an app. Kombat of Chaos has its own worker
// and caches under /kombat-of-chaos/; this one never touches them.
const CACHE = 'leydelcaos-offline-{{ site.time | date: "%s" }}';
const LOGO = '{{ "/assets/img/logo-original.webp" | relative_url }}';
const OFFLINE = { {% for code in site.languages %}{% assign L = site.data.languages[code] %}'{{ code }}': '{{ L.prefix | append: "/offline/" | relative_url }}'{% unless forloop.last %}, {% endunless %}{% endfor %} };
const PREFIXES = [{% for code in site.languages %}{% assign L = site.data.languages[code] %}{% if L.prefix != "" %}['{{ code }}', '{{ L.prefix | append: "/" | relative_url }}'], {% endif %}{% endfor %}];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...Object.values(OFFLINE), LOGO])));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('leydelcaos-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// The offline page in the language of the address (/es/…, /pt/…)
const offlineFor = url => {
  const path = new URL(url).pathname;
  const match = PREFIXES.find(([, prefix]) => path.startsWith(prefix));
  return OFFLINE[match ? match[0] : '{{ site.default_lang }}'];
};

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(offlineFor(request.url))));
  } else if (new URL(request.url).pathname === LOGO) {
    event.respondWith(fetch(request).catch(() => caches.match(LOGO)));
  }
  // Everything else goes straight to the network
});
