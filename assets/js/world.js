/*
 * Copyright (C) 2006 - 2026 Ley del Caos
 * Copyright (C) 2017 - 2026 Deivid Ignacio Parra (Deivid21)
 * Copyright (C) 2026 Rafael Oteiza (RafaOteiza)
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

// Chaos Mode: a volcanic valley drawn behind the page with WebGL, no libraries. The camera
// travels down the valley as the page scrolls and leans toward the pointer; lava veins light
// up when the mode is switched on. The scene and its shader come from Rafael Oteiza's (RafaOteiza)
// "Inferno World" page, used with his permission.
//
// The mode is a switch in the settings menu, saved in localStorage ("chaos": on/off). With
// no saved choice it starts on for desktops and off for phones and tablets. It never runs
// in the light theme, waits for the home intro to end, draws one still frame for visitors
// who asked for reduced motion, and stops while the tab is hidden. Without WebGL the page
// simply keeps its plain background.
(() => {
  'use strict';
  const root = document.documentElement;
  const toggle = document.querySelector('[data-chaos-toggle]');
  const canvas = document.createElement('canvas');
  canvas.className = 'chaos-world';
  canvas.setAttribute('aria-hidden', 'true');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1024px) and (pointer: fine)');

  let wanted;
  try { wanted = localStorage.getItem('chaos'); } catch { wanted = null; }
  wanted = wanted ? wanted === 'on' : desktop.matches;

  // ── The scene ──────────────────────────────────────────
  const VERTEX = 'attribute vec2 a_position; void main() { gl_Position = vec4(a_position, 0., 1.); }';
  const FRAGMENT = `
    precision highp float;
    uniform vec2 u_resolution, u_mouse;
    uniform float u_time, u_scroll, u_chaos;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float s = 0., a = .5;
      for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.65, 1.12, -1.12, 1.65) * p + 13.2; a *= .5; }
      return s;
    }

    // A winding valley framed by jagged ridges
    float ridge(vec2 p) { return 1. - abs(noise(p) * 2. - 1.); }
    float terrain(vec2 p) {
      float center = 2.3 * sin(p.y * .064);
      float side = smoothstep(2.8, 13., abs(p.x - center));
      float peaks = pow(ridge(p * vec2(.18, .12)), 2.8);
      float detail = fbm(p * .55);
      return .35 + detail * .75 + side * (2.4 + peaks * 7.5 + detail * 2.3) + .16 * noise(p * 3.);
    }
    vec3 normal(vec3 p) {
      float e = .045;
      return normalize(vec3(terrain(p.xz - vec2(e, 0)) - terrain(p.xz + vec2(e, 0)), 2. * e,
                            terrain(p.xz - vec2(0, e)) - terrain(p.xz + vec2(0, e))));
    }

    // Clouds over a faint red horizon
    vec3 sky(vec3 rd, vec3 ro) {
      vec2 q = rd.xz * 3.8 / max(.23, rd.y + .64) + vec2(ro.z * .012, u_time * .021);
      float c = fbm(q + fbm(q * .57));
      float c2 = fbm(q * 2. + vec2(u_time * .027, 0.));
      float clouds = smoothstep(.28, .76, c * .72 + c2 * .28);
      float horizon = exp(-abs(rd.y + .025) * 5.);
      vec3 col = mix(vec3(.009, .011, .013), vec3(.095, .091, .087), clouds);
      return col + vec3(.067, .014, .004) * horizon * (.35 + clouds) * (.45 + u_chaos * .8);
    }

    void main() {
      vec2 uv = (2. * gl_FragCoord.xy - u_resolution) / u_resolution.y;
      float z = u_scroll * 49.;
      vec3 ro = vec3(1.1 * sin(z * .064) + u_mouse.x * .22, 3.5 + .25 * sin(z * .085) + u_mouse.y * .10, z);
      vec3 f = normalize(vec3(u_mouse.x * .13, .13 + u_mouse.y * .06, 1.));
      vec3 r = normalize(cross(vec3(0, 1, 0), f)), up = cross(f, r);
      vec3 rd = normalize(f * 1.45 + r * uv.x + up * uv.y);
      vec3 atmosphere = sky(rd, ro);
      vec3 col = atmosphere;

      // Ray march the height field
      float dist = .30;
      bool hit = false;
      vec3 p = ro;
      for (int i = 0; i < 96; i++) {
        p = ro + rd * dist;
        float d = p.y - terrain(p.xz);
        if (d < .035) { hit = true; break; }
        dist += clamp(d * .34, .055, 1.7);
        if (dist > 88.) break;
      }

      // Basalt with lava veins on the slopes, fading into fog
      if (hit) {
        vec3 n = normal(p);
        float tex = fbm(p.xz * 3.7);
        float grit = noise(p.xz * 16.);
        float light = max(0., dot(n, normalize(vec3(-.65, .75, -.28))));
        float side = smoothstep(2.8, 9., abs(p.x - 2.3 * sin(p.z * .064)));
        float stratum = noise(p.xz * vec2(.50, .16) + vec2(tex * .65));
        float vein = abs(stratum - .49);
        float mask = smoothstep(.52, .77, noise(p.xz * .23 + 9.)) * smoothstep(.25, .75, side);
        float ember = (1. - smoothstep(.005, .025, vein)) * mask;
        float glow = exp(-vein * 33.) * mask;
        float flicker = .82 + .18 * sin(u_time * .95 + p.z * .3);
        vec3 basalt = vec3(.017, .019, .021) + vec3(.145, .139, .132) * light * (.30 + tex) + vec3(.025) * grit;
        basalt *= .58 + tex * .65;
        float heat = (.22 + .58 * u_chaos) * flicker;
        vec3 fire = vec3(.70, .07, .009) * glow * .45 + vec3(.94, .25, .035) * ember * .80;
        col = basalt + fire * heat;
        col = mix(col, atmosphere, (1. - exp(-dist * .040)) * .90);
      }

      // Slow smoke, thicker at the horizon and the sides
      float c = fbm(vec2(uv.x * 2.1 + u_time * .019, uv.y * 3.1 + z * .012));
      float c2 = fbm(vec2(uv.x * 3.4 - u_time * .016, uv.y * 5.2 + z * .018));
      float plume = smoothstep(.34, .76, c * .65 + c2 * .35);
      float edge = smoothstep(.48, 1.65, abs(uv.x));
      float lower = 1. - smoothstep(-.70, -.12, uv.y);
      float smoke = plume * (.13 + .13 * u_chaos) * (.45 + .55 * max(edge, lower));
      col = mix(col, vec3(.12, .112, .105) + vec3(.07, .012, .003) * u_chaos, smoke);

      // Rising embers
      vec2 sp = uv * vec2(29., 22.);
      sp.y -= u_time * (.18 + u_chaos * .29);
      sp.x += sin(u_time * .21 + sp.y * .16) * .7;
      vec2 cell = floor(sp), v = fract(sp) - vec2(hash(cell + 2.), hash(cell + 17.));
      float spark = exp(-dot(v, v) * 950.) * step(.965 - .035 * u_chaos, hash(cell));
      col += spark * vec3(.75, .16, .025) * (.22 + .48 * u_chaos) * (.18 + .82 * max(edge, lower));

      // Darker middle, where the page's text sits
      col *= 1. - (1. - smoothstep(.32, 1.65, abs(uv.x))) * .28;
      gl_FragColor = vec4(col * .92, 1.);
    }`;

  let gl = null, uniforms = null, failed = false, lost = false;
  let running = false, raf = 0, last = 0, time = 0;
  let progress = 0, scroll = 0, mouse = [0, 0], smooth = [0, 0];
  let heat = 0, scale = .85, frames = 0, sample = 0;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  function init() {
    if (gl || failed) return !!gl;
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
      if (!gl) throw new Error('WebGL unavailable');
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(program, 'a_position');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      uniforms = {};
      ['resolution', 'time', 'scroll', 'chaos', 'mouse'].forEach(n => { uniforms[n] = gl.getUniformLocation(program, 'u_' + n); });
      return true;
    } catch (e) {
      console.warn('Chaos Mode off:', e.message);
      gl = null; failed = true;
      return false;
    }
  }

  function resize() {
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.25);
    const w = Math.max(1, Math.min(innerWidth < 760 ? 700 : 1500, Math.round(innerWidth * dpr * scale)));
    canvas.width = w;
    canvas.height = Math.max(1, Math.round(w * innerHeight / innerWidth));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function render() {
    if (!gl || lost) return;
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.scroll, scroll);
    gl.uniform1f(uniforms.chaos, heat);
    gl.uniform2f(uniforms.mouse, smooth[0], smooth[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function tick(now) {
    if (!running) return;
    const dt = last ? Math.min((now - last) / 1000, .06) : .016;
    last = now;
    time += dt;
    const k = 1 - Math.exp(-dt * 4);
    scroll += (progress - scroll) * k;
    smooth[0] += (mouse[0] - smooth[0]) * k;
    smooth[1] += (mouse[1] - smooth[1]) * k;
    heat += (1 - heat) * k * .5;  // the lava lights up over a few seconds
    render();
    // Lower the resolution while the device can't keep 24 frames per second
    frames++;
    if (!sample) sample = now;
    if (now - sample > 3000) {
      if (frames * 1000 / (now - sample) < 24 && scale > .36) { scale = Math.max(.36, scale * .8); resize(); }
      frames = 0; sample = now;
    }
    raf = requestAnimationFrame(tick);
  }

  // ── When to draw ───────────────────────────────────────
  const allowed = () => wanted && root.dataset.theme !== 'light' && !root.classList.contains('intro');

  function update() {
    if (toggle) toggle.disabled = root.dataset.theme === 'light';
    const show = allowed() && !lost && init();
    if (show && !canvas.isConnected) { document.body.prepend(canvas); resize(); onScroll(); void canvas.offsetWidth; }  // reflow, so it fades in
    root.classList.toggle('chaos', show);
    if (!show || document.hidden) { stop(); return; }
    if (reduced.matches) { stop(); heat = 1; scroll = progress; smooth = [0, 0]; render(); return; }
    if (!running) { running = true; last = 0; sample = 0; frames = 0; raf = requestAnimationFrame(tick); }
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function onScroll() {
    progress = Math.min(1, Math.max(0, scrollY / Math.max(1, root.scrollHeight - innerHeight)));
    if (!running && root.classList.contains('chaos')) { scroll = progress; render(); }
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { resize(); onScroll(); if (!running) render(); }, { passive: true });
  addEventListener('pointermove', e => { mouse = [(e.clientX / innerWidth - .5) * 2, (.5 - e.clientY / innerHeight) * 2]; }, { passive: true });
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; update(); });
  canvas.addEventListener('webglcontextrestored', () => { gl = null; lost = false; update(); });
  // The theme toggle and the end of the home intro change <html>'s attributes
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });

  // ── The switch in the settings menu ────────────────────
  if (toggle) {
    const label = () => toggle.setAttribute('aria-checked', String(wanted));
    label();
    toggle.addEventListener('click', () => {
      wanted = !wanted;
      if (wanted) heat = 0;
      try { localStorage.setItem('chaos', wanted ? 'on' : 'off'); } catch {}
      label();
      update();
    });
  }

  update();
})();
