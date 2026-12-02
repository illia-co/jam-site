(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if ('ResizeObserver' in window) paper();
  if (!('IntersectionObserver' in window)) return;

  // The app's SoundWaves (src/components/signal/SoundWaves.tsx), lively. They stop off-screen and in background.
  document.querySelectorAll('.waves').forEach(function (svg) {
    const bars = Array.from(svg.querySelectorAll('rect'));
    const H = svg.viewBox.baseVal.height;
    const w = bars[0].width.baseVal.value;
    const from = Number(svg.dataset.from);
    const of = Number(svg.dataset.of);
    let seen = false;
    let running = false;
    const frame = function (ms) {
      if (!seen || still.matches) {
        running = false;
        return;
      }
      const t = (ms / 5200) * Math.PI * 2;
      bars.forEach(function (b, k) {
        const i = from + k;
        const pos = i / (of - 1);
        const bell = Math.pow(Math.sin(Math.PI * (0.08 + pos * 0.84)), 1.4);
        const sway = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.9);
        const drift = 0.6 + 0.4 * Math.sin(t * 3 - (i * 0.7 + 1.3));
        const h = Math.max(w, Math.min(1, bell * (0.4 + 0.55 * sway * drift)) * H);
        b.setAttribute('y', (H - h) / 2);
        b.setAttribute('height', h);
      });
      requestAnimationFrame(frame);
    };
    const start = function () {
      if (running || !seen) return;
      running = true;
      requestAnimationFrame(frame);
    };
    new IntersectionObserver(function (e) {
      seen = e[0].isIntersecting;
      start();
    }).observe(svg);
    still.addEventListener('change', start);
  });

  // The menu: where you are is a thick piece of the rule.
  const links = Array.from(document.querySelectorAll('.top nav a'));
  const seen = new Set();
  const mark = function () {
    // Gigs and Band stand side by side: the one you asked for, or the first.
    const here = links.filter(function (l) { return seen.has(l.hash); });
    const at = here.find(function (l) { return l.hash === location.hash; }) || here[0];
    links.forEach(function (l) {
      if (l === at) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
  };
  const spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) seen.add('#' + e.target.id);
      else seen.delete('#' + e.target.id);
    });
    mark();
  }, { rootMargin: '-35% 0px -64% 0px' });
  addEventListener('hashchange', mark);
  links.forEach(function (l) {
    const at = document.getElementById(l.hash.slice(1));
    if (at && l.pathname === location.pathname) spy.observe(at);
  });

  if (still.matches) return;

  // Once, when it comes into view. Without JS everything is simply there.
  const once = function (el, waiting, threshold) {
    el.classList.add(waiting);
    const io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      el.classList.remove(waiting);
    }, { threshold: threshold });
    io.observe(el);
  };
  moment();
  document.querySelectorAll('.rise').forEach(function (el) {
    if (el.getBoundingClientRect().top > window.innerHeight) once(el, 'wait', 0.15);
  });

  // The chord sheet plays: one line after the other, while it is on screen.
  const lines = Array.from(document.querySelectorAll('.sheet p:not(.song)'));
  if (lines.length) {
    let at = 0;
    let timer = 0;
    new IntersectionObserver(function (e) {
      clearInterval(timer);
      if (!e[0].isIntersecting) return;
      timer = setInterval(function () {
        lines[at].classList.remove('now');
        at = (at + 1) % lines.length;
        lines[at].classList.add('now');
      }, 2308); // a bar of 4 at 104 BPM
    }).observe(lines[0].parentNode);
  }

  // The statement lights word by word as you scroll through it.
  const line = document.querySelector('.statement p');
  if (line) {
    const words = line.textContent.split(' ').map(function (word) {
      const s = document.createElement('span');
      s.textContent = word;
      return s;
    });
    line.textContent = '';
    words.forEach(function (s) {
      line.append(s, ' ');
    });
    let queued = false;
    const light = function () {
      queued = false;
      const r = line.getBoundingClientRect();
      const v = window.innerHeight;
      const p = (v * 0.85 - r.top) / (v * 0.35 + r.height);
      words.forEach(function (s, i) {
        s.classList.toggle('on', p * words.length > i);
      });
    };
    addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(light);
    }, { passive: true });
    light();
  }

  /**
   * The moment, played by the scroll: two waves come in from the sides, touch, and what they share swells and lights.
   * Scrolling back plays it backwards. Only the ripple at the touch runs on its own clock.
   */
  function moment() {
    const stage = document.querySelector('.stage');
    if (!stage) return;
    const pin = stage.querySelector('.pin');
    const svg = stage.querySelector('.moment');
    const said = stage.querySelector('.said');
    const title = stage.querySelector('h2');
    const below = [stage.querySelector('.line'), stage.querySelector('.note')];
    const sides = [svg.querySelector('.up'), svg.querySelector('.down')];
    const words = svg.querySelectorAll('.word');
    const who = svg.querySelectorAll('.who');
    const MID = Number(svg.dataset.mid);
    const HALF = Number(svg.dataset.half);
    const COLS = Number(svg.dataset.cols);
    const bars = sides.flatMap(function (g, side) {
      return Array.from(g.children, function (el) {
        const i = Number(el.dataset.i);
        // Each half is drawn from its own side: mine from the left, theirs from the right.
        const order = side ? 1 - i / (COLS - 1) : i / (COLS - 1);
        return { el: el, up: !side, order: order, off: Math.abs(i / (COLS - 1) - 0.5) * 2, v: Number(el.dataset.v), l: el.dataset.l ? Number(el.dataset.l) : null, d: Number(el.dataset.d || 0), shared: el.classList.contains('shared') };
      });
    });
    title.setAttribute('aria-label', title.textContent);
    const letters = Array.from(title.textContent, function (ch) {
      const s = document.createElement('span');
      s.textContent = ch;
      s.setAttribute('aria-hidden', 'true');
      return s;
    });
    title.replaceChildren.apply(title, letters);
    stage.classList.add('scrub');

    const clamp = function (x) { return Math.max(0, Math.min(1, x)); };
    const seg = function (p, from, to) { return clamp((p - from) / (to - from)); };
    const out = function (x) { return 1 - Math.pow(1 - x, 3); };
    const inOut = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
    const back = function (x) { return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
    const TOUCH = 0.46;
    const RIPPLE = 1100;
    let at = 0;
    let touched = -1e6;
    let live = false;
    let running = false;

    const draw = function (p, now) {
      const meet = inOut(seg(p, 0.1, TOUCH));
      const gap = 1 - out(seg(p, 0.34, TOUCH));
      const s = (now - touched) / RIPPLE;
      const ripple = s >= 0 && s < 1 ? 1 - s : 0;
      const shift = (1 - meet) * 300;
      sides[0].setAttribute('transform', 'translate(' + -shift + ' ' + -gap * 34 + ')');
      sides[1].setAttribute('transform', 'translate(' + shift + ' ' + gap * 34 + ')');
      bars.forEach(function (b) {
        const grow = out(seg(p, b.order * 0.1, 0.08 + b.order * 0.1));
        let v = b.v * grow;
        let lit = 0;
        if (b.l !== null) {
          const x = seg(p, TOUCH + b.d * 0.1, TOUCH + 0.13 + b.d * 0.1);
          v += (b.l - b.v) * (x <= 0 ? 0 : back(x));
          lit = seg(x, 0, 0.6);
        }
        if (ripple) v *= 1 + 0.55 * ripple * Math.exp(-Math.pow(b.off - s * 1.25, 2) / 0.012);
        const h = Math.max(0, v) * HALF + 2;
        b.el.setAttribute('height', h);
        b.el.setAttribute('y', b.up ? MID + 2 - h : MID - 2);
        // Overprinted whole: nothing of the ink under it shows at the edges.
        b.el.setAttribute('opacity', b.shared ? lit : lit < 1 ? clamp(grow * 1.5) : 0);
      });
      words.forEach(function (w, i) { w.style.opacity = seg(p, 0.62 + i * 0.03, 0.67 + i * 0.03); });
      who.forEach(function (w, i) {
        w.style.opacity = seg(p, 0.06, 0.12) * (1 - seg(p, 0.32, 0.4));
        w.setAttribute('transform', 'translate(' + (i ? 1 : -1) * shift * 0.12 + ' 0)');
      });
      // The wave has the stage to itself, then makes room for the words.
      const rise = inOut(seg(p, 0.58, 0.74));
      const room = said.offsetHeight / 2;
      svg.style.transform = 'translateY(' + (1 - rise) * room + 'px) scale(' + (1.12 - 0.12 * rise) + ')';
      letters.forEach(function (l, i) {
        const x = seg(p, 0.68 + i * 0.008, 0.76 + i * 0.008);
        l.style.opacity = clamp(x * 2);
        l.style.transform = 'translateY(' + (1 - out(x)) * 0.7 + 'em) scale(' + (x <= 0 ? 0.8 : 0.8 + 0.2 * back(x)) + ')';
      });
      below.forEach(function (el, i) {
        const x = out(seg(p, 0.82 + i * 0.04, 0.88 + i * 0.04));
        el.style.opacity = x;
        el.style.transform = 'translateY(' + (1 - x) * 16 + 'px)';
      });
    };

    const target = function () {
      return clamp(-stage.getBoundingClientRect().top / (stage.offsetHeight - pin.offsetHeight));
    };
    const frame = function (now) {
      if (!live) { running = false; return; }
      const to = target();
      const was = at;
      at = Math.abs(to - at) < 0.0005 ? to : at + (to - at) * 0.16;
      if (was < TOUCH && at >= TOUCH) touched = now;
      draw(at, now);
      if (at === to && now - touched > RIPPLE) { running = false; return; }
      requestAnimationFrame(frame);
    };
    const wake = function () {
      if (running || !live) return;
      running = true;
      requestAnimationFrame(frame);
    };
    new IntersectionObserver(function (e) {
      live = e[0].isIntersecting;
      wake();
    }).observe(stage);
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    at = target();
    draw(at, performance.now());
  }

  /**
   * Jam's paper, drawn at its real size (src/components/print/shape.tsx): one hairline all the way round over a crisp edge.
   * open: a notice whose foot is a strip · strip: the answer torn off it · holes: a sheet that gets played.
   */
  function paper() {
    const R = 16;
    const EDGE = 2;
    const RAG = 4;
    const o = 0.5;
    const noise = function (n) {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    // Where paper gave way: short uneven fibres, never a saw.
    const torn = function (w) {
      const n = Math.max(8, Math.round(w / 5));
      return Array.from({ length: n + 1 }, function (_, i) {
        return [(w * i) / n, RAG * (0.15 + 0.85 * noise(17 + i)) * (i % 2 ? 1 : 0.55)];
      });
    };
    const along = function (pts) {
      return pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
    };
    const path = function (cls, d, y) { return '<path class="' + cls + '" d="' + d + '"' + (y ? ' transform="translate(0 ' + y + ')"' : '') + '/>'; };
    // By day paper lies on the page: one short soft shadow in its own outline (Shadow). At night it is lit, so there is none.
    const shade = function (d) {
      return '<g class="shade" transform="translate(0 5)">' + [12, 10, 8.4, 7, 5.6, 4.2, 2.8, 1.4].map(function (x) { return '<path d="' + d + '" stroke-width="' + x * 2 + '"/>'; }).join('') + '</g>';
    };
    const kinds = {
      holes: function (w, h) {
        const d = 'M' + (o + R) + ' ' + o + ' H' + (w - o - R) + ' A16 16 0 0 1 ' + (w - o) + ' ' + (o + R) + ' V' + (h - o - R) + ' A16 16 0 0 1 ' + (w - o - R) + ' ' + (h - o) + ' H' + (o + R) + ' A16 16 0 0 1 ' + o + ' ' + (h - o - R) + ' V' + (o + R) + ' A16 16 0 0 1 ' + (o + R) + ' ' + o + ' Z';
        let holes = '';
        for (let i = 0; i < 6; i++) {
          const x = (w * (i + 0.5)) / 6;
          holes += '<circle class="hole" cx="' + x + '" cy="20" r="6"/>' + path('rim', 'M' + (x - 6) + ' 20 A6 6 0 0 1 ' + (x + 6) + ' 20');
        }
        return shade(d) + path('edge', d, EDGE) + path('fill', d) + path('line', d) + holes;
      },
      open: function (w, h, el) {
        const d = 'M' + o + ' ' + h + ' V' + (o + R) + ' A16 16 0 0 1 ' + (o + R) + ' ' + o + ' H' + (w - o - R) + ' A16 16 0 0 1 ' + (w - o) + ' ' + (o + R) + ' V' + h;
        // What the sheet keeps where the strip was.
        const rest = torn(w).map(function (p) { return [p[0], h + p[1]]; });
        // It lies there with its strip.
        const f = h + el.nextElementSibling.offsetHeight;
        const whole = d.replace(/V[\d.]+$/, 'V' + (f - R)) + ' A16 16 0 0 1 ' + (w - R) + ' ' + f + ' H' + R + ' A16 16 0 0 1 ' + o + ' ' + (f - R) + ' Z';
        // Through the tear you see the page.
        return shade(whole) + path('hole', 'M1 ' + (h - 2) + ' H' + (w - 1) + ' V' + (h + 20) + ' H1 Z') + path('fill', d + ' L' + along(rest.slice().reverse()) + ' Z') + path('line', d) + path('line', 'M' + along(rest));
      },
      strip: function (w, h) {
        const top = torn(w - 2 * o).map(function (p) { return [p[0] + o, p[1] + o]; });
        const foot = function (to) { return 'V' + (h - o - R) + ' A16 16 0 0 1 ' + (w - o - R) + ' ' + (h - o) + ' H' + (o + R) + ' A16 16 0 0 1 ' + o + ' ' + (h - o - R) + ' V' + to; };
        const d = 'M' + along(top) + ' ' + foot(top[0][1]) + ' Z';
        return path('edge', 'M' + o + ' ' + h / 2 + ' H' + (w - o) + ' ' + foot(h / 2) + ' Z', EDGE) + path('fill', d) + path('line', d);
      },
    };
    document.querySelectorAll('[data-paper]').forEach(function (el) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'backing');
      svg.setAttribute('aria-hidden', 'true');
      el.prepend(svg);
      new ResizeObserver(function () {
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (!w || !h) return;
        svg.setAttribute('width', w);
        svg.setAttribute('height', h + EDGE);
        svg.innerHTML = kinds[el.dataset.paper](w, h, el);
        el.classList.add('drawn');
      }).observe(el);
    });
  }
})();
