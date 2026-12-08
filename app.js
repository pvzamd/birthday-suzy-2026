/* Happy Birthday Suzy · 10 · 12 · 2026
 *
 * One stanza of the poem per scene, one picture per line.
 * The words are in poem.js. This file draws the pictures.
 *
 *   tap right, →, space : next line        tap left, ← : back
 *   a                   : autoplay         #3.2 in the address : scene 3, line 2
 */
(() => {
'use strict';

const POEM = window.POEM;
const NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONO = '"Share Tech Mono", ui-monospace, monospace';

const C = {
  cyan: '#39e6ff', magenta: '#ff3fb4', gold: '#ffc65c', green: '#5cffb1',
  orange: '#ff9a3c', violet: '#a08bff', white: '#f2eeff',
};
// space, mind, reality, power, time, soul
const STONES = ['#4d8dff', '#ffd23f', '#ff3355', '#b44bff', '#2bff88', '#ff8a1f'];

// ---------- helpers ----------

const $ = (q, r = document) => r.querySelector(q);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function attrs(el, a) {
  for (const k in a) {
    const v = a[k];
    if (v == null || v === false) continue;
    if (k === 'style') {
      for (const p in v) p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p]);
    } else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v);
  }
  return el;
}
const add = (el, kids) => { el.append(...kids.flat(9).filter(k => k != null)); return el; };
const h = (tag, a = {}, ...kids) => add(attrs(document.createElement(tag), a), kids);
const s = (tag, a = {}, ...kids) => add(attrs(document.createElementNS(NS, tag), a), kids);

// a seeded random, so every visit draws the same sky
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// timers and animation loops that all stop when a scene leaves
function life() {
  let dead = false, raf = 0;
  const timers = new Set(), loops = [], bye = [];
  const tick = t => { if (dead) return; for (const f of loops) f(t); raf = requestAnimationFrame(tick); };
  return {
    get dead() { return dead; },
    after(ms, fn) { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); },
    loop(fn) { loops.push(fn); if (!raf) raf = requestAnimationFrame(tick); },
    onkill(fn) { bye.push(fn); },
    kill() { dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); bye.forEach(f => f()); },
  };
}

