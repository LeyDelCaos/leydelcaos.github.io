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

// Kombat of Chaos: a one-on-one fighting game in the style of the early-90s arcades, hidden
// in the site. Plain canvas at 384×224, scaled up with crisp pixels. Fighters come from
// sprites.js, sounds and music from audio.js. Screens: title → mode → select → (ladder) →
// VS → fight → … The text of each language comes from the page (#kombat-text).
(() => {
  'use strict';
  const S = window.KombatSprites, A = window.KombatAudio;
  const W = 384, H = 224, FLOOR = 200, STAGE = 640;
  const cv = document.getElementById('kombat');
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  let T = {};
  try { T = JSON.parse(document.getElementById('kombat-text').textContent); } catch {}
  const tx = (k, fb) => (T[k] || fb || k).toUpperCase();

  // ── Bitmap font, 5×7, with accents drawn on top ───────
  const GLYPH = {
    A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010',
    G: '0E11101711110F', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
    M: '111B1515111111', N: '11111915131111', O: '0E11111111110E', P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211',
    S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111',
    Y: '11110A04040404', Z: '1F01020408101F', 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E',
    4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C',
    '!': '04040404040004', '?': '0E110102040004', '.': '00000000000C0C', ',': '000000000C0408', ':': '000C0C000C0C00', '-': '0000001F000000',
    "'": '04040800000000', '/': '01010204081010', '¡': '04000404040404', '¿': '0400040810110E', '+': '0004041F040400', '(': '02040808080402',
    ')': '08040202020408', '·': '00000004000000', '*': '00150E1F0E1500', '<': '02040810080402', '>': '08040201020408', ' ': '00000000000000',
  };
  const ACCENT = { 'Á': ['A', 'acute'], 'É': ['E', 'acute'], 'Í': ['I', 'acute'], 'Ó': ['O', 'acute'], 'Ú': ['U', 'acute'], 'Ñ': ['N', 'tilde'], 'Ã': ['A', 'tilde'],
    'Õ': ['O', 'tilde'], 'Â': ['A', 'circ'], 'Ê': ['E', 'circ'], 'Ô': ['O', 'circ'], 'Ü': ['U', 'dia'], 'Ç': ['C', 'cedil'], 'À': ['A', 'grave'] };
  const MARK = { acute: [[3, -2], [2, -1]], grave: [[1, -2], [2, -1]], tilde: [[1, -2], [2, -2], [3, -1], [4, -2]], circ: [[2, -2], [1, -1], [3, -1]], dia: [[1, -1], [3, -1]], cedil: [[2, 7], [1, 8]] };
  function text(str, x, y, color = '#fff', sc = 1, align = 'left', shadow = '#000') {
    str = String(str).toUpperCase();
    const w = str.length * 6 * sc - sc;
    let cx = align === 'center' ? Math.round(x - w / 2) : align === 'right' ? x - w : x;
    const draw = (col, ox, oy) => {
      g.fillStyle = col;
      let px = cx;
      for (const ch of str) {
        const [base, mark] = ACCENT[ch] || [ch, null];
        const hex = GLYPH[base] || GLYPH['?'];
        for (let r = 0; r < 7; r++) {
          const bits = parseInt(hex.substr(r * 2, 2), 16);
          for (let c = 0; c < 5; c++) if (bits & (16 >> c)) g.fillRect(px + c * sc + ox, y + r * sc + oy, sc, sc);
        }
        if (mark) MARK[mark].forEach(([c, r]) => g.fillRect(px + c * sc + ox, y + r * sc + oy, sc, sc));
        px += 6 * sc;
      }
    };
    if (shadow) draw(shadow, sc, sc);
    draw(color, 0, 0);
    return w;
  }
  // Text with a fire gradient, for titles
  function fireText(str, x, y, sc, align = 'center') {
    text(str, x, y, '#300', sc, align, null);
    const grad = g.createLinearGradient(0, y, 0, y + 7 * sc);
    grad.addColorStop(0, '#fff3a0'); grad.addColorStop(.45, '#ff9a1a'); grad.addColorStop(1, '#c4100c');
    g.save(); text(str, x - sc, y - sc, grad, sc, align, '#1a0000'); g.restore();
  }

  // ── Input: keyboard, gamepads and the touch pad, merged per player ──
  const KEYS = [
    { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], punch: ['KeyJ'], kick: ['KeyK'], block: ['KeyL'], special: ['KeyI'], start: ['Enter', 'Space'] },
    { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], punch: ['Numpad1', 'Comma'], kick: ['Numpad2', 'Period'], block: ['Numpad3', 'Slash'], special: ['Numpad5', 'Semicolon'], start: ['NumpadEnter'] },
  ];
  const BTN = ['left', 'right', 'up', 'down', 'punch', 'kick', 'block', 'special', 'start'];
  const held = new Set(), tapped = new Set(), touch = {}, pulse = {};  // tapped, pulse: a press shorter than a frame still counts once
  const pads = [{}, {}], prev = [{}, {}];
  let typed = '';
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Escape') { leave(); return; }
    if (e.code === 'KeyM') A.toggleMute();
    held.add(e.code); tapped.add(e.code);
    if (e.key.length === 1) typed = (typed + e.key.toUpperCase()).slice(-12);
    A.wake();
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  document.querySelectorAll('[data-pad]').forEach(b => {
    const k = b.dataset.pad;
    const on = e => { e.preventDefault(); touch[k] = pulse[k] = true; b.classList.add('on'); A.wake(); };
    const off = e => { e.preventDefault(); touch[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });
  cv.addEventListener('pointerdown', () => { A.wake(); if (scene === 'title') touch.tapStart = true; });

  // In one-player mode both keyboard sides, the touch pad and any gamepad drive player 1
  function readInput() {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    for (let p = 0; p < 2; p++) {
      const s = {};
      const sides = two ? [p] : [0, 1];
      BTN.forEach(b => { s[b] = sides.some(i => KEYS[i][b].some(k => held.has(k) || tapped.has(k))); });
      if (p === 0 || !two) BTN.forEach(b => { s[b] = s[b] || !!touch[b] || !!pulse[b]; });
      if (p === 0 && touch.tapStart) { s.start = true; touch.tapStart = false; }
      const pad = two ? gp[p] : gp[0];
      if (pad) {
        const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, bt = i => pad.buttons[i] && pad.buttons[i].pressed;
        s.left ||= ax < -.5 || bt(14); s.right ||= ax > .5 || bt(15); s.up ||= ay < -.5 || bt(12); s.down ||= ay > .5 || bt(13);
        s.punch ||= bt(0); s.kick ||= bt(1); s.block ||= bt(2) || bt(5) || bt(7); s.special ||= bt(3); s.start ||= bt(9);
      }
      const hit = {};
      BTN.forEach(b => { hit[b] = s[b] && !prev[p][b]; });
      prev[p] = s; pads[p] = { ...s, hit };
    }
    BTN.forEach(b => { pulse[b] = false; });
    tapped.clear();
  }
  const any = k => pads[0].hit[k] || pads[1].hit[k];

  // ── The stage: a volcanic valley in three layers ──────
  const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(1066);
  function layer(w, draw) { const c = document.createElement('canvas'); c.width = w; c.height = H; draw(c.getContext('2d')); return c; }
  const sky = layer(W, c => {
    for (let y = 0; y < H; y++) { const t = y / H; c.fillStyle = `rgb(${(20 + t * 70) | 0},${(4 + t * 10) | 0},${(6 + t * 4) | 0})`; c.fillRect(0, y - y % 4, W, 4); }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(255,200,160,.25)'; c.fillRect(rnd() * W | 0, rnd() * 90 | 0, 1, 1); }
  });
  const mount = (w, base, peak, col, lava, seed) => layer(w, c => {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    let y = base;
    for (let x = 0; x <= w; x += 8) { y = Math.max(peak, Math.min(base, y + (rnd() - .5) * 26)); c.lineTo(x, y); }
    c.lineTo(w, H); c.fill();
    if (lava) for (let i = 0; i < seed; i++) {
      let x = rnd() * w, yy = base - rnd() * (base - peak) * .6;
      c.fillStyle = i % 3 ? '#ff5a10' : '#ffb030';
      for (let k = 0; k < 14; k++) { c.fillRect(x | 0, yy | 0, 2, 2); x += (rnd() - .5) * 4; yy += 2; }
    }
  });
  const far = mount(STAGE * .5 + W, 150, 70, '#2a0a0a', true, 10);
  const mid = mount(STAGE * .75 + W, 168, 110, '#160505', true, 14);
  const floorL = layer(STAGE + W, c => {
    c.fillStyle = '#0e0606'; c.fillRect(0, 172, STAGE + W, H);
    for (let x = 0; x < STAGE + W; x += 24) for (let y = 176; y < H; y += 12) {
      c.fillStyle = (x / 24 + y / 12) % 2 ? '#1c0f0c' : '#170b09'; c.fillRect(x + (y % 24 ? 12 : 0), y, 23, 11);
    }
    for (let i = 0; i < 30; i++) { c.fillStyle = '#ff4a0a'; let x = rnd() * (STAGE + W), y = 178 + rnd() * 40; for (let k = 0; k < 6; k++) { c.fillRect(x | 0, y | 0, 2, 1); x += 2; y += (rnd() - .5) * 3; } }
  });
  const embers = Array.from({ length: 40 }, () => ({ x: rnd() * W, y: rnd() * H, s: .2 + rnd() * .6 }));
  function drawStage(cam, t) {
    g.drawImage(sky, 0, 0);
    g.drawImage(far, -cam * .3, 0);
    // The lava lake between the mountains, glowing
    for (let y = 160; y < 174; y += 2) {
      const k = .5 + .5 * Math.sin(t / 20 + y);
      g.fillStyle = `rgb(${200 + 55 * k | 0},${(60 + 70 * k) | 0},10)`; g.fillRect(0, y, W, 2);
    }
    g.drawImage(mid, -cam * .6, 0);
    g.drawImage(floorL, -cam, 0);
    embers.forEach(e => {
      e.y -= e.s; e.x += Math.sin((t + e.y) / 30) * .2;
      if (e.y < 0) { e.y = H; e.x = Math.random() * W; }
      g.fillStyle = e.s > .5 ? '#ffb030' : '#ff5a10'; g.fillRect(e.x | 0, e.y | 0, 1, 1);
    });
  }

  // ── Moves ─────────────────────────────────────────────
  // start/active/recover in frames (60 per second) · hit box from the fighter's centre, ahead:
  // x, w and from the ground: y, h · dmg · kb push · type: high | mid | low · down: knocks down
  const MOVES = {
    punch: { pose: ['punch0', 'punch1'], start: 4, active: 4, recover: 9, x: 6, w: 30, y: 64, h: 18, dmg: 5, kb: 2.2, type: 'high', sfx: 'punch' },
    kick: { pose: ['kick0', 'kick1'], start: 7, active: 5, recover: 14, x: 8, w: 36, y: 46, h: 26, dmg: 8, kb: 3, type: 'mid', sfx: 'kick' },
    lowkick: { pose: ['crouch', 'lowkick'], start: 6, active: 4, recover: 12, x: 6, w: 38, y: 0, h: 16, dmg: 6, kb: 2, type: 'low', sfx: 'kick', crouch: true },
    uppercut: { pose: ['crouch', 'uppercut'], start: 7, active: 5, recover: 22, x: 2, w: 28, y: 40, h: 54, dmg: 13, kb: 3, type: 'mid', down: true, sfx: 'heavy', crouch: true },
    airkick: { pose: ['kick1', 'kick1'], start: 3, active: 30, recover: 0, x: 4, w: 32, y: 10, h: 40, dmg: 9, kb: 3, type: 'high', sfx: 'kick', air: true },
    airpunch: { pose: ['punch1', 'punch1'], start: 3, active: 30, recover: 0, x: 4, w: 28, y: 36, h: 30, dmg: 7, kb: 2, type: 'high', sfx: 'punch', air: true },
    special: { pose: ['cast', 'cast'], start: 14, active: 1, recover: 20, sfx: 'special', projectile: true },
  };
  // Each instrument's projectile: speed, damage, size, low (must be jumped) and how it looks
  const SHOTS = {
    mic: { speed: 4, dmg: 10, w: 18, h: 26, y: 56, look: 'wave', color: '#7ac8ff' },
    guitar: { speed: 5, dmg: 10, w: 22, h: 12, y: 66, look: 'bolt', color: '#fff17a' },
    bass: { speed: 3.4, dmg: 12, w: 26, h: 14, y: 0, low: true, look: 'quake', color: '#ff7a1a' },
    sticks: { speed: 5.5, dmg: 9, w: 14, h: 14, y: 64, look: 'sticks', color: '#e0c890' },
    light: { speed: 7, dmg: 11, w: 30, h: 8, y: 70, look: 'beam', color: '#3cff8c' },
    claws: { speed: 4.2, dmg: 14, w: 20, h: 20, y: 56, look: 'fire', color: '#ff4a0a' },
  };

  // ── A fighter ─────────────────────────────────────────
  const cache = {};
  const framesOf = f => cache[f.id] || (cache[f.id] = S.build(f));
  function Fighter(def, x, facing, cpu, level = 0) {
    const boss = !!def.boss;
    return { def, frames: framesOf(def), x, y: 0, vx: 0, vy: 0, facing, cpu, level, boss,
      hp: 100, maxHp: boss ? 150 : 100, power: boss ? 1.3 : 1, state: 'idle', t: 0, move: null, hitDone: false,
      cooldown: 0, stun: 0, wins: 0, ai: { think: 0, plan: 'wait' }, ash: 0 };
  }
  const grounded = f => f.y >= 0;
  const busy = f => ['attack', 'hit', 'fall', 'down', 'getup', 'win', 'dizzy', 'dead', 'finished', 'lose'].includes(f.state);

  function startMove(f, name) {
    const m = MOVES[name];
    if (m.projectile && f.cooldown > 0) return;
    f.state = 'attack'; f.move = name; f.t = 0; f.hitDone = false;
    if (!m.air) f.vx = 0;
    A.play('whoosh');
  }

  function control(f, inp, foe) {
    if (f.stun > 0) f.stun--;
    if (f.cooldown > 0) f.cooldown--;
    if (busy(f) && f.state !== 'attack') return;
    if (f.state === 'attack') {
      // a move in the air ends on landing
      return;
    }
    const fwd = f.facing > 0 ? inp.right : inp.left, back = f.facing > 0 ? inp.left : inp.right;
    if (!grounded(f)) {  // in the air: a jump kick or punch
      if (inp.hit.kick) startMove(f, 'airkick'); else if (inp.hit.punch) startMove(f, 'airpunch');
      return;
    }
    if (inp.hit.special) { startMove(f, 'special'); return; }
    if (inp.down) {
      if (inp.hit.punch) { startMove(f, 'uppercut'); return; }
      if (inp.hit.kick) { startMove(f, 'lowkick'); return; }
      f.state = inp.block ? 'cblock' : 'crouch'; f.vx = 0; return;
    }
    if (inp.block) { f.state = 'block'; f.vx = 0; return; }
    if (inp.hit.punch) { startMove(f, 'punch'); return; }
    if (inp.hit.kick) { startMove(f, 'kick'); return; }
    if (inp.up) { f.state = 'jump'; f.vy = -7.2; f.vx = fwd ? 2.6 * f.facing : back ? -2.2 * f.facing : 0; A.play('jump'); return; }
    if (fwd) { f.state = 'walk'; f.vx = 1.9 * f.facing; }
    else if (back) { f.state = 'walk'; f.vx = -1.5 * f.facing; }
    else { f.state = 'idle'; f.vx = 0; }
  }

  // The computer opponent: watches the distance and reacts, sharper further up the ladder
  function cpuInput(f, foe) {
    const inp = { hit: {} }, d = Math.abs(foe.x - f.x), ai = f.ai;
    const skill = Math.min(.92, .38 + f.level * .12 + (f.boss ? .15 : 0));
    const press = k => { inp[k] = true; inp.hit[k] = true; };
    const toward = foe.x > f.x ? 'right' : 'left', away = foe.x > f.x ? 'left' : 'right';
    if (foe.state === 'dizzy' || foe.state === 'down') return inp;
    // Block or jump what is coming
    const threat = foe.state === 'attack' && d < 70 && foe.t < (MOVES[foe.move].start + 2);
    const shot = shots.find(s => s.owner !== f && Math.abs(s.x - f.x) < 80 && Math.sign(s.vx) === Math.sign(f.x - s.x));
    if (shot && Math.random() < skill * .2) { if (SHOTS[shot.kind].low) press('up'); else inp.block = true; if (shot.kind !== 'bass') inp.down = SHOTS[shot.kind].y > 50 && Math.random() < .3; return inp; }
    if (threat && Math.random() < skill * .55) { inp.block = true; inp.down = foe.move === 'lowkick'; return inp; }
    if (--ai.think <= 0) {
      ai.think = 8 + (Math.random() * (30 - skill * 20)) | 0;
      const r = Math.random();
      if (d > 150) ai.plan = r < .35 + skill * .2 ? 'shoot' : 'close';
      else if (d > 46) ai.plan = r < .55 ? 'close' : r < .7 ? 'shoot' : r < .82 ? 'jumpin' : 'wait';
      else ai.plan = r < .3 ? 'punch' : r < .5 ? 'kick' : r < .62 ? 'low' : r < .74 ? 'upper' : r < .86 ? 'back' : 'block';
    }
    switch (ai.plan) {
      case 'close': inp[toward] = true; if (d < 44) ai.plan = 'punch'; break;
      case 'shoot': if (f.cooldown <= 0) press('special'); ai.plan = 'wait'; break;
      case 'jumpin': press('up'); inp[toward] = true; ai.plan = 'airkick'; break;
      case 'airkick': if (!grounded(f) && d < 60) { press('kick'); ai.plan = 'wait'; } break;
      case 'punch': if (d < 44) press('punch'); else inp[toward] = true; break;
      case 'kick': if (d < 52) press('kick'); else inp[toward] = true; break;
      case 'low': inp.down = true; if (d < 50) press('kick'); break;
      case 'upper': inp.down = true; if (d < 36) press('punch'); else { inp.down = false; inp[toward] = true; } break;
      case 'back': inp[away] = true; break;
      case 'block': inp.block = true; break;
    }
    return inp;
  }

  // Boxes, in world coordinates (y up from the floor)
  function body(f) {
    const low = ['crouch', 'cblock'].includes(f.state) || (f.state === 'attack' && MOVES[f.move].crouch);
    return { x: f.x - 12, w: 24, y: -f.y, h: low ? 50 : f.state === 'down' ? 18 : 82 };
  }
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  function update(f, foe) {
    f.t++;
    // Physics
    if (!grounded(f) || f.vy < 0) {
      f.vy += .38; f.y += f.vy; f.x += f.vx;
      if (f.y >= 0) {
        f.y = 0; f.vy = 0;
        if (f.state === 'fall') { f.state = 'down'; f.t = 0; f.vx = 0; A.play('thud'); shake = 6; }
        else if (f.state === 'jump' || (f.state === 'attack' && MOVES[f.move].air)) { f.state = 'idle'; f.vx = 0; }
      }
    } else if (['walk', 'hit'].includes(f.state)) f.x += f.vx;
    if (f.state === 'hit') { f.vx *= .85; if (f.t > 14) f.state = 'idle'; }
    if (f.state === 'down' && f.t > 50 && f.hp > 0) { f.state = 'getup'; f.t = 0; }
    if (f.state === 'getup' && f.t > 12) f.state = 'idle';
    // A move: hit box during its active frames, the projectile when it fires
    if (f.state === 'attack') {
      const m = MOVES[f.move];
      if (f.t === m.start && m.projectile) fire(f);
      const active = f.t >= m.start && f.t < m.start + m.active;
      if (active && !m.projectile && !f.hitDone) {
        const hb = { x: f.facing > 0 ? f.x + m.x : f.x - m.x - m.w, w: m.w, y: -f.y + m.y, h: m.h };
        if (overlap(hb, body(foe)) && !['down', 'fall', 'dead', 'finished'].includes(foe.state)) { f.hitDone = true; strike(f, foe, m.dmg * f.power, m); }
      }
      if (!m.air && f.t >= m.start + m.active + m.recover) f.state = 'idle';
    }
    // Face the other fighter when free
    if (grounded(f) && !busy(f) && f.state !== 'attack') f.facing = foe.x > f.x ? 1 : -1;
  }

  function strike(att, def, dmg, m) {
    const blocking = (def.state === 'block' && m.type !== 'low') || (def.state === 'cblock');
    if (blocking) {
      def.hp = Math.max(0, def.hp - dmg * .12 * (100 / def.maxHp));
      def.x += att.facing * m.kb * 1.4; A.play('block'); spark(def, '#9ad0ff'); return;
    }
    def.hp = Math.max(0, def.hp - dmg * (100 / def.maxHp));
    A.play(m.sfx === 'heavy' || m.down ? 'heavy' : 'hit'); spark(def, '#ff3020'); blood(def, att.facing, m.down ? 10 : 5);
    hitStop = m.down ? 8 : 4;
    if (def.hp <= 0) { knockout(att, def); return; }
    if (m.down || !grounded(def)) { def.state = 'fall'; def.t = 0; def.vy = -5.5; def.vx = att.facing * 2.6; }
    else { def.state = 'hit'; def.t = 0; def.vx = att.facing * m.kb; }
    def.facing = -att.facing;
  }

  // Projectiles
  let shots = [];
  function fire(f) {
    const kind = f.def.tool, s = SHOTS[kind];
    shots.push({ owner: f, kind, x: f.x + f.facing * 26, y: s.y, vx: s.speed * f.facing, t: 0 });
    f.cooldown = 70; A.play('shot_' + kind);
  }
  function updateShots(fs) {
    shots.forEach(s => {
      s.x += s.vx; s.t++;
      const def = fs.find(f => f !== s.owner), k = SHOTS[s.kind];
      const box = { x: s.x - k.w / 2, w: k.w, y: s.y, h: k.h };
      if (!s.dead && !['down', 'fall', 'dead', 'finished'].includes(def.state) && overlap(box, body(def))) {
        s.dead = true;
        const blocking = (def.state === 'block' && !k.low) || def.state === 'cblock';
        if (blocking) { def.hp = Math.max(0, def.hp - k.dmg * .15); A.play('block'); spark(def, '#9ad0ff'); }
        else strike(s.owner, def, k.dmg * s.owner.power, { kb: 2.5, type: k.low ? 'low' : 'mid', down: s.kind === 'bass' || s.kind === 'claws', sfx: 'heavy' });
      }
      const other = shots.find(o => o !== s && o.owner !== s.owner && !o.dead && Math.abs(o.x - s.x) < 14);
      if (other) { s.dead = other.dead = true; spark({ x: s.x, y: -s.y - 20 }, '#fff'); A.play('block'); }
    });
    shots = shots.filter(s => !s.dead && s.x > -40 && s.x < STAGE + 40);
  }
  function drawShot(s, cam) {
    const k = SHOTS[s.kind], x = s.x - cam, y = FLOOR - s.y - k.h, dir = Math.sign(s.vx), t = s.t;
    g.fillStyle = k.color;
    switch (k.look) {
      case 'wave': for (let i = 0; i < 3; i++) { const r = 6 + i * 5 + (t % 6); g.globalAlpha = 1 - i * .3; g.fillRect(x + dir * i * 5, y + k.h / 2 - r, 2, r * 2); } g.globalAlpha = 1; break;
      case 'bolt': { let px = x - dir * 11, py = y + 6; for (let i = 0; i < 8; i++) { const ny = y + 6 + ((i + t) % 2 ? -4 : 4); g.fillRect(Math.min(px, px + dir * 3), Math.min(py, ny), 3, Math.abs(ny - py) + 2); px += dir * 3; py = ny; } break; }
      case 'quake': for (let i = 0; i < 5; i++) { const h = 4 + ((i * 7 + t) % 10); g.fillStyle = i % 2 ? '#ffb030' : k.color; g.fillRect(x - 13 + i * 5, FLOOR - h, 4, h); } break;
      case 'sticks': for (let i = 0; i < 2; i++) { const a = t * .4 + i * Math.PI / 2, c = Math.cos(a) * 7, d = Math.sin(a) * 7; g.strokeStyle = k.color; g.lineWidth = 2; g.beginPath(); g.moveTo(x - c, y + 7 - d); g.lineTo(x + c, y + 7 + d); g.stroke(); } break;
      case 'beam': g.fillRect(x - 15, y + 2, 30, 4); g.fillStyle = '#d8ffe8'; g.fillRect(x - 15, y + 3, 30, 2); break;
      case 'fire': for (let i = 0; i < 6; i++) { g.fillStyle = ['#ffb030', '#ff4a0a', '#c4100c'][i % 3]; const r = 9 - i; g.fillRect(x - dir * i * 3 - r / 2, y + 10 - r / 2 + Math.sin(t + i) * 2, r, r); } break;
    }
  }

  // Sparks and blood (it is an arcade game of its time, after all)
  let parts = [];
  function spark(f, col) { for (let i = 0; i < 8; i++) parts.push({ x: f.x, y: FLOOR + f.y - 66, vx: (Math.random() - .5) * 4, vy: (Math.random() - .7) * 4, life: 14, col, g: .1 }); }
  function blood(f, dir, n) { for (let i = 0; i < n; i++) parts.push({ x: f.x, y: FLOOR + f.y - 70, vx: dir * (1 + Math.random() * 3), vy: -2 - Math.random() * 3, life: 50, col: i % 2 ? '#a00808' : '#d01010', g: .25, floor: true }); }
  function drawParts(cam) {
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--;
      if (p.floor && p.y > FLOOR + 2) { p.y = FLOOR + 2; p.vx = 0; p.vy = 0; }
      g.fillStyle = p.col; g.fillRect((p.x - cam) | 0, p.y | 0, 2, 2);
    });
    parts = parts.filter(p => p.life > 0);
  }

  // ── Drawing a fighter ─────────────────────────────────
  function poseOf(f) {
    const t = f.t;
    switch (f.state) {
      case 'idle': return frameTime % 40 < 20 ? 'idle0' : 'idle1';
      case 'walk': return 'walk' + (Math.floor(frameTime / 7) % 4);
      case 'crouch': case 'cblock': return 'crouch';
      case 'block': return 'block';
      case 'jump': return 'jump';
      case 'attack': { const m = MOVES[f.move]; return t < m.start ? m.pose[0] : m.pose[1]; }
      case 'hit': return 'hit';
      case 'fall': return 'fall';
      case 'down': case 'dead': case 'finished': return 'down';
      case 'getup': return 'crouch';
      case 'win': return 'win';
      case 'dizzy': return 'dizzy';
      case 'lose': return 'down';
    }
    return 'idle0';
  }
  function drawFighter(f, cam) {
    const img = f.frames[poseOf(f)], x = Math.round(f.x - cam), y = Math.round(FLOOR + f.y);
    // Shadow
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x - 16, FLOOR - 1, 32, 3);
    g.save();
    if (f.ash) g.globalAlpha = Math.max(0, 1 - f.ash / 60);
    g.translate(x, y);
    if (f.facing < 0) g.scale(-1, 1);
    const hipX = S.FW / 2 - 2;
    g.drawImage(img, -hipX, -S.GROUND);
    if (f.state === 'dizzy') {  // stars over the head
      for (let i = 0; i < 3; i++) { const a = frameTime / 10 + i * 2.1; g.fillStyle = '#ffd23a'; g.fillRect(Math.cos(a) * 10 - 1, -104 + Math.sin(a) * 3, 2, 2); }
    }
    g.restore();
    if (f.ash) {  // burning away into ash
      for (let i = 0; i < 4; i++) parts.push({ x: f.x + (Math.random() - .5) * 30, y: FLOOR - Math.random() * 90, vx: (Math.random() - .5), vy: -1 - Math.random(), life: 30, col: Math.random() < .5 ? '#3a3030' : '#ff5a10', g: -.02 });
    }
  }

  // ── HUD ───────────────────────────────────────────────
  function bar(f, x, flip) {
    const w = 150, pct = f.hp / 100;
    g.fillStyle = '#000'; g.fillRect(x - 1, 9, w + 2, 12);
    g.fillStyle = '#7a0a0a'; g.fillRect(x, 10, w, 10);
    g.fillStyle = pct > .3 ? '#2ec44a' : '#e0c020';
    const fw = Math.round(w * pct);
    g.fillRect(flip ? x + w - fw : x, 10, fw, 10);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(flip ? x + w - fw : x, 10, fw, 2);
    text(f.def.name, flip ? x + w : x, 23, '#fff', 1, flip ? 'right' : 'left');
    for (let i = 0; i < f.wins; i++) { const mx = flip ? x + w - 8 - i * 10 : x + i * 10; g.fillStyle = '#ffd23a'; g.fillRect(mx, 33, 7, 7); g.fillStyle = '#c4100c'; g.fillRect(mx + 2, 35, 3, 3); }
  }

  // ── Game state ────────────────────────────────────────
  let scene = 'title', sceneT = 0, frameTime = 0, two = false, menu = 0;
  let pick = [0, 1], picked = [false, false], ladder = [], stageN = 0;
  let fighters = [], round = 1, timer = 99, timerTick = 0, phase = '', phaseT = 0, cam = 128, shake = 0, hitStop = 0, banner = null, finisher = 0;
  let unlocked = false;
  try { unlocked = localStorage.getItem('kombat-secret') === '1'; } catch {}
  const roster = () => unlocked ? [...S.ROSTER, S.SECRET] : S.ROSTER;
  // Portraits: Rafael Oteiza's arcade portraits of the members, pixelated, or else the
  // fighter's own drawn head (El Caos, Deivid21, or while a photo is loading)
  const portraits = {}, photos = {};
  const photoBase = document.body.dataset.photos;
  if (photoBase) S.ROSTER.forEach(f => { const im = new Image(); im.onload = () => { photos[f.id] = pixelPhoto(im); }; im.src = photoBase + f.id + '.webp'; });
  function pixelPhoto(im) {
    const small = document.createElement('canvas'); small.width = small.height = 40;
    const sg = small.getContext('2d'), side = Math.min(im.naturalWidth, im.naturalHeight);
    sg.drawImage(im, (im.naturalWidth - side) / 2, 0, side, side, 0, 0, 40, 40);
    const out = document.createElement('canvas'); out.width = out.height = 48;
    const og = out.getContext('2d'); og.imageSmoothingEnabled = false; og.drawImage(small, 0, 0, 48, 48);
    return out;
  }
  const portraitOf = f => photos[f.id] || portraits[f.id] || (portraits[f.id] = S.portrait(f, 48));

  function go(s) { scene = s; sceneT = 0; menu = 0; }

  function leave() { A.stop(); location.href = document.body.dataset.home || '/'; }

  function newMatch(p1, p2, cpu, level) {
    fighters = [Fighter(p1, cam + 120, 1, false), Fighter(p2, cam + 264, -1, cpu, level)];
    round = 1; startRound();
  }
  function startRound() {
    cam = (STAGE - W) / 2;
    fighters.forEach((f, i) => Object.assign(f, { x: cam + (i ? 264 : 120), y: 0, vx: 0, vy: 0, hp: 100, state: 'idle', t: 0, facing: i ? -1 : 1, cooldown: 0, ash: 0 }));
    shots = []; parts = []; timer = 99; timerTick = 0; finisher = 0;
    phase = 'intro'; phaseT = 0;
    banner = { text: tx('round', 'Round') + ' ' + round, t: 0 };
    A.play('round');
    go('fight');
  }

  function knockout(att, def) {
    const deciding = att.wins + 1 >= 2;
    if (deciding) {
      // The deciding round: the loser stands dazed, and the winner can finish them
      def.state = 'dizzy'; def.t = 0; def.vx = 0; def.hp = 0;
      if (grounded(att)) { att.state = 'idle'; att.vx = 0; }  // the blow that won doesn't count as the end
      phase = 'finish'; phaseT = 0; banner = { text: tx('finish_it', 'Finish it!'), t: 0, color: '#ff3020' };
      A.play('finish');
    } else {
      def.state = 'fall'; def.vy = -5; def.vx = att.facing * 2.5; def.t = 0;
      endRound(att);
    }
  }
  function endRound(winner) {
    phase = 'ko'; phaseT = 0;
    const loser = fighters.find(f => f !== winner);
    winner.wins++;
    const perfect = winner.hp >= 100;
    banner = { text: winner ? (perfect ? tx('perfect', 'Total chaos') : tx('ko', 'K.O.')) : tx('time', 'Time'), t: 0, color: perfect ? '#ffd23a' : '#ff3020' };
    A.play('ko');
    winner.state = 'win'; winner.t = 0; winner.vx = 0;
    if (loser.state !== 'finished' && loser.state !== 'fall') loser.state = 'lose';
    roundWinner = winner;
  }
  let roundWinner = null;

  function caosFinal(att, def) {
    finisher = 1; phase = 'finisher'; phaseT = 0;
    banner = { text: tx('finisher', 'Caos final'), t: 0, color: '#ffb030' };
    A.play('finisher');
    def.state = 'dizzy';
  }

  function fightFrame() {
    const [a, b] = fighters;
    if (hitStop > 0) { hitStop--; return; }
    phaseT++;
    if (phase === 'intro') {
      if (phaseT === 70) { banner = { text: tx('fight', 'Fight!'), t: 0, color: '#ff3020' }; A.play('fight'); }
      if (phaseT > 110) { phase = 'play'; banner = null; }
    }
    const inputs = [pads[0], b.cpu ? cpuInput(b, a) : pads[1]];
    if (phase === 'play') {
      fighters.forEach((f, i) => control(f, inputs[i], fighters[1 - i]));
      if (++timerTick >= 60) { timerTick = 0; timer--; }
      if (timer <= 0) {  // time out: the one with more health wins the round
        const w = a.hp === b.hp ? null : a.hp > b.hp ? a : b;
        if (w) { endRound(w); banner.text = tx('time', 'Time'); } else { phase = 'ko'; phaseT = 0; banner = { text: tx('time', 'Time'), t: 0 }; roundWinner = null; }
      }
    }
    if (phase === 'finish') {
      const w = fighters.find(f => f.state !== 'dizzy'), l = fighters.find(f => f.state === 'dizzy');
      const wi = fighters.indexOf(w), inp = w.cpu ? cpuInput(w, l) : inputs[wi];
      // Down + Special: CAOS FINAL. Any other hit: an ordinary K.O.
      if ((w.cpu && phaseT === 60) || (!w.cpu && inp.down && inp.hit && inp.hit.special)) caosFinal(w, l);
      else {
        control(w, inp, l);
        if (w.state === 'attack' && w.hitDone) { l.state = 'fall'; l.vy = -5; l.vx = w.facing * 2.5; l.t = 0; endRound(w); }
        if (phaseT > 240) { l.state = 'fall'; l.vy = -3; l.vx = 0; l.t = 0; endRound(w); }
      }
    }
    if (phase === 'finisher') {
      const w = fighters.find(f => f.state !== 'dizzy' && f.state !== 'finished'), l = fighters.find(f => f !== w);
      if (phaseT > 40) { l.state = 'finished'; l.ash++; if (phaseT % 6 === 0) A.play('fire'); }
      if (phaseT === 40) { shake = 30; }
      if (phaseT > 150) { endRound(w); banner = { text: tx('finisher', 'Caos final'), t: 0, color: '#ffb030' }; }
    }
    fighters.forEach((f, i) => update(f, fighters[1 - i]));
    updateShots(fighters);
    // Keep fighters apart, inside the stage and on screen
    const [l, r] = a.x < b.x ? [a, b] : [b, a];
    if (r.x - l.x < 26 && grounded(l) && grounded(r)) { const push = (26 - (r.x - l.x)) / 2; l.x -= push; r.x += push; }
    fighters.forEach(f => { f.x = Math.max(20, Math.min(STAGE - 20, f.x)); });
    const midX = (a.x + b.x) / 2;
    cam += (Math.max(0, Math.min(STAGE - W, midX - W / 2)) - cam) * .1;
    fighters.forEach(f => { f.x = Math.max(cam + 16, Math.min(cam + W - 16, f.x)); });
    if (phase === 'ko' && phaseT > 200) {
      const champ = fighters.find(f => f.wins >= 2);
      if (champ) matchOver(champ);
      else { round++; startRound(); }
    }
  }

  function fightDraw() {
    const sx = shake > 0 ? (Math.random() - .5) * shake / 2 : 0;
    if (shake > 0) shake--;
    g.save(); g.translate(sx | 0, 0);
    drawStage(cam, frameTime);
    if (phase === 'finisher' && phaseT > 30) {  // a column of lava under the loser
      const l = fighters.find(f => f.state === 'finished' || f.state === 'dizzy'), x = l.x - cam;
      const h = Math.min(FLOOR, (phaseT - 30) * 8);
      for (let i = 0; i < 6; i++) { g.fillStyle = ['#ffb030', '#ff5a10', '#c4100c'][i % 3]; g.fillRect(x - 18 + i * 6 + Math.sin(frameTime / 3 + i) * 2, FLOOR - h, 6, h); }
      g.fillStyle = 'rgba(255,90,10,.25)'; g.fillRect(-10, 0, W + 20, H);
    }
    fighters.slice().sort((p, q) => (p.state === 'attack') - (q.state === 'attack')).forEach(f => drawFighter(f, cam));
    shots.forEach(s => drawShot(s, cam));
    drawParts(cam);
    g.restore();
    bar(fighters[0], 12, false); bar(fighters[1], W - 162, true);
    text(String(Math.max(0, timer)).padStart(2, '0'), W / 2, 8, '#ffd23a', 2, 'center');
    if (banner) {
      banner.t++;
      const sc = banner.t < 6 ? 6 - banner.t + 3 : 3;
      fireText(banner.text, W / 2, 84 - sc * 2, sc);
    }
    if (phase === 'ko' && phaseT > 70 && roundWinner) text(roundWinner.def.name + ' ' + tx('wins', 'wins'), W / 2, 130, '#fff', 2, 'center');
    if (phase === 'finish' && !fighters.find(f => f.state !== 'dizzy').cpu && frameTime % 30 < 20) text(tx('finisher_hint', 'Down + special'), W / 2, 130, '#ffd23a', 1, 'center');
  }

  function matchOver(champ) {
    const human = fighters[0];
    if (!two) {
      if (champ === human) {
        stageN++;
        if (stageN >= ladder.length) {  // beat the boss: the ending, and the secret fighter
          const fresh = !unlocked; unlocked = true;
          try { localStorage.setItem('kombat-secret', '1'); } catch {}
          endingNew = fresh; go('ending'); return;
        }
        go('ladder'); return;
      }
      go('continue'); return;
    }
    go('select'); picked = [false, false];
  }
  let endingNew = false;

  // ── Screens ───────────────────────────────────────────
  const logo = new Image(); logo.src = document.body.dataset.logo || '';
  function title() {
    drawStage(sceneT * .3 % (STAGE - W), frameTime);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, W, H);
    if (logo.complete && logo.naturalWidth) { const lw = 150, lh = lw * logo.naturalHeight / logo.naturalWidth; g.drawImage(logo, (W - lw) / 2, 4, lw, lh); }
    fireText('KOMBAT', W / 2, 114, 5);
    text(tx('of_chaos', 'of Chaos'), W / 2, 154, '#ffd23a', 2, 'center');
    if (frameTime % 60 < 40) text(tx('insert_coin', 'Insert coin'), W / 2, 182, '#fff', 1, 'center');
    text(tx('press_start', 'Press start'), W / 2, 194, '#aaa', 1, 'center');
    text('(C) 2026 LEY DEL CAOS', W / 2, 212, '#666', 1, 'center', null);
    if (any('start') || any('punch')) { A.play('coin'); A.music(true); go('mode'); }
  }
  function modeMenu() {
    drawStage(64, frameTime); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, H);
    fireText('KOMBAT', W / 2, 30, 3);
    const items = [tx('one_player', '1 player'), tx('two_players', '2 players'), tx('how_to_play', 'How to play'), tx('exit', 'Exit')];
    items.forEach((it, i) => text((menu === i ? '> ' : '  ') + it, W / 2 - 60, 90 + i * 22, menu === i ? '#ffd23a' : '#ccc', 2));
    if (any('down')) { menu = (menu + 1) % items.length; A.play('move'); }
    if (any('up')) { menu = (menu + items.length - 1) % items.length; A.play('move'); }
    if (any('start') || any('punch')) {
      A.play('select');
      if (menu === 0) { two = false; picked = [false, true]; go('select'); }
      else if (menu === 1) { two = true; picked = [false, false]; go('select'); }
      else if (menu === 2) go('howto');
      else leave();
    }
  }
  function howto() {
    g.fillStyle = '#0a0404'; g.fillRect(0, 0, W, H);
    fireText(tx('how_to_play', 'How to play'), W / 2, 12, 2);
    const lines = (T.howto || [
      'P1: W A S D  MOVE · J PUNCH · K KICK', 'L BLOCK · I SPECIAL', 'P2: ARROWS · 1 2 3 5 ON THE NUMPAD',
      'DOWN + PUNCH: UPPERCUT', 'DOWN + KICK: LOW KICK', 'DOWN + BLOCK: LOW BLOCK',
      'AT THE END: DOWN + SPECIAL = CAOS FINAL', 'M: SOUND · ESC: BACK TO THE SITE']);
    lines.forEach((l, i) => text(l, 20, 46 + i * 18, i % 3 === 0 ? '#ffd23a' : '#ddd'));
    if (frameTime % 60 < 40) text(tx('press_start', 'Press start'), W / 2, 206, '#fff', 1, 'center');
    if (any('start') || any('punch') || any('kick')) go('mode');
  }
  function select() {
    g.fillStyle = '#0a0404'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 4) { g.fillStyle = `rgba(120,10,10,${.15 + .1 * Math.sin((y + frameTime) / 12)})`; g.fillRect(0, y, W, 2); }
    fireText(tx('select', 'Choose your fighter'), W / 2, 10, 2);
    const list = roster(), cols = 3, cell = 56, gx = W / 2 - (cols * cell) / 2, gy = 40;
    const slots = [...list, ...(unlocked ? [] : [null])];
    slots.forEach((f, i) => {
      const x = gx + (i % cols) * cell, y = gy + Math.floor(i / cols) * cell;
      g.fillStyle = '#1a0a0a'; g.fillRect(x, y, cell - 4, cell - 4);
      if (f) g.drawImage(portraitOf(f), x + 2, y + 2, cell - 8, cell - 8);
      else { text('?', x + (cell - 4) / 2, y + 16, '#555', 3, 'center', null); }
      [0, 1].forEach(p => {
        if ((p === 1 && !two) || pick[p] !== i) return;
        if (frameTime % 20 < 14 || picked[p]) { g.strokeStyle = p ? '#3c9cff' : '#ff3030'; g.lineWidth = 2; g.strokeRect(x - 1 + p * 2, y - 1 + p * 2, cell - 2 - p * 4, cell - 2 - p * 4); }
        text(p ? '2P' : '1P', x + (p ? cell - 18 : 2), y + cell - 14, p ? '#3c9cff' : '#ff3030', 1);
      });
    });
    // The picked fighters, big, at the sides
    [0, 1].forEach(p => {
      if (p === 1 && !two) return;
      const f = list[pick[p]]; if (!f) return;
      const fr = framesOf(f)[picked[p] ? 'win' : 'idle0'];
      g.save(); g.translate(p ? W - 46 : 46, 196); if (p) g.scale(-1, 1); g.drawImage(fr, -(S.FW / 2 - 2), -S.GROUND); g.restore();
      text(f.name, p ? W - 46 : 46, 202, '#fff', 1, 'center');
      text(tx('role_' + f.role, f.role), p ? W - 46 : 46, 212, '#aaa', 1, 'center', null);
    });
    if (!unlocked) text(tx('locked', '? ? ?'), W / 2, gy + 2 * cell + 4, '#555', 1, 'center', null);
    // Typing the band's secret word on this screen unlocks the hidden fighter too
    if (typed.endsWith('DEIVID') && !unlocked) { unlocked = true; typed = ''; A.play('finisher'); try { localStorage.setItem('kombat-secret', '1'); } catch {} }
    [0, 1].forEach(p => {
      if (picked[p] || (p === 1 && !two)) return;
      const inp = pads[p], n = list.length;
      if (inp.hit.right) { pick[p] = (pick[p] + 1) % n; A.play('move'); }
      if (inp.hit.left) { pick[p] = (pick[p] + n - 1) % n; A.play('move'); }
      if (inp.hit.down) { pick[p] = Math.min(n - 1, pick[p] + cols); A.play('move'); }
      if (inp.hit.up) { pick[p] = Math.max(0, pick[p] - cols); A.play('move'); }
      if (inp.hit.punch || inp.hit.start) { picked[p] = true; A.play('select'); }
    });
    if (any('kick') && !picked[0]) go('mode');
    if (picked[0] && (picked[1] || !two)) {
      if (sceneT > 0 && !selectDone) { selectDone = sceneT; }
      if (selectDone && sceneT - selectDone > 40) {
        selectDone = 0;
        if (two) { vs = [list[pick[0]], list[pick[1]]]; go('vs'); }
        else {
          const others = S.ROSTER.filter(f => f.id !== list[pick[0]].id).sort(() => Math.random() - .5);
          ladder = [...others.slice(0, 4), S.BOSS]; stageN = 0; go('ladder');
        }
      }
    }
  }
  let selectDone = 0, vs = null;
  function ladderScreen() {
    g.fillStyle = '#0a0404'; g.fillRect(0, 0, W, H);
    fireText(tx('your_destiny', 'Your destiny'), W / 2, 10, 2);
    const me = roster()[pick[0]];
    ladder.forEach((f, i) => {
      const y = 178 - i * 34, x = W / 2 - 20, done = i < stageN, now = i === stageN;
      g.fillStyle = now ? '#5a1010' : '#1a0a0a'; g.fillRect(x - 2, y - 2, 44, 32);
      g.drawImage(portraitOf(f), x + 6, y, 28, 28);
      if (done) { g.strokeStyle = '#c4100c'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y + 28); g.moveTo(x + 40, y); g.lineTo(x, y + 28); g.stroke(); }
      text(f.name, x + 50, y + 10, now ? '#ffd23a' : '#888');
    });
    if (sceneT > 120 || ((any('start') || any('punch')) && sceneT > 20)) { vs = [me, ladder[stageN]]; go('vs'); }
  }
  function vsScreen() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const k = Math.min(1, sceneT / 20);
    [0, 1].forEach(p => {
      const f = vs[p];
      g.drawImage(portraitOf(f), (p ? W - 20 - 120 * k : 20 - 120 + 120 * k), 50, 120, 120);
      text(f.name, p ? W - 80 : 80, 180, '#fff', 2, 'center');
    });
    if (sceneT > 20) fireText('VS', W / 2, 96, 5);
    if (sceneT === 1) A.play('vs');
    if (sceneT > 110) {
      newMatch(vs[0], vs[1], !two, stageN);
    }
  }
  function continueScreen() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const n = 9 - Math.floor(sceneT / 60);
    fireText(tx('continue', 'Continue?'), W / 2, 60, 3);
    text(String(Math.max(0, n)), W / 2, 110, '#fff', 5, 'center');
    if (any('start') || any('punch')) { vs = [roster()[pick[0]], ladder[stageN]]; go('vs'); }
    if (n < 0) { go('gameover'); }
  }
  function gameOver() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    fireText(tx('game_over', 'Game over'), W / 2, 96, 4);
    if (sceneT > 180 || (sceneT > 30 && (any('start') || any('punch')))) go('title');
  }
  function ending() {
    drawStage(64, frameTime); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, H);
    const me = roster()[pick[0]];
    const fr = framesOf(me).win; g.drawImage(fr, 30, 196 - S.GROUND);
    fireText(tx('congrats', 'Chaos is yours'), W / 2 + 30, 30, 2);
    const lines = T.ending || ['EL CAOS HA CAIDO.', 'LA LEY DEL CAOS SIGUE EN PIE.', 'GRACIAS POR JUGAR.'];
    lines.forEach((l, i) => text(l, W / 2 + 30, 70 + i * 16, '#ddd', 1, 'center'));
    if (endingNew) text(tx('unlocked', 'Secret fighter unlocked'), W / 2 + 30, 140, frameTime % 30 < 20 ? '#3cff8c' : '#1e6a40', 1, 'center');
    if (sceneT > 240 && (any('start') || any('punch'))) go('title');
  }

  // ── Loop ──────────────────────────────────────────────
  const SCENES = { title, mode: modeMenu, howto, select, ladder: ladderScreen, vs: vsScreen, continue: continueScreen, gameover: gameOver, ending };
  let last = 0, acc = 0;
  function loop(now) {
    acc += Math.min(100, now - (last || now)); last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      readInput(); frameTime++; sceneT++;
      if (scene === 'fight') fightFrame();
      else { g.save(); SCENES[scene](); g.restore(); }
    }
    if (scene === 'fight') fightDraw();
    requestAnimationFrame(loop);
  }
  // Pause the music when the tab is hidden
  document.addEventListener('visibilitychange', () => { if (document.hidden) A.music(false); else if (scene !== 'title') A.music(true); });
  requestAnimationFrame(loop);
  window.KombatDebug = { get scene() { return scene; }, get fighters() { return fighters; }, go, newMatch, S };
})();
