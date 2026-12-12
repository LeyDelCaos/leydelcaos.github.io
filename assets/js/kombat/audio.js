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

// Kombat of Chaos: every sound is made in the browser with the Web Audio API, with no files.
// Hits are noise bursts and falling tones; the music is an original chiptune riff in E minor
// (square-wave chugs, a lead and noise drums), until the band records one of its own riffs.
// Browsers only allow sound after the first key or tap, so wake() is called on input.
(() => {
  'use strict';
  let ctx = null, master = null, musicGain = null, muted = false, playing = false, timer = 0, step = 0, nextTime = 0;
  try { muted = localStorage.getItem('kombat-mute') === '1'; } catch {}

  function wake() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = .32; musicGain.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  let noiseBuf = null;
  function noise(t, dur, vol, freq = 1200, type = 'bandpass', out = master) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gn = ctx.createGain();
    src.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
    src.connect(f); f.connect(gn); gn.connect(out); src.start(t); src.stop(t + dur + .02);
  }
  function tone(t, dur, f0, f1, vol, type = 'square', out = master) {
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(gn); gn.connect(out); o.start(t); o.stop(t + dur + .02);
  }

  const SFX = {
    punch: t => { noise(t, .08, .5, 900); tone(t, .08, 180, 60, .3); },
    kick: t => { noise(t, .12, .55, 600); tone(t, .12, 140, 45, .35); },
    hit: t => { noise(t, .12, .7, 1500); tone(t, .1, 220, 70, .3, 'sawtooth'); },
    heavy: t => { noise(t, .25, .8, 500, 'lowpass'); tone(t, .25, 160, 35, .5); },
    block: t => { noise(t, .05, .4, 3000, 'highpass'); tone(t, .05, 900, 700, .1); },
    whoosh: t => noise(t, .1, .15, 2500, 'bandpass'),
    jump: t => tone(t, .12, 200, 420, .08),
    thud: t => { noise(t, .3, .6, 200, 'lowpass'); tone(t, .3, 90, 30, .4, 'sine'); },
    move: t => tone(t, .04, 660, 660, .06),
    select: t => { tone(t, .08, 520, 520, .1); tone(t + .08, .14, 780, 780, .1); },
    coin: t => { tone(t, .06, 988, 988, .12); tone(t + .06, .3, 1318, 1318, .12); },
    round: t => [0, .12, .24].forEach((d, i) => tone(t + d, .2, 220 * (i + 2), 220 * (i + 2), .1)),
    fight: t => { noise(t, .4, .5, 800); tone(t, .4, 110, 55, .35, 'sawtooth'); tone(t, .4, 165, 82, .25, 'square'); },
    ko: t => { tone(t, .9, 330, 40, .35, 'sawtooth'); noise(t, .6, .4, 400, 'lowpass'); },
    finish: t => [0, .2, .4].forEach(d => tone(t + d, .18, 98, 92, .3, 'sawtooth')),
    finisher: t => { noise(t, 1.4, .7, 300, 'lowpass'); tone(t, 1.4, 60, 30, .5, 'sawtooth'); },
    fire: t => noise(t, .2, .25, 700),
    vs: t => { tone(t, .5, 82, 82, .3, 'sawtooth'); noise(t, .5, .3, 300, 'lowpass'); },
    special: t => tone(t, .2, 300, 900, .1),
    shot_mic: t => { tone(t, .35, 600, 200, .2, 'sawtooth'); tone(t, .35, 610, 205, .15, 'square'); },
    shot_guitar: t => { tone(t, .3, 330, 330, .18, 'sawtooth'); tone(t, .3, 495, 494, .12, 'sawtooth'); noise(t, .3, .2, 2500); },
    shot_bass: t => { tone(t, .45, 55, 41, .45, 'sawtooth'); noise(t, .45, .4, 150, 'lowpass'); },
    shot_sticks: t => [0, .05, .1, .15].forEach(d => noise(t + d, .04, .35, 4000, 'highpass')),
    shot_light: t => tone(t, .25, 1200, 2400, .12, 'square'),
    shot_claws: t => { noise(t, .5, .5, 600); tone(t, .5, 120, 60, .3, 'sawtooth'); },
  };
  function play(name) {
    if (!ctx || muted || !SFX[name]) return;
    SFX[name](ctx.currentTime + .005);
  }

  // ── Music: 16 steps per bar, four bars, 168 BPM ──────
  // Notes as MIDI numbers; 0 is a rest. E2 = 40.
  const RIFF = [
    40, 40, 0, 40, 40, 0, 43, 0, 40, 40, 0, 46, 0, 45, 0, 43,
    40, 40, 0, 40, 40, 0, 43, 0, 40, 40, 0, 47, 46, 45, 43, 41,
    40, 40, 0, 40, 52, 0, 40, 40, 51, 0, 40, 40, 50, 0, 49, 0,
    40, 40, 0, 40, 40, 0, 43, 0, 45, 0, 46, 0, 47, 0, 46, 43,
  ];
  const LEAD = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    64, 0, 67, 0, 69, 0, 70, 69, 67, 0, 64, 0, 62, 0, 64, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    76, 0, 74, 0, 71, 0, 70, 0, 69, 0, 67, 0, 70, 69, 67, 64,
  ];
  const DRUMS = 'K.s.K.s.KKs.K.sk';  // K kick · s snare · k extra kick
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function schedule() {
    const spb = 60 / 168 / 4;
    while (nextTime < ctx.currentTime + .12) {
      const i = step % 64, t = nextTime;
      if (RIFF[i]) { tone(t, spb * .9, hz(RIFF[i]), hz(RIFF[i]), .22, 'square', musicGain); tone(t, spb * .9, hz(RIFF[i] + 7), hz(RIFF[i] + 7), .1, 'square', musicGain); }
      if (LEAD[i]) tone(t, spb * 1.8, hz(LEAD[i]), hz(LEAD[i]), .08, 'square', musicGain);
      const d = DRUMS[i % 16];
      if (d === 'K' || d === 'k') tone(t, .12, 120, 40, .5, 'sine', musicGain);
      if (d === 's') noise(t, .14, .45, 1800, 'bandpass', musicGain);
      noise(t, .03, .08, 8000, 'highpass', musicGain);  // hi-hat on every step
      nextTime += spb; step++;
    }
  }
  function music(on) {
    if (!ctx) return;
    if (on && !playing) { playing = true; nextTime = ctx.currentTime + .05; timer = setInterval(schedule, 25); }
    if (!on && playing) { playing = false; clearInterval(timer); }
  }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('kombat-mute', muted ? '1' : '0'); } catch {}
    if (master) master.gain.value = muted ? 0 : .5;
  }
  function stop() { music(false); if (ctx) ctx.close(); ctx = null; }

  window.KombatAudio = { wake, play, music, toggleMute, stop };
})();