const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`;
};
const circlePath = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const sparklePath = r => `M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}Z`;
// place a 400×400 drawing centred on (x, y) at scale k
const at = (x, y, k) => `translate(${x - 200 * k}px, ${y - 200 * k}px) scale(${k})`;
const spin = (dur, cx = 0, cy = 0, rev = false) => s('animateTransform', {
  attributeName: 'transform', type: 'rotate', dur: `${dur}s`, repeatCount: 'indefinite',
  from: `${rev ? 360 : 0} ${cx} ${cy}`, to: `${rev ? 0 : 360} ${cx} ${cy}`,
});

function svgIn(root, viewBox = '0 0 400 400') {
  const el = s('svg', { class: 'vis', viewBox, 'aria-hidden': 'true' });
  root.append(el);
  return el;
}

function canvasIn(root, L) {
  const cv = h('canvas', { class: 'cv' });
  root.append(cv);
  const box = { ctx: cv.getContext('2d'), w: 1, h: 1, onfit: null };
  const fit = () => {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    box.w = Math.max(1, root.offsetWidth);
    box.h = Math.max(1, root.offsetHeight);
    cv.width = Math.round(box.w * d);
    cv.height = Math.round(box.h * d);
    box.ctx.setTransform(d, 0, 0, d, 0, 0);
    if (box.onfit) box.onfit();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(root);
  fit();
  L.onkill(() => ro.disconnect());
  return box;
}

function glowDot(ctx, x, y, r, col, a) {
  if (a <= 0 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${clamp(a, 0, 1)})`);
  g.addColorStop(.22, hexA(col, a * .85));
  g.addColorStop(1, hexA(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// shared SVG filters and gradients
(() => {
  const glow = (id, sd) => s('filter', { id, filterUnits: 'userSpaceOnUse', x: -60, y: -60, width: 520, height: 520 },
    s('feGaussianBlur', { stdDeviation: sd, result: 'b' }),
    s('feMerge', {}, s('feMergeNode', { in: 'b' }), s('feMergeNode', { in: 'SourceGraphic' })));
  const radial = (id, stops) => s('radialGradient', { id },
    stops.map(([o, c, a]) => s('stop', { offset: o, 'stop-color': c, 'stop-opacity': a })));
  document.body.prepend(s('svg', { class: 'svgdefs', 'aria-hidden': 'true' }, s('defs', {},
    glow('glow', 2.4),
    glow('glow2', 6),
    s('filter', { id: 'fuzz', x: '-10%', y: '-10%', width: '120%', height: '120%' },
      s('feTurbulence', { type: 'fractalNoise', baseFrequency: '.03', numOctaves: 2, seed: 4, result: 'n' },
        s('animate', { attributeName: 'baseFrequency', values: '.03;.055;.022;.045;.03', dur: '1.3s', repeatCount: 'indefinite' })),
      s('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 18, xChannelSelector: 'R', yChannelSelector: 'G' })),
    radial('coreGold', [[0, '#ffffff', 1], [.16, '#ffe2a0', .95], [.42, C.gold, .4], [1, C.gold, 0]]),
    radial('coreCyan', [[0, '#ffffff', .9], [.3, C.cyan, .4], [1, C.cyan, 0]]),
  )));
})();

// ---------- the sky: always there, drifting toward you ----------

const Sky = (() => {
  const cv = $('#sky'), ctx = cv.getContext('2d');
  const BASE = reduce ? .00006 : .00035;
  const tints = [[214, 230, 255], [214, 230, 255], [214, 230, 255], [214, 230, 255],
    [57, 230, 255], [255, 63, 180], [255, 198, 92], [160, 139, 255]];
  const st = { v: BASE, tv: BASE, b: 1, tb: 1, w: 0, tw: 0 };
  let W = 0, H = 0, stars = [], warpT = 0;
  const spawn = (p, far) => Object.assign(p, {
    x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: far ? 1 : .03 + Math.random() * .97,
    c: tints[(Math.random() * tints.length) | 0], ph: Math.random() * TAU,
  });
  function fit() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.round(clamp(W * H / 1500, 220, 900));
    while (stars.length < n) stars.push(spawn({}));
    stars.length = n;
  }
  function frame(t) {
    st.v += (st.tv - st.v) * .06;
    st.b += (st.tb - st.b) * .025;
    st.w += (st.tw - st.w) * .025;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, f = Math.max(W, H) * .6, streak = st.v > .003;
    for (const p of stars) {
      const ox = cx + p.x / p.z * f, oy = cy + p.y / p.z * f;
      p.z -= st.v;
      if (p.z < .02) { spawn(p, true); continue; }
      const x = cx + p.x / p.z * f, y = cy + p.y / p.z * f;
      if (x < -30 || x > W + 30 || y < -30 || y > H + 30) { spawn(p, true); continue; }
      const near = 1 - p.z;
      const a = (.12 + .88 * Math.pow(near, 1.2)) * (.65 + .35 * Math.sin(t * .0016 + p.ph)) * st.b;
      if (a < .01) continue;
      const col = `rgba(${lerp(p.c[0], 255, st.w) | 0},${lerp(p.c[1], 86, st.w) | 0},${lerp(p.c[2], 60, st.w) | 0},${a.toFixed(3)})`;
      const size = .5 + near * near * 2.3;
      if (streak) {
        ctx.strokeStyle = col; ctx.lineWidth = size;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x, y); ctx.stroke();
      } else if (size < 1.4) {
        ctx.fillStyle = col; ctx.fillRect(x - size / 2, y - size / 2, size, size);
      } else {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, size / 2, 0, TAU); ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', fit);
  fit();
  requestAnimationFrame(frame);
  return {
    set(o, now) {
      if (o.bright != null) st.tb = o.bright;
      if (o.warm != null) st.tw = o.warm;
      if (now) { st.b = st.tb; st.w = st.tw; }
    },
    warp(ms = 800) {
      if (reduce) return;
      st.tv = .02;
      clearTimeout(warpT);
      warpT = setTimeout(() => (st.tv = BASE), ms);
    },
  };
})();

// ---------- one picture per stanza ----------
// Each returns { step(line, instant), destroy() }. step() is called once per line, in order.
// instant = true when jumping back: go straight to how that line ends.

const VIS = {};

// 1 · when the stars align ... becomes Convergence, Infinity War, Doomsday, Tree of Multiverse
VIS.convergence = root => {
  const L = life(), R = rng(11);
  const svg = svgIn(root);

  // the stars align in a straight line: Convergence
  const A = s('g', { class: 'lay', filter: 'url(#glow)' },
    s('ellipse', { cx: 200, cy: 200, rx: 175, ry: 18, fill: 'url(#coreCyan)', class: 'halo' }),
    s('path', { d: 'M28 200H372', class: 'beam', stroke: C.cyan, 'stroke-width': 1.3, fill: 'none', pathLength: 1 }));
  const stars = Array.from({ length: 7 }, (_, k) => {
    const g = s('g', { class: 'mv', style: { transform: `translate(${40 + R() * 320}px, ${40 + R() * 320}px)`, transitionDelay: `${k * 90}ms` } },
      s('path', { d: sparklePath(k === 3 ? 13 : 6 + R() * 4), fill: k % 3 ? '#fff' : C.cyan, class: 'twinkle', style: { animationDelay: `${(-R() * 3).toFixed(2)}s` } }));
    g.dest = `translate(${50 + k * 50}px, 200px)`;
    A.append(g);
    return g;
  });

  // the colourful rocks come together: Infinity War
  const B = s('g', { class: 'lay', filter: 'url(#glow)' },
    s('circle', { cx: 200, cy: 200, r: 70, fill: 'url(#coreGold)', class: 'core' }),
    s('path', { d: circlePath(200, 200, 96), class: 'draw', fill: 'none', stroke: C.gold, 'stroke-width': 2, pathLength: 1 }));
  const gems = STONES.map((col, k) => {
    const a = (k * 60 - 90) * Math.PI / 180, b = a + 1;
    const g = s('g', { class: 'mv', style: { transform: `translate(${200 + 330 * Math.cos(b)}px, ${200 + 330 * Math.sin(b)}px)`, transitionDelay: `${k * 110}ms`, transitionDuration: '1.9s' } },
      s('g', {},
        s('path', { d: 'M0-17L12-5L8 13H-8L-12-5Z', fill: col, 'fill-opacity': .9, stroke: '#fff', 'stroke-opacity': .75 }),
        s('path', { d: 'M-12-5H12M0-17L-5-5L0 13M0-17L5-5L0 13', fill: 'none', stroke: '#fff', 'stroke-opacity': .35, 'stroke-width': .8 }),
        spin(5 + k)));
    g.dest = `translate(${200 + 96 * Math.cos(a)}px, ${200 + 96 * Math.sin(a)}px)`;
    B.append(g);
    return g;
  });

  // magic and science come together: Doomsday
  const ticks = Array.from({ length: 60 }, (_, k) => {
    const a = k * TAU / 60, r2 = k % 5 ? 108 : 116;
    return `M${(200 + 100 * Math.cos(a)).toFixed(1)} ${(200 + 100 * Math.sin(a)).toFixed(1)}L${(200 + r2 * Math.cos(a)).toFixed(1)} ${(200 + r2 * Math.sin(a)).toFixed(1)}`;
  }).join('');
  const orbit = 'M104 200a96 30 0 1 0 192 0a96 30 0 1 0-192 0';
  const rune = s('g', { class: 'mv', style: { transform: 'translate(-90px, 0px)' } },
    s('g', { fill: 'none', stroke: C.orange, 'stroke-width': 1.3 },
      s('circle', { cx: 200, cy: 200, r: 122 }), s('circle', { cx: 200, cy: 200, r: 100 }), s('path', { d: ticks }),
      s('rect', { x: 132, y: 132, width: 136, height: 136 }),
      s('rect', { x: 132, y: 132, width: 136, height: 136, transform: 'rotate(45 200 200)' }),
      s('circle', { cx: 200, cy: 200, r: 56, 'stroke-dasharray': '2 5' }), s('circle', { cx: 200, cy: 200, r: 38 }),
      spin(30, 200, 200)));
  const atom = s('g', { class: 'mv', style: { transform: 'translate(90px, 0px)' } },
    s('g', {},
      [0, 60, 120].map((deg, k) => s('g', { transform: `rotate(${deg} 200 200)` },
        s('path', { d: orbit, fill: 'none', stroke: C.cyan, 'stroke-width': 1.3 }),
        s('circle', { r: 3.6, fill: '#fff' }, s('animateMotion', { dur: `${2.2 + k * .6}s`, repeatCount: 'indefinite', path: orbit })))),
      s('circle', { cx: 200, cy: 200, r: 10, fill: C.cyan }),
      spin(20, 200, 200, true)));
  const Cg = s('g', { class: 'lay', filter: 'url(#glow)' },
    s('circle', { cx: 200, cy: 200, r: 140, fill: 'url(#coreGold)', class: 'merge' }), rune, atom);

  // stories are born and kept alive: the Tree of the Multiverse
  const D = s('g', { class: 'lay', filter: 'url(#glow)' });
  const tips = [];
  (function grow(x, y, ang, len, d) {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len, bend = (R() - .5) * len * .45;
    const mx = (x + x2) / 2 - Math.sin(ang) * bend, my = (y + y2) / 2 + Math.cos(ang) * bend;
    D.append(s('path', {
      d: `M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      class: 'grow', pathLength: 1, fill: 'none', 'stroke-linecap': 'round',
      stroke: d > 3 ? '#b8ffe0' : C.green, 'stroke-width': [4.2, 3.2, 2.3, 1.6, 1.15, .85][d],
      style: { transitionDelay: `${(d * .36 + R() * .12).toFixed(2)}s` },
    }));
    if (d === 5) { tips.push([x2, y2]); return; }
    const n = d > 1 && R() < .3 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const spread = n === 3 ? (k - 1) * .5 : k ? .4 : -.4;
      grow(x2, y2, ang + spread + (R() - .5) * .3, len * (.7 + R() * .1), d + 1);
    }
  })(200, 360, -Math.PI / 2, 76, 0);
  tips.forEach(([x, y]) => D.append(s('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 2.4, fill: C.gold, class: 'leaf' })));

  // the four names
  const QUADS = [[102, 96], [298, 96], [102, 284], [298, 284]];
  const NAMES = [['CONVERGENCE', C.cyan], ['INFINITY WAR', C.gold], ['DOOMSDAY', C.orange], ['TREE OF MULTIVERSE', C.green]];
  const labels = s('g', { filter: 'url(#glow)' }, NAMES.map(([t, col], k) => s('text', {
    x: QUADS[k][0], y: QUADS[k][1] + 86, fill: col, class: 'qlabel', 'text-anchor': 'middle',
    style: { transitionDelay: `${1.2 + k * .4}s` }, text: t,
  })));

  const groups = [A, B, Cg, D];
  groups.forEach(g => { g.style.transform = at(200, 200, .7); g.style.opacity = 0; });
  svg.append(...groups, labels);

  return {
    step(i) {
      if (i < 4) {
        groups[i].classList.add('on');
        [stars, gems, [rune, atom], []][i].forEach(g => (g.style.transform = g.dest || 'translate(0px, 0px)'));
      } else labels.classList.add('on');
      groups.forEach((g, k) => {
        const [x, y, sc, o] = i >= 4 ? [...QUADS[k], .42, 1]
          : k === i ? [200, 200, 1, 1] : k < i ? [200, 200, 1.35, 0] : [200, 200, .7, 0];
        g.style.transform = at(x, y, sc);
        g.style.opacity = o;
      });
    },
    destroy: L.kill,
  };
};

// 2 · still none can create no other Suzy
VIS.noother = root => {
  const L = life(), R = rng(5);
  const svg = svgIn(root);
  const main = s('g', { class: 'lay', style: { transform: at(200, 200, 1), opacity: 0 } });
  svg.append(main);

  // every dot another reality; the sweep checks each one
  const N = 56;
  const wheel = s('g', {}, Array.from({ length: N }, (_, k) => {
    const a = k / N * TAU - Math.PI / 2, r = k % 2 ? 146 : 158;
    return s('circle', {
      cx: (200 + r * Math.cos(a)).toFixed(1), cy: (200 + r * Math.sin(a)).toFixed(1), r: (2 + R() * 2.2).toFixed(1),
      class: 'uni', style: { animationDelay: `${(k / N * 2.8).toFixed(2)}s` },
    });
  }));
  const sweep = s('g', {},
    s('path', { d: `M200 200L${(200 - 170 * Math.sin(.5)).toFixed(1)} ${(200 - 170 * Math.cos(.5)).toFixed(1)}A170 170 0 0 1 200 30Z`, fill: C.magenta, 'fill-opacity': .13 }),
    s('path', { d: 'M200 200V30', stroke: C.magenta, 'stroke-width': 1.2 }),
    spin(2.8, 200, 200));

  // a qubit that never settles
  const bloch = s('g', { class: 'fade', fill: 'none', stroke: C.violet, 'stroke-width': 1.2 },
    s('circle', { cx: 200, cy: 200, r: 74 }),
    s('ellipse', { cx: 200, cy: 200, rx: 74, ry: 22, 'stroke-dasharray': '3 4' }),
    s('ellipse', { cx: 200, cy: 200, rx: 22, ry: 74, 'stroke-opacity': .45 }),
    s('path', { d: 'M200 118V282', 'stroke-opacity': .4 }),
    s('g', {},
      s('path', { d: 'M200 200V134', stroke: C.magenta, 'stroke-width': 2.2 }),
      s('circle', { cx: 200, cy: 134, r: 4.5, fill: C.magenta, stroke: 'none' }),
      s('animateTransform', { attributeName: 'transform', type: 'rotate', dur: '3.6s', repeatCount: 'indefinite',
        values: '0 200 200;140 200 200;60 200 200;250 200 200;190 200 200;330 200 200;20 200 200;0 200 200' })),
    s('text', { x: 200, y: 112, 'text-anchor': 'middle', class: 'svgmono', fill: C.violet, stroke: 'none', text: '|0⟩' }),
    s('text', { x: 200, y: 298, 'text-anchor': 'middle', class: 'svgmono', fill: C.violet, stroke: 'none', text: '|1⟩' }),
    s('text', { x: 252, y: 142, class: 'svgmono', fill: C.white, stroke: 'none', text: '|ψ⟩ = ?' }));

  // the nexus event
  const bolts = s('g', { class: 'bolts', fill: 'none', stroke: C.orange, 'stroke-width': 1.5, 'stroke-linejoin': 'round', filter: 'url(#glow)' });
  for (let k = 0; k < 14; k++) {
    const a0 = k / 14 * TAU + R() * .3;
    let d = 'M200 200';
    for (let j = 1; j <= 8; j++) {
      const r = j / 8 * 168, a = a0 + (R() - .5) * .32;
      d += `L${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`;
    }
    bolts.append(s('path', { d, pathLength: 1, class: 'grow', style: { transitionDelay: `${(R() * .25).toFixed(2)}s`, transitionDuration: '.5s' } }));
  }
  const shock = s('circle', { cx: 200, cy: 200, r: 190, fill: 'none', stroke: C.orange, 'stroke-width': 3, class: 'shock' });

  const her = s('g', {},
    s('circle', { cx: 200, cy: 200, r: 34, fill: 'url(#coreGold)', class: 'breathe' }),
    s('circle', { cx: 200, cy: 200, r: 6, fill: '#fff' }));
  const top = s('text', { x: 200, y: 14, 'text-anchor': 'middle', class: 'svgmono', fill: C.white, 'fill-opacity': .75 });
  const status = s('text', { x: 200, y: 396, 'text-anchor': 'middle', class: 'svgmono', fill: C.gold, filter: 'url(#glow)' });
  main.append(wheel, sweep, bloch, bolts, shock, her, top, status);

  // what everyone else answers
  const chip = (who, says) => h('div', { class: 'chip' }, who, h('span', { text: says }));
  const chipsTop = h('div', { class: 'chips top' }, chip('AI', '→ ?'), chip('AGI', '→ undefined'), chip('ASI', '→ NaN'));
  const chipsBot = h('div', { class: 'chips bot' }, chip('god', '→ …'), chip('genie', '→ denied'), chip('Mephisto', '→ no deal'));
  root.append(chipsTop, chipsBot);
  const showChips = (box, instant) => [...box.children].forEach((c, k) =>
    instant ? c.classList.add('on') : L.after(250 + k * 420, () => c.classList.add('on')));

  let counting = true;
  return {
    step(i, instant) {
      if (i === 0) {
        main.style.opacity = 1;
        status.textContent = 'MATCHES: 1 · NO COPIES';
        if (instant) { counting = false; top.textContent = '14,000,605 REALITIES SCANNED'; }
        else {
          const t0 = performance.now() + 400;
          L.loop(t => {
            if (!counting) return;
            const p = clamp((t - t0) / 2600, 0, 1);
            top.textContent = p < 1 ? `SCANNING EARTH-${Math.round(1 + ease(p) * 14000604).toLocaleString('en-US')}` : '14,000,605 REALITIES SCANNED';
            if (p >= 1) counting = false;
          });
        }
      }
      if (i === 1) { wheel.setAttribute('filter', 'url(#fuzz)'); top.classList.add('glitch'); status.textContent = 'REALITY: FUZZY'; }
      if (i === 2) { bloch.classList.add('on'); status.textContent = 'ALGORITHM: NOT FEASIBLE'; }
      if (i === 3) {
        bolts.classList.add('on');
        main.classList.add('nexus');
        wheel.removeAttribute('filter');
        top.classList.remove('glitch');
        if (!instant) shock.classList.add('go');
        status.textContent = 'NEXUS EVENT · 10.12';
      }
      if (i === 4) { main.style.transform = at(200, 200, .76); showChips(chipsTop, instant); }
      if (i === 5) showChips(chipsBot, instant);
    },
    destroy: L.kill,
  };
};

// 3 · every possible math, logic, science ... everything seems to create Einstein Ring
const TOKENS = [
  ['∫ f(x) dx', 'e^iπ + 1 = 0', 'P ≟ NP', '∀x ∃y', '¬(p ∧ ¬p)', 'E = mc²', '∇·E = ρ/ε₀', '∑ 1/n²', 'QED?', '?'],
  ['x² + y² = r²', 'd/dx', 'lim h→0', 'det(A)', 'ℝⁿ', '∂²ψ/∂t²', 'tesseract', 'Aᵀ = A⁻¹', 'n-sphere', '∮'],
  ['loop quantum gravity', 'spin network', 'ℒ = −¼F²', 'Q|b⟩ = |f⟩', 'SUSY', 'gμν', 'ℏ', 'Higgs field', 'ψ(x, t)'],
  ['∇ loss', 'softmax(QKᵀ/√d)', 'tokens', 'ReLU', 'backprop', 'σ(Wx + b)', 'embedding', '0x7FFF', 'disassemble', 'NLP'],
];
VIS.einstein = root => {
  const L = life(), R = rng(9);
  const box = canvasIn(root, L), ctx = box.ctx;
  const photo = h('div', { class: 'ring-photo' }, h('img', { src: POEM.photos.ring, alt: '' }));
  const cap = h('div', { class: 'cap', text: 'einstein ring' });
  root.append(photo, cap);
  const radius = () => Math.min(box.w, box.h) * .36;
  box.onfit = () => photo.style.setProperty('--d', `${Math.round((radius() - 30) * 2)}px`);
  box.onfit();

  const cols = [C.cyan, C.white, C.magenta, C.violet, C.white];
  const toks = [];
  let ringAt = 0;

  function spawnTokens(list, instant) {
    const now = performance.now();
    list.forEach((txt, k) => {
      const a = R() * TAU, far = Math.max(box.w, box.h) * .7;
      const hx = (R() - .5) * box.w * .82, hy = (R() - .5) * box.h * .82;
      toks.push({
        txt, hx, hy, x: instant ? hx : Math.cos(a) * far, y: instant ? hy : Math.sin(a) * far,
        vx: (R() - .5) * .14, vy: (R() - .5) * .14, born: instant ? 0 : now + k * 140,
        size: 11 + R() * 5, col: cols[(R() * cols.length) | 0], ph: R() * TAU,
      });
    });
  }

  L.loop(t => {
    const W = box.w, H = box.h, cx = W / 2, cy = H / 2, Rr = radius();
    const ring = ringAt ? ease(clamp((t - ringAt) / 2400, 0, 1)) : 0;
    ctx.clearRect(0, 0, W, H);
    // the clue nobody finds, waiting in the middle
    glowDot(ctx, cx, cy, 20 + 5 * Math.sin(t * .003) + ring * 30, C.gold, .3 + ring * .4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n = toks.length;
    toks.forEach((p, j) => {
      if (t < p.born) return;
      const fadeIn = clamp((t - p.born) / 900, 0, 1);
      if (!ringAt) {
        p.hx += p.vx; p.hy += p.vy;
        if (Math.abs(p.hx) > W * .44) p.vx *= -1;
        if (Math.abs(p.hy) > H * .44) p.vy *= -1;
        p.x += (p.hx - p.x) * .03; p.y += (p.hy - p.y) * .03;
        ctx.globalAlpha = fadeIn * (.45 + .3 * Math.sin(t * .002 + p.ph));
        ctx.fillStyle = p.col;
        ctx.font = `${p.size}px ${MONO}`;
        ctx.fillText(p.txt, cx + p.x, cy + p.y);
      } else {
        // pulled into the ring, smeared along it like lensed light
        const th = j / n * TAU + t * .0001, r = Rr + ((j % 3) - 1) * 13;
        const k = .02 + ring * .06;
        p.x += (Math.cos(th) * r - p.x) * k; p.y += (Math.sin(th) * r - p.y) * k;
        ctx.save();
        ctx.translate(cx + p.x, cy + p.y);
        ctx.rotate(Math.atan2(p.y, p.x) + Math.PI / 2);
        ctx.globalAlpha = .6 - ring * .32;
        ctx.fillStyle = p.col;
        ctx.font = `${p.size * (1 - ring * .3)}px ${MONO}`;
        ctx.fillText(p.txt, 0, 0);
        ctx.restore();
      }
    });
    if (ring) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.6;
      toks.forEach((p, j) => {
        const a = Math.atan2(p.y, p.x), d = Math.hypot(p.x, p.y);
        ctx.globalAlpha = ring * .45;
        ctx.strokeStyle = j % 4 ? C.gold : C.cyan;
        ctx.beginPath(); ctx.arc(cx, cy, d, a - .13, a + .13); ctx.stroke();
      });
      ctx.globalAlpha = ring * .9;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, TAU); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = ring * .07;
      ctx.lineWidth = 40;
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  });

  return {
    step(i, instant) {
      if (i < 4) spawnTokens(TOKENS[i], instant);
      else {
        ringAt = instant ? -1e9 : performance.now();
        photo.classList.add('on');
        cap.classList.add('on');
      }
    },
    destroy: L.kill,
  };
};

// 4 · born without inputting a query ... my future events started following that singularity
VIS.singularity = root => {
  const L = life(), R = rng(3), X = 200, Y = 168;
  const svg = svgIn(root);

  // future events: worldlines bending into one point
  const lines = s('g', { class: 'fade', fill: 'none' });
  const ends = [[-20, 430], [60, 440], [140, 450], [260, 450], [340, 440], [420, 430], [-30, 300], [430, 300], [-30, 120], [430, 110], [120, -30], [290, -30]];
  ends.forEach(([x, y], k) => {
    const mx = (x + X) / 2 + (k % 2 ? 50 : -50), my = (y + Y) / 2 + 30;
    const d = `M${x} ${y}Q${mx} ${my} ${X} ${Y}`;
    lines.append(s('path', { d, pathLength: 1, class: 'grow', stroke: k % 3 ? C.cyan : C.magenta, 'stroke-opacity': .5, 'stroke-width': 1.1, style: { transitionDelay: `${(k * .07).toFixed(2)}s`, transitionDuration: '1.8s' } }));
    lines.append(s('circle', { r: 2.2, fill: '#fff' }, s('animateMotion', { dur: `${(2 + R() * 1.8).toFixed(2)}s`, begin: `${(-R() * 2).toFixed(2)}s`, repeatCount: 'indefinite', path: d })));
  });

  // the big bang, on this day
  const bang = s('g', {}, Array.from({ length: 72 }, () => {
    const a = R() * TAU, d = 50 + R() * 190;
    const c = s('circle', { r: (.8 + R() * 2).toFixed(1), fill: [C.gold, '#fff', C.cyan, C.magenta][(R() * 4) | 0], class: 'spark', style: { transform: `translate(${X}px, ${Y}px)` } });
    c.dest = `translate(${(X + Math.cos(a) * d).toFixed(1)}px, ${(Y + Math.sin(a) * d).toFixed(1)}px)`;
    return c;
  }));

  // theories it doesn't need to fit
  const THEORIES = [['string theory', 74, 64], ['M-theory', 330, 78], ['ΛCDM', 48, 196], ['grand unified', 348, 214], ['theory of everything', 200, 300]];
  const theories = s('g', { class: 'theories' }, THEORIES.map(([t, x, y], k) => {
    const w = t.length * 7.2;
    return s('g', { class: 'theory', style: { transitionDelay: `${(k * .3).toFixed(1)}s` } },
      s('text', { x, y, 'text-anchor': 'middle', text: t }),
      s('path', { d: `M${(x - w / 2 - 4).toFixed(1)} ${y - 4}H${(x + w / 2 + 4).toFixed(1)}`, class: 'strike', pathLength: 1, style: { transitionDelay: `${(1 + k * .3).toFixed(1)}s` } }));
  }));

  const date = s('text', { x: X, y: 66, 'text-anchor': 'middle', class: 'neon-date', fill: C.gold, filter: 'url(#glow2)', text: '10.12' });
  const star = s('g', { class: 'birth', style: { transform: `translate(${X}px, ${Y}px) scale(0)` } },
    s('circle', { r: 52, fill: 'url(#coreGold)' }),
    s('g', { filter: 'url(#glow)' },
      s('path', { d: sparklePath(34), fill: '#fff', 'fill-opacity': .85, transform: 'scale(.42 1)' }),
      s('path', { d: sparklePath(34), fill: '#fff', 'fill-opacity': .85, transform: 'scale(1 .42)' }),
      s('path', { d: sparklePath(16), fill: C.gold, 'fill-opacity': .7, transform: 'rotate(45)' }),
      spin(40)),
    s('circle', { r: 4.5, fill: '#fff' }));
  const flash = s('circle', { cx: X, cy: Y, r: 150, fill: 'url(#coreGold)', class: 'shock' });
  svg.append(lines, bang, theories, date, star, flash);

  // nobody typed anything
  const prompt = h('div', { class: 'prompt' },
    h('div', { class: 'q' }, h('i', { class: 'caret' }), h('span', { text: 'Ask anything…' })),
    h('b', { text: '↑' }));
  const qnull = h('div', { class: 'qnull', text: 'query = null' });
  root.append(prompt, qnull);

  return {
    step(i, instant) {
      if (i === 0) {
        prompt.classList.add('on');
        qnull.classList.add('on');
        star.style.transform = `translate(${X}px, ${Y}px) scale(1)`;
      }
      if (i === 1) theories.classList.add('on');
      if (i === 2) {
        theories.classList.add('gone');
        date.classList.add('on');
        star.style.transitionDelay = '0s';
        star.style.transform = `translate(${X}px, ${Y}px) scale(1.3)`;
        if (!instant) {
          flash.classList.add('go');
          bang.querySelectorAll('.spark').forEach(c => { c.classList.add('go'); c.style.transform = c.dest; });
        }
      }
      if (i === 3) {
        lines.classList.add('on');
        prompt.classList.add('dim');
        qnull.classList.add('dim');
      }
    },
    destroy: L.kill,
  };
};

// 5 · depth in my BST, entangled counterpart, n's complement, atomic number
VIS.entangled = root => {
  const grid = h('div', { class: 'panels' });
  root.append(grid);
  const panel = (title, body) => h('div', { class: 'panel' }, h('div', { class: 'ptitle', text: title }), h('div', { class: 'pbody' }, body));

  // a binary search tree, and the deepest node in it
  const NODES = { 50: [80, 16], 30: [44, 46], 70: [116, 46], 20: [24, 76], 40: [64, 76], 60: [100, 76], 80: [136, 76], 35: [50, 104], 45: [78, 104], 47: [94, 130] };
  const EDGES = [[50, 30], [50, 70], [30, 20], [30, 40], [70, 60], [70, 80], [40, 35], [40, 45], [45, 47]];
  const PATH = [50, 30, 40, 45, 47];
  const bst = s('svg', { viewBox: '0 0 160 146', class: 'psvg' },
    EDGES.map(([a, b]) => s('line', { x1: NODES[a][0], y1: NODES[a][1], x2: NODES[b][0], y2: NODES[b][1], stroke: 'rgba(242,238,255,.22)', 'stroke-width': 1 })),
    s('g', { filter: 'url(#glow)' }, PATH.slice(1).map((b, k) => s('path', {
      d: `M${NODES[PATH[k]]}L${NODES[b]}`, class: 'grow', pathLength: 1, fill: 'none', stroke: C.magenta, 'stroke-width': 2,
      style: { transitionDelay: `${(.5 + k * .4).toFixed(1)}s`, transitionDuration: '.4s' },
    }))),
    Object.entries(NODES).map(([v, [x, y]]) => {
      const deep = v === '47', hit = PATH.includes(+v);
      return s('circle', { cx: x, cy: y, r: deep ? 7.5 : 6, class: deep ? 'deep' : hit ? 'hit' : 'node', filter: deep ? 'url(#glow2)' : null, style: { transitionDelay: `${(.4 + PATH.indexOf(+v) * .4).toFixed(1)}s` } });
    }),
    s('text', { x: 108, y: 134, class: 'svgmono xs', fill: C.gold, text: 'depth 4' }));

  // two particles that always flip together
  let wave = 'M40 73';
  for (let x = 42; x <= 120; x += 2) wave += `L${x} ${(73 + 9 * Math.sin((x - 40) / 80 * TAU * 2)).toFixed(1)}`;
  const flip = base => s('g', {},
    s('path', { d: 'M0 9V-9M-5-4L0-9L5-4', fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `rotate(${base})` }),
    s('animateTransform', { attributeName: 'transform', type: 'rotate', values: '0;0;180;180;360', keyTimes: '0;.4;.5;.9;1', dur: '4s', repeatCount: 'indefinite' }));
  const ent = s('svg', { viewBox: '0 0 160 146', class: 'psvg' },
    s('path', { d: wave, class: 'wave', fill: 'none', stroke: C.violet, 'stroke-width': 1.4 }),
    [[40, C.cyan, 0], [120, C.magenta, 180]].map(([x, col, base]) => s('g', { transform: `translate(${x} 73)` },
      s('circle', { r: 26, fill: 'url(#coreCyan)', opacity: .35 }),
      s('circle', { r: 17, fill: '#0b0916', stroke: col, 'stroke-width': 1.5, filter: 'url(#glow)' }),
      flip(base))),
    s('text', { x: 80, y: 128, 'text-anchor': 'middle', class: 'svgmono xs', fill: C.violet, text: '|↑↓⟩ − |↓↑⟩' }));

  // one's complement: me plus you is every bit set
  const comp = h('div', { class: 'comp' },
    h('div', { class: 'row r1' }, h('span', { text: '  0110 1001' }), h('em', { text: 'me' })),
    h('div', { class: 'row r2' }, h('span', { text: '+ 1001 0110' }), h('em', { text: 'you' })),
    h('div', { class: 'row r3' }, h('span', { text: '= 1111 1111' })));

  // element 10 is neon
  const tile = h('div', { class: 'tile' },
    h('span', { class: 'z', text: '10' }), h('span', { class: 'sym', text: 'Sz' }),
    h('span', { class: 'nm', text: POEM.name }), h('span', { class: 'ms', text: '∞' }));

  const pA = panel('depth in my BST', bst), pB = panel('entangled', ent);
  const pC = panel("n's complement", comp), pD = panel('periodic chart', tile);
  grid.append(pA, pB, pC, pD);
  return {
    step(i) {
      (i === 0 ? [pA, pB] : [pC, pD]).forEach((p, k) => { p.style.transitionDelay = `${k * .9}s`; p.classList.add('show'); });
    },
    destroy() {},
  };
};

// 6 · you are the OS, Kernel, embedded BIOS/UEFI ... for the eternal timeframe
VIS.root = root => {
  const L = life();
  const body = h('div', { class: 'tbody' });
  const term = h('div', { class: 'term' },
    h('div', { class: 'tbar' }, h('i'), h('i'), h('i'), h('span', { text: 'parvez@system — tty1' })), body);
  const flash = h('div', { class: 'bolt-flash' },
    s('svg', { viewBox: '0 0 400 400', preserveAspectRatio: 'none' },
      s('path', { d: 'M236-10L196 118L238 126L176 262L222 268L158 410', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round', filter: 'url(#glow2)' })));
  root.append(term, flash);

  const cursor = h('span', { class: 'cursor' });
  const OK = ' <span class="ok">[ OK ]</span>';
  const boot = t => `${t} ${'.'.repeat(Math.max(2, 28 - t.length))}${OK}`;
  const ME = '<span class="u">parvez@system</span>:~$ ';
  const SCRIPT = [
    [
      { html: boot('UEFI/BIOS firmware 10.12'), wait: 420 },
      { html: boot('POST · memory 2011 → ∞') },
      { html: boot('loading kernel suzy-10.12') },
      { html: boot('mounting /home/parvez') },
      { html: boot('starting SuzyOS'), wait: 320 },
      { html: '<span class="dimt">SuzyOS 10.12 · tty1</span>' },
    ],
    [
      { cmd: 'whoami' },
      { html: '<span class="g">suzy</span>   <span class="dimt">uid=0(root) gid=0(root)</span>' },
    ],
    [
      { cmd: 'sudo possess --power' },
      { html: '<span class="dimt">[sudo] checking whether parvez is worthy …</span>', wait: 1100 },
      { html: '<span class="m">⚡ worthy.</span> power granted.', fx: 'bolt' },
    ],
    [
      { cmd: 'uptime' },
      { html: ' up <span class="g">∞</span> days, 2 users, load 0.00' },
    ],
  ];

  const wait = ms => new Promise(r => L.after(ms, r));
  const newLine = html => {
    const el = h('div', { class: 'tl' });
    el.innerHTML = html;
    body.append(el);
    return el;
  };
  async function play(items, instant) {
    for (const it of items) {
      if (L.dead) return;
      if (it.cmd) {
        const el = newLine(ME), c = h('span');
        el.append(c, cursor);
        body.scrollTop = body.scrollHeight;
        if (instant) c.textContent = it.cmd;
        else {
          await wait(380);
          for (const ch of it.cmd) { c.textContent += ch; await wait(45 + Math.random() * 60); }
          await wait(320);
        }
      } else {
        newLine(it.html).append(cursor);
        body.scrollTop = body.scrollHeight;
        if (it.fx === 'bolt' && !instant) {
          flash.classList.remove('go'); term.classList.remove('shake');
          void flash.offsetWidth;
          flash.classList.add('go'); term.classList.add('shake');
        }
        if (!instant) await wait(it.wait || 210);
      }
    }
  }
  let chain = Promise.resolve();
  return {
    step(i, instant) { chain = chain.then(() => play(SCRIPT[i], instant)); },
    destroy: L.kill,
  };
};

// 7 · Happy Birthday Suzy ... until protons decay ... through these vast new realities
VIS.finale = root => {
  const L = life(), R = rng(42);
  const box = canvasIn(root, L), ctx = box.ctx;
  const photo = h('div', { class: 'fphoto' }, h('img', { src: POEM.photos.you, alt: '' }));
  // new realities, and she is in every one of them
  const SPOTS = [['18%', '28%'], ['82%', '28%'], ['50%', '80%']];
  const portals = POEM.photos.realities.slice(0, 3).map((src, k) => h('div', { class: 'portal', style: { '--c': [C.cyan, C.magenta, C.violet][k] } },
    h('div', { class: 'float', style: { animationDelay: `${-k * 1.7}s` } }, h('img', { src, alt: '' }))));
  const title = h('div', { class: 'ftitle' }, h('span', { class: 'hb', text: 'Happy Birthday' }), h('span', { class: 'nm', text: POEM.name }));
  const label = h('div', { class: 'flabel' }), count = h('div', { class: 'fcount' });
  root.append(photo, ...portals, title, label, count);
  box.onfit = () => {
    const m = Math.min(box.w, box.h);
    photo.style.setProperty('--d', `${Math.round(m * .38)}px`);
    portals.forEach(p => p.style.setProperty('--pd', `${Math.round(m * .24)}px`));
  };
  box.onfit();

  const PAL = [[57, 230, 255], [255, 63, 180], [242, 238, 255], [242, 238, 255], [242, 238, 255], [160, 139, 255], [255, 198, 92]];
  const S = { red: 0, dim: 1, chaos: 0, implode: 0, bloom: 1, bulge: 1, anchor: .55, inc: 0, flash: 0, orbit: 0, bless: 0 };
  const tw = {};
  const to = (k, v, ms, instant, delay = 0) => {
    if (instant) { S[k] = v; delete tw[k]; } else tw[k] = { a: S[k], b: v, t0: performance.now() + delay, d: ms };
  };

  let parts = [];
  const galaxy = () => {
    const n = Math.round(clamp(box.w * box.h / 250, 320, 900));
    parts = Array.from({ length: n }, () => {
      const arm = (R() * 3) | 0, r = Math.pow(R(), .75);
      return {
        r, a: arm * TAU / 3 + r * 4.4 + (R() - .5) * (.9 - r * .4), c: PAL[(R() * PAL.length) | 0],
        s: .6 + R() * 1.7, ph: R() * TAU, qx: R() * 2 - 1, qy: R() * 2 - 1, alive: 1, die: 0, spark: false,
      };
    });
  };
  galaxy();
  const kill = (frac, spread, instant, spark = false) => {
    const now = performance.now();
    parts.forEach(p => {
      if (p.alive <= 0 || p.die || R() > frac) return;
      if (instant) p.alive = 0; else { p.die = now + R() * spread; p.spark = spark; }
    });
  };

  let trail = [], orbitT0 = 0, blessings = [], confetti = [];
  const t0 = performance.now();
  L.loop(t => {
    for (const k in tw) {
      const q = tw[k];
      if (t < q.t0) continue;
      const p = clamp((t - q.t0) / q.d, 0, 1);
      S[k] = lerp(q.a, q.b, ease(p));
      if (p >= 1) delete tw[k];
    }
    const W = box.w, H = box.h, cx = W / 2, cy = H / 2, RR = Math.min(W, H * 1.4) * .46, el = t - t0;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    // the galaxy's glowing middle
    const bulge = S.bulge * S.dim * S.bloom * (1 - S.chaos) * (1 - S.implode);
    if (bulge > .01) glowDot(ctx, cx, cy, RR * .42, S.red > .5 ? '#ff6a4a' : C.violet, .22 * bulge);

    for (const p of parts) {
      if (p.die && t > p.die) p.alive = Math.max(0, p.alive - (p.spark ? .03 : .014));
      if (p.alive <= 0) continue;
      const r = p.r * S.bloom, ang = p.a + el * .00009 / (.18 + p.r);
      let x = cx + Math.cos(ang) * r * RR, y = cy + Math.sin(ang) * r * RR * .56;
      if (S.chaos > 0) {
        p.qx = clamp(p.qx + (Math.random() - .5) * .012, -1, 1);
        p.qy = clamp(p.qy + (Math.random() - .5) * .012, -1, 1);
        x = lerp(x, cx + p.qx * W * .5, S.chaos);
        y = lerp(y, cy + p.qy * H * .5, S.chaos);
      }
      if (S.implode > 0) { x = lerp(x, cx, S.implode); y = lerp(y, cy, S.implode); }
      const twk = .55 + .45 * Math.sin(t * .002 + p.ph);
      const sz = p.s * (p.spark && t > p.die ? 1 + (1 - p.alive) * 3 : 1);
      ctx.fillStyle = `rgba(${lerp(p.c[0], 255, S.red) | 0},${lerp(p.c[1], 70, S.red) | 0},${lerp(p.c[2], 45, S.red) | 0},${(p.alive * S.dim * twk).toFixed(3)})`;
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }

    // incursion: two universes meet
    if (S.inc > 0 && S.implode < 1) {
      const off = (1 - S.inc) * RR * 1.5, ur = RR * .72;
      [[-1, C.cyan], [1, C.magenta]].forEach(([side, col]) => {
        glowDot(ctx, cx + side * off, cy, ur, col, .12 * (1 - S.implode));
        ctx.strokeStyle = hexA(col, .7 * (1 - S.implode));
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx + side * off, cy, ur, 0, TAU); ctx.stroke();
      });
    }

    // returns of the day: one more orbit, and one more
    if (S.orbit > .01) {
      const oa = (t - orbitT0) * .0028, ox = cx + Math.cos(oa) * RR * .78, oy = cy + Math.sin(oa) * RR * .78 * .56;
      trail.push([ox, oy]);
      if (trail.length > 46) trail.shift();
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      for (let k = 1; k < trail.length; k++) {
        ctx.strokeStyle = hexA(C.cyan, k / trail.length * .6 * S.orbit);
        ctx.beginPath(); ctx.moveTo(...trail[k - 1]); ctx.lineTo(...trail[k]); ctx.stroke();
      }
      glowDot(ctx, ox, oy, 9, C.cyan, S.orbit);
      const n = Math.pow(1.0042, t - orbitT0);
      count.textContent = n > 1e9 ? '↻ ∞' : `↻ ${Math.floor(n).toLocaleString('en-US')}`;
    }

    // the anchor: the one thing that stays
    const A = S.anchor, pulse = 1 + .12 * Math.sin(t * .004);
    glowDot(ctx, cx, cy, (14 + 30 * A) * pulse, C.gold, Math.min(1, .5 + A * .5));
    if (A > 1) {
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) {
        const f = (t / 1800 + k / 3) % 1;
        ctx.strokeStyle = hexA(C.gold, (1 - f) * .5 * Math.min(1, A - 1));
        ctx.beginPath(); ctx.arc(cx, cy, 10 + f * RR * .8, 0, TAU); ctx.stroke();
      }
    }

    // blessings, rising
    if (S.bless > 0 && blessings.length < 140 && Math.random() < .55) {
      blessings.push({ x: 16 + Math.random() * (W - 32), y: H, v: .35 + Math.random() * .7, ph: Math.random() * TAU, c: [C.gold, C.magenta, C.cyan, '#ffffff'][(Math.random() * 4) | 0], s: .8 + Math.random() * 1.8 });
    }
    blessings = blessings.filter(b => b.y > -10);
    for (const b of blessings) {
      b.y -= b.v;
      b.x += Math.sin(t * .0016 + b.ph) * .35;
      // fade in from the bottom edge, out toward the top and the sides
      const a = clamp((H - b.y) / 70, 0, 1) * clamp(b.y / H, 0, 1) * clamp(Math.min(b.x, W - b.x) / 30, 0, 1) * S.bless;
      ctx.fillStyle = hexA(b.c, a * .9);
      ctx.beginPath(); ctx.arc(b.x, b.y, b.s, 0, TAU); ctx.fill();
      ctx.fillStyle = hexA(b.c, a * .12);
      ctx.beginPath(); ctx.arc(b.x, b.y, b.s * 3, 0, TAU); ctx.fill();
    }

    confetti = confetti.filter(c => c.life > 0);
    for (const c of confetti) {
      c.vx *= .985; c.vy = c.vy * .985 + .045;
      c.x += c.vx; c.y += c.vy; c.rot += c.vr; c.life -= .0055;
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = hexA(c.c, Math.min(1, c.life * 1.5));
      ctx.fillRect(-c.s, -c.s * .4, c.s * 2, c.s * .8);
      ctx.restore();
    }

    if (S.flash > 0) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(255,250,240,${(S.flash * .85).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalCompositeOperation = 'source-over';
  });

  const burst = () => {
    for (let k = 0; k < 170; k++) {
      const a = Math.random() * TAU, v = 2 + Math.random() * 6;
      confetti.push({ x: box.w / 2, y: box.h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, s: 2 + Math.random() * 3, c: [C.gold, C.magenta, C.cyan, C.violet, '#ffffff'][(Math.random() * 5) | 0], life: 1 });
    }
  };
  const flicker = () => { title.classList.remove('on'); void title.offsetWidth; title.classList.add('on'); };

  const LABELS = ['', '', 'heat death · t ≈ 10¹⁰⁰ yr', 'entropy · S → max', 'last red dwarf · t ≈ 10¹³ yr', 'proton decay · τ > 10³⁴ yr',
    'incursion · multiverse collapse', 'nexus anchor · stable', 'new realities', '', ''];
  const STEPS = [
    () => flicker(),
    inst => { title.classList.add('out'); orbitT0 = performance.now(); trail = []; to('orbit', 1, 900, inst); count.classList.add('on'); },
    inst => { to('orbit', 0, 1200, inst); count.classList.remove('on'); to('red', 1, 3000, inst); to('dim', .6, 3000, inst); Sky.set({ warm: 1, bright: .45 }, inst); },
    inst => to('chaos', 1, 3200, inst),
    inst => { kill(.85, 2800, inst); to('bulge', 0, 2000, inst); Sky.set({ bright: .18 }, inst); },
    inst => { kill(1, 2000, inst, true); Sky.set({ bright: .05 }, inst); },
    inst => {
      Sky.set({ bright: 0 }, inst);
      if (inst) { S.inc = 1; S.implode = 1; kill(1, 0, true); return; }
      to('inc', 1, 1800, false);
      to('implode', 1, 1300, false, 1800);
      L.after(1750, () => { S.flash = 1; to('flash', 0, 1100, false); kill(1, 300, false, true); });
    },
    inst => to('anchor', 1.8, 1400, inst),
    inst => {
      galaxy();
      Object.assign(S, { bloom: 0, bulge: 0, chaos: 0, implode: 0, red: 0, dim: 1, inc: 0, flash: 0 });
      to('bloom', 1, 3000, inst); to('bulge', 1, 3000, inst); to('anchor', .9, 2000, inst);
      Sky.set({ bright: 1, warm: 0 }, inst);
      if (!inst) Sky.warp(1100);
      // the portals come out of the anchor and drift to their places
      portals.forEach((p, k) => {
        p.style.transitionDelay = `${(.8 + k * .4).toFixed(1)}s`;
        p.style.setProperty('--x', SPOTS[k][0]);
        p.style.setProperty('--y', SPOTS[k][1]);
        p.classList.add('on');
      });
    },
    inst => to('bless', 1, 1500, inst),
    inst => {
      // every reality folds back into her
      portals.forEach((p, k) => {
        p.style.transitionDelay = `${(k * .15).toFixed(2)}s`;
        p.style.setProperty('--x', '50%');
        p.style.setProperty('--y', '50%');
        p.classList.add('home');
      });
      title.classList.remove('out'); flicker(); photo.classList.add('on');
      if (!inst) L.after(1600, burst);
    },
  ];
  L.onkill(() => Sky.set({ bright: 1, warm: 0 }));

  return {
    step(i, instant) {
      STEPS[i](instant);
      label.classList.remove('on');
      void label.offsetWidth;
      label.textContent = LABELS[i];
      if (LABELS[i]) label.classList.add('on');
    },
    again: burst,
    destroy: L.kill,
  };
};

// ---------- the player ----------

const stage = $('#stage'), verse = $('#verse'), sceneLabel = $('#sceneLabel');
const autoBtn = $('#autoBtn'), hint = $('#hint'), intro = $('#intro');
const bars = POEM.scenes.map(() => { const b = h('b'); $('#progress').append(h('i', {}, b)); return b; });
// extra time per line on autoplay, for the longer pictures
const HOLD = {
  convergence: [0, 400, 400, 1400, 1800], noother: [1200, 0, 0, 600, 0, 600], einstein: [0, 0, 0, 0, 2400],
  singularity: [1400, 800, 800, 800], entangled: [1800, 1800], root: [2600, 600, 1600, 600],
  finale: [1200, 2600, 0, 0, 600, 0, 1800, 0, 1400, 0, 2000],
};

let si = -1, li = 0, cur = null, curRoot = null, auto = false, autoT = 0, endT = 0, moves = 0, last = 0;

const lastScene = () => POEM.scenes.length - 1;
const atEnd = () => si === lastScene() && li === POEM.scenes[si].lines.length - 1;

function lineEl(text, cls) {
  const p = h('p', { class: `line ${cls}` });
  let wi = 0;
  text.split(/(\*[^*]+\*)/).filter(Boolean).forEach(part => {
    const em = part.length > 2 && part.startsWith('*') && part.endsWith('*');
    const host = em ? h('span', { class: 'em' }) : p;
    (em ? part.slice(1, -1) : part).split(/(\s+)/).forEach(tok => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) host.append(' ');
      else host.append(h('span', { class: 'w', style: { '--i': wi++ } }, tok));
    });
    if (em) p.append(host);
  });
  return p;
}

function renderVerse(animate) {
  const lines = POEM.scenes[si].lines;
  verse.replaceChildren(...lines.slice(0, li + 1).map((t, k) =>
    lineEl(t, k < li ? 'past static' : animate ? 'now' : 'now static')));
}

function addLine() {
  verse.querySelectorAll('.line.now').forEach(e => e.classList.replace('now', 'past'));
  verse.append(lineEl(POEM.scenes[si].lines[li], 'now'));
}

function progress() {
  bars.forEach((b, k) => b.style.setProperty('--p', k < si ? 1 : k > si ? 0 : (li + 1) / POEM.scenes[si].lines.length));
}

// how: 'fwd' plays the first line, 'back' and 'same' jump straight to line `at`
function enter(n, at, how) {
  clearTimeout(endT);
  const sc = POEM.scenes[n];
  if (cur) cur.destroy();
  if (curRoot) {
    const old = curRoot;
    if (how === 'same') old.remove();
    else { old.classList.add('leave'); setTimeout(() => old.remove(), 600); }
  }
  const root = h('div', { class: `scene${how === 'same' ? ' same' : ''}` });
  stage.append(root);
  curRoot = root; si = n; li = at;
  document.documentElement.style.setProperty('--accent', C[sc.accent]);
  sceneLabel.textContent = `${String(n + 1).padStart(2, '0')} / ${sc.label}`;
  cur = VIS[sc.key](root);
  if (how === 'fwd') cur.step(0, false);
  else {
    root.classList.add('ff');
    for (let k = 0; k <= at; k++) cur.step(k, true);
    root.getBoundingClientRect();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('ff')));
  }
  renderVerse(how === 'fwd');
  progress();
  if (how === 'fwd') Sky.warp(700);
  if (atEnd()) endSoon(how === 'fwd' ? 3200 : 0);
}

function start() {
  intro.classList.add('gone');
  document.body.classList.add('started');
  enter(0, 0, 'fwd');
}

function next() {
  if (si < 0) return start();
  const sc = POEM.scenes[si];
  if (li < sc.lines.length - 1) {
    li++;
    cur.step(li, false);
    addLine();
    progress();
    if (atEnd()) endSoon(3200);
  } else if (si < lastScene()) enter(si + 1, 0, 'fwd');
  else if (cur.again) cur.again();
}

function prev() {
  if (si < 0) return;
  if (li > 0) enter(si, li - 1, 'same');
  else if (si > 0) enter(si - 1, POEM.scenes[si - 1].lines.length - 1, 'back');
}

function endSoon(ms) {
  clearTimeout(endT);
  setAuto(false);
  endT = setTimeout(() => {
    if (!atEnd() || $('.end', verse)) return;
    const whole = h('button', { class: 'again', type: 'button', text: 'read the poem' });
    const again = h('button', { class: 'again', type: 'button', text: '↺ again' });
    whole.addEventListener('click', openPoem);
    again.addEventListener('click', () => enter(0, 0, 'fwd'));
    verse.append(h('div', { class: 'end' }, h('span', { class: 'from', text: POEM.from }), h('div', { class: 'btns' }, whole, again)));
  }, ms);
}

// the whole poem on one page, to read at her own pace
let closePoem = null;
function openPoem() {
  if (closePoem) return;
  const words = text => text.split(/(\*[^*]+\*)/).filter(Boolean)
    .map(part => (part.length > 2 && part.startsWith('*') && part.endsWith('*') ? h('em', { text: part.slice(1, -1) }) : part));
  const close = h('button', { class: 'close', type: 'button', 'aria-label': 'Close', text: '×' });
  const again = h('button', { class: 'again', type: 'button', text: '↺ again' });
  const sheet = h('div', { class: 'sheet' },
    h('p', { class: 'kicker', text: `for ${POEM.name}` }),
    POEM.scenes.map((sc, k) => h('div', { class: 'stanza', style: { '--accent': C[sc.accent], animationDelay: `${(.2 + k * .12).toFixed(2)}s` } },
      sc.lines.map(t => h('p', {}, words(t))))),
    h('p', { class: 'sign', text: POEM.from }),
    again);
  const box = h('div', { class: 'poem-full', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'The whole poem' }, close, sheet);
  closePoem = () => {
    closePoem = null;
    box.classList.add('closing');
    setTimeout(() => box.remove(), 400);
  };
  close.addEventListener('click', () => closePoem && closePoem());
  again.addEventListener('click', () => { closePoem(); enter(0, 0, 'fwd'); });
  document.body.append(box);
  close.focus({ preventScroll: true });
}

function setAuto(on) {
  auto = on;
  autoBtn.setAttribute('aria-pressed', String(on));
  autoBtn.textContent = on ? 'auto ❚❚' : 'auto ▸';
  clearTimeout(autoT);
  if (!on) return;
  if (si < 0) start();
  else if (atEnd()) enter(0, 0, 'fwd');
  plan();
}

function plan() {
  clearTimeout(autoT);
  if (!auto || si < 0 || atEnd()) return;
  const sc = POEM.scenes[si], words = sc.lines[li].split(/\s+/).length;
  const ms = clamp(2200 + words * 300, 3800, 7600) + ((HOLD[sc.key] || [])[li] || 0);
  autoT = setTimeout(() => { next(); plan(); }, ms);
}

function act(fn) {
  const t = performance.now();
  if (t - last < 300) return;
  last = t;
  fn();
  if (++moves > 4) hint.classList.add('gone');
  if (auto) plan();
}

let px = 0, py = 0;
addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; }, { passive: true });
addEventListener('pointerup', e => {
  if (e.target.closest('button, a, .poem-full')) return;
  const dx = e.clientX - px, dy = e.clientY - py;
  if (si < 0) return act(next);
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) return act(dx < 0 ? next : prev);
  if (Math.hypot(dx, dy) < 14) act(e.clientX < innerWidth * .28 ? prev : next);
});
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (closePoem) { if (e.key === 'Escape') closePoem(); return; }
  if (['ArrowRight', 'ArrowDown', ' ', 'Enter', 'PageDown'].includes(e.key)) { e.preventDefault(); act(next); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); act(prev); }
  else if (e.key === 'a' || e.key === 'A') setAuto(!auto);
});
autoBtn.addEventListener('click', () => setAuto(!auto));

// wait for the neon font before the name lights up
const fontsReady = () => document.body.classList.add('fonts');
Promise.race([
  document.fonts && document.fonts.load ? document.fonts.load('64px Monoton') : Promise.resolve(),
  new Promise(r => setTimeout(r, 2500)),
]).then(fontsReady, fontsReady);

// #3.2 opens scene 3 at line 2
const jump = location.hash.match(/^#(\d+)(?:\.(\d+))?$/);
if (jump) {
  const n = clamp(+jump[1], 1, POEM.scenes.length) - 1;
  const l = clamp(+(jump[2] || 1), 1, POEM.scenes[n].lines.length) - 1;
  intro.classList.add('gone');
  document.body.classList.add('started');
  enter(n, l, 'back');
}
if (/[?&]auto\b/.test(location.search)) setAuto(true);

console.log('%c#include <loveio.h>%c\nif (today == your_birthday) render(multiverse);  // still compiling since 2015',
  'color:#ff3fb4;font:14px monospace', 'color:#39e6ff;font:12px monospace');
})();
