/*
 * Copyright (C) 2006 - 2026 Ley del Caos
 * Copyright (C) 2017 - 2026 Deivid Ignacio Parra (Deivid21)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// Kombat of Chaos: the fighters, drawn in code as pixel art. Every fighter shares one
// skeleton (head, torso, two-part arms and legs) posed by angles, and adds their own hair,
// beard, clothes and instrument. Each pose is drawn small, then its colours are snapped to
// the fighter's palette and outlined, so it looks like an arcade sprite of the early 90s.
// Frames face right; the game flips them.
(() => {
  'use strict';
  const FW = 80, FH = 112, GROUND = 109;  // frame size and the ground line inside it

  // ── The band (and the secrets) ────────────────────────
  // hair: wavy | curly | straight | swept | short · beard: full | goatee | chin | stubble | none
  // shirt print: skull | logo | band | pockets | plain · tool: guitar | bass | mic | sticks | claws
  const ROSTER = [
    { id: 'misael', name: 'MISAEL', role: 'voice', tool: 'mic', hair: 'swept', beard: 'chin', print: 'band', sleeves: 'short', tattoos: 'fingers', bracelet: true,
      c: { skin: '#d9a07c', skin2: '#a8704f', hair: '#1a1412', hair2: '#3a2c24', beard: '#2a1e18', shirt: '#141216', shirt2: '#2c2830', print: '#3c8fc0', print2: '#e0d070', print3: '#c02828', pants: '#16161a', pants2: '#30303a', shoes: '#0c0c0e', aura: '#3c9cff' } },
    { id: 'christian', name: 'CHRISTIAN', role: 'guitar', tool: 'guitar', hair: 'wavy', beard: 'full', cap: 'back', print: 'skull', sleeves: 'long', tiedye: true,
      c: { skin: '#e2aa8a', skin2: '#b47a5c', hair: '#2a1c14', hair2: '#4a3424', beard: '#7a4e2c', shirt: '#121014', shirt2: '#2c282e', print: '#ece6de', print2: '#9a948c', print3: '#c4161a', pants: '#101012', pants2: '#2a2a30', shoes: '#0c0c0e', cap: '#16161a', cap2: '#5a5a60', aura: '#ff3030' } },
    { id: 'daniel', name: 'DANIEL', role: 'guitar', tool: 'guitar', hair: 'straight', beard: 'full', print: 'pockets', sleeves: 'short', earring: true,
      c: { skin: '#dcaa88', skin2: '#aa785a', hair: '#3a2a1e', hair2: '#6a4e36', beard: '#241a14', shirt: '#1a1a1e', shirt2: '#34343a', print: '#8a8a90', print2: '#50505a', print3: '#8a8a90', pants: '#3a3a40', pants2: '#55555e', shoes: '#0c0c0e', aura: '#c8d0e0' } },
    { id: 'eduardo', name: 'EDUARDO', role: 'bass', tool: 'bass', hair: 'curly', beard: 'goatee', print: 'logo', sleeves: 'short', tattoos: 'arms',
      c: { skin: '#e4b294', skin2: '#b47e62', hair: '#120e0e', hair2: '#2e2420', beard: '#4a3226', shirt: '#121014', shirt2: '#2a262c', print: '#eee8e0', print2: '#8a1c1c', print3: '#d23a20', pants: '#141416', pants2: '#2c2c32', shoes: '#0c0c0e', ink: '#3a4a5a', aura: '#ff7a1a' } },
    { id: 'nikolas', name: 'NIKOLAS', role: 'drums', tool: 'sticks', hair: 'short', beard: 'full', glasses: true, vest: true, print: 'art', sleeves: 'short', watch: true,
      c: { skin: '#d8a482', skin2: '#a6704e', hair: '#1c1612', hair2: '#3a2e26', beard: '#241a14', shirt: '#121014', shirt2: '#2a262c', print: '#e4e0d8', print2: '#8a8680', print3: '#e4e0d8', pants: '#1c2232', pants2: '#323a50', shoes: '#0c0c0e', vest: '#18203a', vest2: '#2c3860', aura: '#ffd23a' } },
  ];
  // The hidden fighter and the final boss
  const SECRET = { id: 'deivid', name: 'DEIVID21', role: 'light', tool: 'light', hair: 'short', beard: 'stubble', print: 'plain', sleeves: 'short', secret: true,
    c: { skin: '#d8a482', skin2: '#a6704e', hair: '#16120e', hair2: '#342a22', beard: '#2a2018', shirt: '#0e1a14', shirt2: '#1e3428', print: '#3cff8c', print2: '#1e6a40', print3: '#3cff8c', pants: '#121214', pants2: '#2a2a30', shoes: '#0c0c0e', aura: '#3cff8c' } };
  const BOSS = { id: 'caos', name: 'EL CAOS', role: 'boss', tool: 'claws', boss: true, hair: 'none', beard: 'none', print: 'plain', sleeves: 'none',
    c: { skin: '#3a1410', skin2: '#200806', hair: '#000', hair2: '#000', beard: '#000', shirt: '#2a0c0a', shirt2: '#160404', print: '#ff5a10', print2: '#ffb030', print3: '#ff5a10', pants: '#1a0606', pants2: '#2e0c0a', shoes: '#0a0202', horn: '#d8cbb0', horn2: '#8a7c64', eye: '#ffd23a', aura: '#ff4a0a' } };

  // ── Poses: absolute angles in degrees, 0 = straight down, positive = toward the front ──
  // x, y: how far the hips sit from their standing place (y > 0 crouches) · lean: torso tilt
  // fa/ba: front/back arm [upper, fore] · fl/bl: front/back leg [thigh, shin]
  const BASE = { y: 4, lean: 6, head: 0, fa: [55, 150], ba: [25, 160], fl: [24, 2], bl: [-18, -6] };
  const POSES = {
    idle0: {},
    idle1: { y: 6, fa: [58, 152], ba: [28, 162] },
    walk0: { fl: [30, 10], bl: [-26, -10] },
    walk1: { y: 3, fl: [12, -4], bl: [-6, -18] },
    walk2: { fl: [-10, -20], bl: [16, 4] },
    walk3: { y: 3, fl: [6, -10], bl: [-2, -8] },
    crouch: { y: 30, lean: 14, fl: [80, -10], bl: [40, -40], fa: [70, 160], ba: [40, 170] },
    jump: { y: 18, lean: 10, fl: [95, 0], bl: [70, -20], fa: [80, 170], ba: [60, 175] },
    punch0: { lean: 2, fa: [40, 110], ba: [30, 165] },
    punch1: { lean: 14, fa: [88, 90], ba: [20, 150], fl: [30, 6] },
    kick0: { lean: -6, fl: [70, -10], fa: [70, 160], ba: [10, 140] },
    kick1: { lean: -18, y: 2, fl: [100, 96], bl: [-8, -4], fa: [60, 150], ba: [-10, 120] },
    lowkick: { y: 30, lean: 4, fl: [92, 90], bl: [40, -40], fa: [70, 160], ba: [40, 170] },
    uppercut: { y: 2, lean: 18, fa: [150, 175], ba: [10, 140], fl: [28, 8] },
    block: { lean: -4, fa: [20, 175], ba: [40, 178], fl: [18, -2], bl: [-20, -8] },
    hit: { lean: -22, head: -10, fa: [-20, 30], ba: [-40, 10], fl: [10, -4], bl: [-30, -12] },
    fall: { x: -10, y: 40, lean: -70, head: -20, fa: [-100, -60], ba: [-120, -90], fl: [40, 60], bl: [10, 40] },
    down: { x: -26, y: 40, lean: -90, head: -6, fa: [-150, -170], ba: [-170, -180], fl: [-80, -80], bl: [-95, -90] },
    special: { lean: 8, fa: [80, 70], ba: [60, 100], fl: [28, 4], bl: [-24, -8] },
    win: { y: 0, lean: 0, fa: [170, 180], ba: [20, 150], fl: [14, 0], bl: [-14, -2] },
    dizzy: { y: 2, lean: -8, head: -14, fa: [-10, 20], ba: [-20, 0], fl: [10, 0], bl: [-12, -4] },
  };

  // ── Drawing helpers ───────────────────────────────────
  const rad = a => a * Math.PI / 180;
  const along = (x, y, ang, len) => [x + Math.sin(rad(ang)) * len, y + Math.cos(rad(ang)) * len];
  const hexRGB = h => { const n = parseInt(h.length === 4 ? h.replace(/(.)/g, '$1$1').slice(1) : h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function shade(hex, k) { const [r, g, b] = hexRGB(hex); return `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`; }

  function limb(g, pts, w, color) {
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
  }
  function poly(g, pts, color) { g.fillStyle = color; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, p[0], p[1])); g.closePath(); g.fill(); }
  function circle(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function rect(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); }

  // ── One fighter in one pose ───────────────────────────
  function drawFighter(g, f, poseName, extra = {}) {
    const p = Object.assign({}, BASE, POSES[poseName] || {}, extra);
    const c = f.c, big = f.boss ? 1.2 : 1.06;
    g.save();
    if (big !== 1) { g.translate(FW / 2, GROUND); g.scale(big, big); g.translate(-FW / 2, -GROUND); }
    const thigh = 21, shin = 21, upper = 14, fore = 13;
    const hip = [FW / 2 - 2 + (p.x || 0), GROUND - 46 + p.y];
    const lean = p.lean;
    const neck = along(hip[0], hip[1], 180 + lean, 30);
    const head = along(neck[0], neck[1], 180 + lean + p.head, 9);
    const shF = along(neck[0], neck[1], 180 + lean, -2.5), shB = [shF[0] - 4, shF[1] + 1];
    const hipF = [hip[0] + 3, hip[1]], hipB = [hip[0] - 3, hip[1]];

    const leg = (h, a) => { const k = along(h[0], h[1], a[0], thigh); const fo = along(k[0], k[1], a[1], shin); return [h, k, fo]; };
    const arm = (s, a) => { const e = along(s[0], s[1], a[0], upper); const h = along(e[0], e[1], a[1], fore); return [s, e, h]; };
    const LF = leg(hipF, p.fl), LB = leg(hipB, p.bl), AF = arm(shF, p.fa), AB = arm(shB, p.ba);
    const lyingDown = poseName === 'down' || poseName === 'fall';

    // Long hair behind the head and shoulders
    if (['wavy', 'curly', 'straight'].includes(f.hair) && !lyingDown) {
      const len = f.hair === 'straight' ? 24 : 20;
      const top = [head[0] - 6, head[1] - 4];
      const pts = [top, [head[0] + 2, head[1] - 7]];
      for (let i = 0; i <= 6; i++) {  // the hair's outer edge, with waves or curls
        const t = i / 6, wob = (f.hair === 'straight' ? .6 : 1.6) * Math.sin(i * 2.2);
        pts.push([head[0] - 7 - t * 3 + wob, head[1] - 2 + t * len]);
      }
      pts.push([head[0] + 1, head[1] + len - 6], [head[0] - 1, head[1] + 4]);
      poly(g, pts, c.hair);
      for (let i = 1; i < 6; i++) rect(g, head[0] - 6 + Math.sin(i) * 1.5, head[1] + i * len / 6, 1, 3, c.hair2);
    }

    // Back limbs (a shade darker, for depth)
    const sleeveB = f.sleeves === 'long' ? shade(c.shirt, .8) : shade(c.skin, .82);
    limb(g, LB, 9, shade(c.pants, .85));
    rect(g, LB[2][0] - 4, LB[2][1] - 1, 10, 4, c.shoes);
    if (f.sleeves !== 'none') limb(g, [AB[0], AB[1]], 8, shade(c.shirt, .8));
    limb(g, AB, 7, f.sleeves === 'long' ? shade(c.shirt, .8) : sleeveB);
    if (f.sleeves === 'short') limb(g, [AB[0], along(AB[0][0], AB[0][1], p.ba[0], 7)], 9, shade(c.shirt, .8));
    circle(g, AB[2][0], AB[2][1], 4, shade(c.skin, .85));

    // Front leg, then the torso over the hips
    limb(g, LF, 10, c.pants);
    limb(g, [LF[0], LF[1]], 3, c.pants2);
    rect(g, LF[2][0] - 4, LF[2][1] - 1, 11, 4, c.shoes);
    const tw = f.boss ? 14 : 11.5, wb = f.boss ? 10 : 9;
    const n = along(neck[0], neck[1], 90 + lean, 1), hb = along(hip[0], hip[1], 90 + lean, 0);
    const side = (pt, w, ang) => along(pt[0], pt[1], 90 + ang, w);
    const torso = [side(n, tw, lean), side(n, -tw, lean), side(hb, -wb, lean), side(hb, wb, lean)];
    poly(g, torso, c.shirt);
    poly(g, [torso[1], side(n, -tw + 3, lean), side(hb, -wb + 3, lean), torso[2]], c.shirt2);
    drawPrint(g, f, neck, hip, lean);
    if (f.vest) {  // a padded vest, open at the front
      const vF = [side(n, tw, lean), side(n, 3, lean), side(hb, 2, lean), side(hb, wb, lean)];
      const vB = [side(n, -2, lean), side(n, -tw, lean), side(hb, -wb, lean), side(hb, -3, lean)];
      poly(g, vF, c.vest); poly(g, vB, c.vest);
      for (let t = .2; t < 1; t += .2) {
        const l = [neck[0] + (hip[0] - neck[0]) * t, neck[1] + (hip[1] - neck[1]) * t];
        limb(g, [along(l[0], l[1], 90 + lean, 3), along(l[0], l[1], 90 + lean, tw - 1)], 1, c.vest2);
        limb(g, [along(l[0], l[1], 90 + lean, -3), along(l[0], l[1], 90 + lean, -tw + 1)], 1, c.vest2);
      }
    }

    // Neck and head
    limb(g, [neck, head], 7, c.skin2);
    drawHead(g, f, head, p, lyingDown);

    // Front arm on top, with its sleeve
    if (f.sleeves === 'long') limb(g, AF, 8, c.shirt);
    else {
      limb(g, AF, 7, c.skin);
      if (f.sleeves === 'short') limb(g, [AF[0], along(AF[0][0], AF[0][1], p.fa[0], 7)], 9, c.shirt);
      if (f.tattoos === 'arms') { const m = along(AF[1][0], AF[1][1], p.fa[1], 6); rect(g, m[0] - 1, m[1] - 1, 3, 2, c.ink); }
    }
    if (f.tiedye) { const m = along(AF[0][0], AF[0][1], p.fa[0], 9); circle(g, m[0], m[1], 2.4, c.print3); }
    if (f.watch) { const w = along(AB[2][0], AB[2][1], p.ba[1] + 180, 3); rect(g, w[0] - 1, w[1] - 1, 3, 3, '#3a3a3e'); }
    if (f.bracelet) { const w = along(AF[2][0], AF[2][1], p.fa[1] + 180, 3); circle(g, w[0], w[1], 2.2, '#2a2a2a'); }
    if (f.boss) { for (let i = -1; i <= 1; i++) { const t = along(AF[2][0], AF[2][1], p.fa[1] + i * 22, 7); limb(g, [AF[2], t], 2, c.horn); } }
    circle(g, AF[2][0], AF[2][1], f.boss ? 5 : 4.4, c.skin);
    if (f.tattoos === 'fingers') rect(g, AF[2][0] - 1, AF[2][1] - 1, 2, 1, c.skin2);
    if (extra.tool) drawTool(g, f, AF, AB, p);
    g.restore();
  }

  function drawPrint(g, f, neck, hip, lean) {
    const c = f.c;
    const at = (t, dx) => { const pt = [neck[0] + (hip[0] - neck[0]) * t, neck[1] + (hip[1] - neck[1]) * t]; return along(pt[0], pt[1], 90 + lean, dx); };
    const [a] = [at(.18, 1)];
    switch (f.print) {
      case 'skull': {
        rect(g, a[0] - 3, a[1], 8, 15, c.print);
        circle(g, a[0] + 1, a[1] + 5, 3, c.print2); circle(g, a[0] + 1, a[1] + 4, 2.6, c.print);
        rect(g, a[0], a[1] + 4, 1, 1, c.shirt); rect(g, a[0] + 2, a[1] + 4, 1, 1, c.shirt);
        rect(g, a[0] - 2, a[1] + 11, 6, 2, c.print3);
        const h = at(.92, 0); circle(g, h[0] - 4, h[1], 2, c.print3); circle(g, h[0] + 5, h[1] - 1, 2, c.print3);
        break;
      }
      case 'logo': {
        for (let i = 0; i < 6; i++) rect(g, a[0] - 6 + i * 2.2, a[1] + 1 + (i % 2), 2, 4 + (i % 3), c.print);
        rect(g, a[0] - 6, a[1], 13, 1, c.print2);
        const b = at(.62, 0); poly(g, [[b[0] - 6, b[1]], [b[0] + 7, b[1]], [b[0] + 5, b[1] + 9], [b[0] - 5, b[1] + 9]], c.print2);
        circle(g, b[0], b[1] + 4, 2.4, c.print3); rect(g, b[0] - 1, b[1] + 3, 1, 1, '#e8d080');
        break;
      }
      case 'band': {
        rect(g, a[0] - 6, a[1] + 1, 13, 7, c.print);
        for (let i = 0; i < 5; i++) rect(g, a[0] - 5 + i * 2.5, a[1] + 2 + (i % 2), 2, 2, '#111');
        const b = at(.56, 0); rect(g, b[0] - 5, b[1], 11, 7, c.print3); rect(g, b[0] - 3, b[1] + 1, 6, 4, c.print2);
        const t = at(.86, 0); rect(g, t[0] - 5, t[1], 11, 2, c.print3);
        break;
      }
      case 'art': {  // a white artwork print, under the vest
        rect(g, a[0] - 3, a[1] + 1, 8, 16, c.print);
        for (let i = 0; i < 7; i++) rect(g, a[0] - 2 + (i * 3) % 6, a[1] + 2 + i * 2, 2, 1, c.print2);
        circle(g, a[0] + 1, a[1] + 6, 2, c.print2);
        break;
      }
      case 'pockets': {
        const l = at(.25, -4), r = at(.25, 5);
        rect(g, l[0] - 2, l[1], 5, 5, c.print2); rect(g, r[0] - 2, r[1], 5, 5, c.print2);
        for (let t = .1; t < .95; t += .2) { const b = at(t, 1); rect(g, b[0], b[1], 1, 1, c.print); }
        break;
      }
      default: {
        if (f.boss) {  // cracks of lava across the chest
          const b = at(.3, 0); limb(g, [[b[0] - 8, b[1]], [b[0] - 2, b[1] + 6], [b[0] + 4, b[1] + 2], [b[0] + 9, b[1] + 10]], 1.4, c.print);
          const d = at(.7, 0); limb(g, [[d[0] - 7, d[1] - 3], [d[0], d[1] + 2], [d[0] + 8, d[1] - 2]], 1.4, c.print2);
        } else { const b = at(.3, 0); rect(g, b[0] - 3, b[1], 7, 6, c.print); }
      }
    }
  }

  function drawHead(g, f, h, p, lying) {
    const c = f.c, [x, y] = h;
    if (f.boss) {  // a horned demon head with glowing eyes
      circle(g, x, y, 8, c.skin);
      poly(g, [[x - 5, y - 5], [x - 13, y - 16], [x - 10, y - 4]], c.horn);
      poly(g, [[x + 3, y - 7], [x + 9, y - 19], [x + 7, y - 5]], c.horn);
      rect(g, x + 2, y - 2, 4, 2, c.eye); rect(g, x - 3, y - 2, 3, 2, c.eye);
      poly(g, [[x - 2, y + 4], [x + 7, y + 3], [x + 5, y + 7], [x - 1, y + 7]], '#120202');
      rect(g, x, y + 4, 1, 2, c.horn); rect(g, x + 4, y + 4, 1, 2, c.horn);
      return;
    }
    // Face (facing right) with the back of the head on the left
    circle(g, x, y, 7, c.skin);
    rect(g, x - 7, y - 3, 3, 8, c.skin2);
    rect(g, x + 6, y, 2, 2, c.skin);  // nose
    // Eyes and a frown
    const ey = y - 1 + (lying ? 0 : 0);
    rect(g, x + 2, ey, 3, 1, '#16100c'); rect(g, x + 1, ey - 2, 5, 1, c.beard === '#000' ? '#111' : shade(c.hair, 1));
    // Beard
    switch (f.beard) {
      case 'full': poly(g, [[x - 2, y + 2], [x + 7, y + 2], [x + 6, y + 7], [x + 2, y + 9], [x - 3, y + 6]], c.beard); rect(g, x + 3, y + 4, 3, 1, shade(c.skin, .7)); break;
      case 'goatee': rect(g, x + 2, y + 3, 5, 1, c.beard); poly(g, [[x + 2, y + 5], [x + 6, y + 5], [x + 5, y + 9], [x + 3, y + 9]], c.beard); break;
      case 'chin': poly(g, [[x + 1, y + 5], [x + 6, y + 5], [x + 4, y + 10], [x + 2, y + 10]], c.beard); break;
      case 'stubble': for (let i = 0; i < 6; i++) rect(g, x + i, y + 4 + (i % 2), 1, 1, c.beard); break;
    }
    // Hair on top
    switch (f.hair) {
      case 'wavy': case 'curly': case 'straight':
        poly(g, [[x - 8, y + 1], [x - 8, y - 5], [x - 3, y - 8], [x + 4, y - 8], [x + 7, y - 4], [x + 3, y - 5], [x - 3, y - 3]], c.hair);
        if (f.hair !== 'straight') poly(g, [[x + 3, y - 3], [x + 6, y + 1], [x + 7, y + 8], [x + 4, y + 9]], c.hair);
        rect(g, x - 2, y - 7, 4, 1, c.hair2);
        break;
      case 'swept':  // long fringe swept over one side of the face
        poly(g, [[x - 8, y + 2], [x - 8, y - 5], [x - 2, y - 9], [x + 6, y - 8], [x + 9, y - 3], [x + 8, y + 3], [x + 5, y - 2], [x - 2, y - 4], [x - 5, y + 3]], c.hair);
        poly(g, [[x - 8, y + 1], [x - 6, y + 9], [x - 3, y + 2]], c.hair);
        rect(g, x + 1, y - 7, 5, 1, c.hair2);
        break;
      case 'short':
        poly(g, [[x - 8, y], [x - 7, y - 6], [x - 1, y - 9], [x + 5, y - 8], [x + 7, y - 4], [x + 2, y - 5], [x - 4, y - 2]], c.hair);
        break;
    }
    if (f.cap === 'back') {
      poly(g, [[x - 7, y - 3], [x - 5, y - 9], [x + 2, y - 10], [x + 7, y - 7], [x + 7, y - 4]], c.cap);
      rect(g, x - 12, y - 4, 6, 2, c.cap);  // the brim, backwards
      rect(g, x - 5, y - 5, 6, 1, c.cap2);
    }
    if (f.earring) circle(g, x - 2, y + 4, 1.2, '#c8c8d0');
    if (f.glasses) { g.strokeStyle = '#c8c8d0'; g.lineWidth = 1; g.strokeRect(Math.round(x + 1) + .5, Math.round(y - 2) + .5, 5, 3); rect(g, x - 5, y - 1, 6, 1, '#8a8a90'); }
  }

  // The instrument for the special move
  function drawTool(g, f, AF, AB, p) {
    const c = f.c, hand = AF[2];
    switch (f.tool) {
      case 'guitar': case 'bass': {
        const body = [hand[0] - 6, hand[1] + 6], neckEnd = along(body[0], body[1], 150, f.tool === 'bass' ? 30 : 26);
        limb(g, [body, neckEnd], 3, '#3a2a1e');
        poly(g, [[body[0] - 7, body[1] - 4], [body[0] + 4, body[1] - 6], [body[0] + 7, body[1] + 3], [body[0] - 2, body[1] + 8], [body[0] - 9, body[1] + 4]], f.tool === 'bass' ? '#7a1010' : '#101010');
        rect(g, body[0] - 2, body[1] - 1, 3, 3, '#c8c8c8');
        break;
      }
      case 'mic': {
        const m = along(hand[0], hand[1], p.fa[1], 4);
        limb(g, [hand, m], 3, '#222'); circle(g, m[0], m[1], 2.6, '#9a9aa0');
        break;
      }
      case 'sticks': {
        [AF[2], AB[2]].forEach((hd, i) => { const t = along(hd[0], hd[1], (i ? p.ba[1] : p.fa[1]) - 20, 13); limb(g, [hd, t], 1.6, '#e0c890'); });
        break;
      }
      case 'light': {
        const t = along(hand[0], hand[1], p.fa[1], 6);
        limb(g, [hand, t], 4, '#333'); circle(g, t[0], t[1], 2.4, '#d8ffe8');
        break;
      }
    }
  }

  // ── Pixel pass: crisp alpha, colours snapped to the palette, a dark outline ──
  function pixelate(cv, f) {
    const g = cv.getContext('2d'), img = g.getImageData(0, 0, cv.width, cv.height), d = img.data;
    const pal = [...new Set(Object.values(f.c))].map(hexRGB);
    pal.push([16, 16, 16], [34, 34, 34], [42, 42, 42], [200, 200, 200], [154, 154, 160], [58, 42, 30], [224, 200, 144], [122, 16, 16], [216, 255, 232], [51, 51, 51], [22, 16, 12], [232, 208, 128]);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 120) { d[i + 3] = 0; continue; }
      const a = d[i + 3] / 255; let best = 0, bd = 1e9;
      const r = d[i] / a, gg = d[i + 1] / a, b = d[i + 2] / a;
      for (let k = 0; k < pal.length; k++) { const q = pal[k], dd = (q[0] - r) ** 2 + (q[1] - gg) ** 2 + (q[2] - b) ** 2; if (dd < bd) { bd = dd; best = k; } }
      d[i] = pal[best][0]; d[i + 1] = pal[best][1]; d[i + 2] = pal[best][2]; d[i + 3] = 255;
    }
    const w = cv.width, h = cv.height, src = new Uint8ClampedArray(d);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3]) continue;
      const near = (x > 0 && src[i - 1]) || (x < w - 1 && src[i + 7]) || (y > 0 && src[i - w * 4 + 3]) || (y < h - 1 && src[i + w * 4 + 3]);
      if (near) { d[i] = 8; d[i + 1] = 4; d[i + 2] = 4; d[i + 3] = 255; }
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  // Every pose of a fighter, drawn once and kept
  const SPECIAL_POSE = { mic: 'special', guitar: 'special', bass: 'special', sticks: 'special', light: 'special', claws: 'punch1' };
  function build(f) {
    const frames = {};
    const make = (name, pose, extra) => {
      const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH;
      drawFighter(cv.getContext('2d'), f, pose, extra);
      frames[name] = pixelate(cv, f);
    };
    Object.keys(POSES).forEach(k => make(k, k));
    make('cast', SPECIAL_POSE[f.tool] || 'special', { tool: true });
    return frames;
  }

  // A portrait for the select screen: head and shoulders, bigger
  function portrait(f, size = 48) {
    const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH;
    drawFighter(cv.getContext('2d'), f, 'idle0');
    pixelate(cv, f);
    const out = document.createElement('canvas'); out.width = size; out.height = size;
    const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
    const top = f.boss ? 0 : 6;
    g.drawImage(cv, FW / 2 - 18, top, 36, 36, 0, 0, size, size);
    return out;
  }

  window.KombatSprites = { FW, FH, GROUND, ROSTER, SECRET, BOSS, POSES, build, portrait };
})();
