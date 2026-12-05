(() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CREAM = "#f4e4c9";

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp = (v) => Math.min(1, Math.max(0, v));

  const SHAPES = {
    sakura: {
      outlines: [
        "M50 47.5C54.16 43.34 61.48 35.01 61.48 27.27C61.48 20.72 58.08 17.75 54.34 17.75C52.04 17.75 50.68 20.39 50 21.57C49.32 20.39 47.96 17.75 45.66 17.75C41.92 17.75 38.52 20.72 38.52 27.27C38.52 35.01 45.84 43.34 50 47.5Z",
        "M54.28 50.61C59.53 53.28 69.71 57.66 77.07 55.27C83.29 53.25 85.07 49.1 83.91 45.54C83.2 43.36 80.28 42.88 78.94 42.6C79.86 41.58 81.94 39.48 81.23 37.29C80.08 33.74 76.2 31.42 69.97 33.44C62.62 35.83 56.95 45.36 54.28 50.61Z",
        "M52.65 55.64C51.72 61.46 50.71 72.49 55.25 78.75C59.1 84.05 63.6 84.46 66.62 82.26C68.48 80.91 68.03 77.98 67.88 76.61C69.13 77.18 71.78 78.51 73.64 77.16C76.66 74.96 77.67 70.56 73.82 65.26C69.27 59 58.46 56.56 52.65 55.64Z",
        "M47.35 55.64C41.54 56.56 30.73 59 26.18 65.26C22.33 70.56 23.34 74.96 26.36 77.16C28.22 78.51 30.87 77.18 32.12 76.61C31.97 77.98 31.52 80.91 33.38 82.26C36.4 84.46 40.9 84.05 44.75 78.75C49.29 72.49 48.28 61.46 47.35 55.64Z",
        "M45.72 50.61C43.05 45.36 37.38 35.83 30.03 33.44C23.8 31.42 19.92 33.74 18.77 37.29C18.06 39.48 20.14 41.58 21.06 42.6C19.72 42.88 16.8 43.36 16.09 45.54C14.93 49.1 16.71 53.25 22.93 55.27C30.29 57.66 40.47 53.28 45.72 50.61Z",
      ],
      marks: [[50, 52, 2.4]],
    },
    drift: {
      outlines: [
        "M12 61C15.78 66.39 23.53 76.06 32.04 77.56C39.24 78.83 43.18 75.66 43.9 71.55C44.35 69.02 41.71 67.01 40.53 66.03C41.98 65.51 45.14 64.53 45.59 62C46.31 57.89 43.7 53.57 36.49 52.3C27.98 50.79 17.39 57.22 12 61Z",
      ],
      lines: [
        "M90 43C88 43.33 81.83 45.33 78 45C74.17 44.67 69.67 42.83 67 41C64.33 39.17 62.17 36.08 62 34C61.83 31.92 64.33 28.92 66 28.5C67.67 28.08 71.33 29.92 72 31.5C72.67 33.08 71.67 35.92 70 38C68.33 40.08 64.5 42.17 62 44C59.5 45.83 57 47.5 55 49C53 50.5 50.83 52.33 50 53",
        "M89 58C87.17 58.92 81.83 62.25 78 63.5C74.17 64.75 69.83 65.42 66 65.5C62.17 65.58 56.83 64.25 55 64",
      ],
      marks: [[90, 43, 2]],
    },
    tulip: {
      outlines: [
        "M47 59 C35 59 28 51 28 39 C28 32 28 26 29.5 22 C30.3 20 32.5 20 34 21.5 C37 24.5 39 28 40 32 C41 25 43 18 45.2 15.2 C46 14.2 48 14.2 48.8 15.2 C51 18 53 25 54 32 C55 28 57 24.5 60 21.5 C61.5 20 63.7 20 64.5 22 C66 26 66 32 66 39 C66 51 59 59 47 59 Z",
        "M47.5 83 C48 74 54 68 60 64.5 C64 62 66.5 59.5 68.5 56.5 C69.8 54.8 71.6 55.5 71.4 57.6 C70.8 65 66.5 72 60 76 C55 79 50.5 80 47.5 83 Z",
      ],
      lines: ["M47 59.2 C47.6 69 46.6 77 47 86"],
    },
  };

  function stipple(shape, w, h, gap, measure) {
    const size = w < h ? Math.min(w * 0.82, h * 0.5) : Math.min(w, h) * 0.62;
    const k = size / 100;
    const ox = w / 2 - size / 2,
      oy = h / 2 - size / 2;
    const edge = (gap * 0.8) / k,
      inner = (gap * 1.5) / k,
      sparse = (gap * 1.6) / k;
    const stroke = [],
      fill = [];
    const near = new Map();
    const key = (x, y) => Math.floor(x / inner) + "," + Math.floor(y / inner);
    const remember = (x, y) => {
      const id = key(x, y);
      if (!near.has(id)) near.set(id, []);
      near.get(id).push([x, y]);
    };
    const crowded = (x, y, d) => {
      const cx = Math.floor(x / inner),
        cy = Math.floor(y / inner);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const [px, py] of near.get(cx + i + "," + (cy + j)) || []) if ((px - x) ** 2 + (py - y) ** 2 < d * d) return true;
      return false;
    };
    const screen = (x, y, s) => ({ x: ox + x * k, y: oy + y * k, s });

    const marks = shape.marks || [];
    if (marks[0]) {
      stroke.push(screen(...marks[0]));
      remember(marks[0][0], marks[0][1]);
    }
    const traced = [
      ...(shape.outlines || []).map((d) => [d, true]),
      ...(shape.shells || []).map((d) => [d, true]),
      ...(shape.lines || []).map((d) => [d, false]),
    ];
    for (const [d, closed] of traced) {
      measure.setAttribute("d", d);
      const length = measure.getTotalLength();
      const n = Math.max(3, Math.round(length / (closed ? edge : sparse)));
      for (let i = 0; i < (closed ? n : n + 1); i++) {
        const p = measure.getPointAtLength((length * i) / n);
        if (crowded(p.x, p.y, (closed ? edge : sparse) * 0.7)) continue;
        remember(p.x, p.y);
        stroke.push(screen(p.x, p.y, 1));
      }
    }
    for (const m of marks.slice(1)) stroke.push(screen(...m));

    if (shape.disc) {
      const { cx, cy, r } = shape.disc;
      const count = Math.round(((Math.PI * (r * 0.9) ** 2) / (inner * inner)) * 1.1);
      for (let i = 0; i < count; i++) {
        const rr = r * 0.88 * Math.sqrt((i + 0.5) / count),
          th = i * 2.39996;
        fill.push(screen(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr, 0.42 + 0.4 * (1 - rr / r)));
      }
    } else {
      const pen = document.createElement("canvas").getContext("2d");
      for (const d of shape.outlines || []) {
        const area = new Path2D(d);
        measure.setAttribute("d", d);
        const box = measure.getBBox();
        const tries = Math.round(((box.width * box.height) / (inner * inner)) * 14);
        for (let t = 0; t < tries; t++) {
          const x = box.x + Math.random() * box.width,
            y = box.y + Math.random() * box.height;
          if (!pen.isPointInPath(area, x, y) || crowded(x, y, inner)) continue;
          remember(x, y);
          fill.push(screen(x, y, 0.42 + Math.random() * 0.12));
        }
      }
    }
    return { stroke, fill };
  }

  function ring(cx, cy, r, gap) {
    const count = Math.max(60, Math.round((Math.PI * 2 * r) / (gap * 0.8)));
    const stroke = Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, s: 1 };
    });
    return { stroke, fill: [] };
  }

  function globeTarget(w, h) {
    const c = document.querySelector('#cover header figure > svg circle[r="189"]');
    const b = c && c.getBoundingClientRect();
    if (!b || !b.width || b.bottom < 0 || b.top > h) return [w / 2, h / 2, Math.min(w, h) * 0.25];
    return [b.left + b.width / 2, b.top + b.height / 2, Math.min(b.width, b.height) / 2];
  }

  function makeDust(count) {
    return Array.from({ length: count }, () => ({
      u: Math.random(),
      v: Math.random(),
      r: 0.45 + Math.pow(Math.random(), 3) * 0.85,
      a: 0.28 + Math.random() * 0.35,
      vx: (Math.random() - 0.5) * 0.000012,
      vy: -(0.000004 + Math.random() * 0.000012),
      ph: Math.random() * Math.PI * 2,
      dx: 0,
      dy: 0,
    }));
  }

  function drawDust(g, dust, W, H, t, dt, mouse, oy = 0) {
    g.fillStyle = CREAM;
    for (const p of dust) {
      p.u = (p.u + p.vx * dt + 1) % 1;
      p.v = (p.v + p.vy * dt + 1) % 1;
      let x = p.u * W + Math.sin(t * 0.00035 + p.ph) * 10;
      let y = p.v * H - oy + Math.cos(t * 0.0003 + p.ph) * 8;
      if (mouse) {
        const ex = x - mouse[0],
          ey = y - mouse[1],
          d = Math.hypot(ex, ey);
        if (d < 130 && d > 0) {
          p.dx += (ex / d) * (1 - d / 130) * 1.4;
          p.dy += (ey / d) * (1 - d / 130) * 1.4;
        }
      }
      p.dx *= 0.94;
      p.dy *= 0.94;
      x += p.dx;
      y += p.dy;
      g.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t * 0.0008 + p.ph));
      g.beginPath();
      g.arc(x, y, p.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  const view = { w: innerWidth, h: innerHeight };
  const density = (area) => Math.round(Math.min(240, Math.max(80, area / 6000)));
  const dust = makeDust(density(view.w * view.h));

  function coverDrift() {
    const field = document.querySelector(".cover-field");
    if (!field) return;
    const canvas = document.createElement("canvas");
    canvas.className = "drift";
    canvas.setAttribute("aria-hidden", "true");
    field.prepend(canvas);
    const g = canvas.getContext("2d");
    const dpr = Math.min(2, devicePixelRatio || 1);
    const top = field.getBoundingClientRect().top + scrollY;
    let W = 0,
      H = 0,
      rest = [],
      frame = 0,
      last = 0,
      mouse = null,
      visible = true;
    const size = () => {
      W = field.clientWidth;
      H = field.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const below = Math.max(0, H - (view.h - top));
      if (Math.abs(rest.length - density(W * below)) > 20) rest = below > 40 ? makeDust(density(W * below)) : [];
    };
    const loop = (now) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      g.clearRect(0, 0, W, H);
      drawDust(g, dust, W, view.h, now, dt, mouse, top);
      if (rest.length) drawDust(g, rest, W, Math.max(0, H - (view.h - top)), now, dt, mouse, -(view.h - top));
      frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!frame && visible && !document.hidden) {
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    new ResizeObserver(size).observe(field);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    }).observe(field);
    document.addEventListener("visibilitychange", wake);
    field.addEventListener(
      "pointermove",
      (e) => {
        const r = field.getBoundingClientRect();
        mouse = [e.clientX - r.left, e.clientY - r.top];
      },
      { passive: true },
    );
    field.addEventListener("pointerleave", () => (mouse = null));
    size();
    wake();
  }

  function intro(done) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!location.hash) scrollTo(0, 0);

    const field = document.querySelector(".cover-field");
    const veil = document.createElement("div");
    veil.className = "veil";
    veil.setAttribute("aria-hidden", "true");
    veil.style.background = getComputedStyle(field || document.body).backgroundColor;
    veil.innerHTML =
      '<canvas></canvas><svg class="veil-measure" width="0" height="0"><path/></svg>' +
      '<p class="veil-file">Case file INB30025 <span>Reina Mori</span></p>' +
      '<p class="veil-step"><b>01</b><span></span></p><p class="veil-skip">Click to skip</p>';
    document.body.append(veil);
    const measure = veil.querySelector(".veil-measure path");

    const canvas = veil.querySelector("canvas");
    const g = canvas.getContext("2d");
    const dpr = Math.min(2, devicePixelRatio || 1);
    const { w, h } = view;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);

    const gap = Math.max(7, Math.min(11, Math.round(Math.min(w, h) / 80)));
    const dotMax = Math.max(1.9, gap * 0.22);
    const shapes = [
      { at: 0, label: "Tokyo, Japan", make: () => stipple(SHAPES.sakura, w, h, gap, measure) },
      { at: 1600, label: "9,300 km west", make: () => stipple(SHAPES.drift, w, h, gap, measure) },
      { at: 3200, label: "Almere, the Netherlands", make: () => stipple(SHAPES.tulip, w, h, gap, measure) },
      { at: 4800, label: "Between Tokyo and Almere", make: () => ring(...globeTarget(w, h), gap) },
    ];
    const end = 6100,
      fade = 380,
      grow = 420;
    for (const s of shapes.slice(0, 3)) s.dots = plan(s.make());

    function plan({ stroke, fill }) {
      const out = stroke.map((p, i) => ({ ...p, wait: 60 + (i / Math.max(1, stroke.length - 1)) * 520 }));
      for (const p of fill) out.push({ ...p, wait: 420 + Math.random() * 320 });
      for (const p of out) {
        p.jx = (Math.random() - 0.5) * 12;
        p.jy = (Math.random() - 0.5) * 12;
      }
      return out;
    }

    const step = veil.querySelector(".veil-step");
    let shown = -1,
      mouse = null,
      frame,
      leaving = false,
      start = performance.now(),
      last = start;

    function label(i) {
      shown = i;
      step.querySelector("b").textContent = String(i + 1).padStart(2, "0");
      step.querySelector("span").textContent = shapes[i].label;
      step.classList.remove("swap");
      void step.offsetWidth;
      step.classList.add("swap");
    }

    function paint(shape, t, out) {
      if (!shape.dots) shape.dots = plan(shape.make());
      const local = t - shape.at;
      const gone = out === null ? 0 : clamp((t - out) / fade);
      if (gone >= 1) return;
      for (const d of shape.dots) {
        const p = ease(clamp((local - d.wait) / grow));
        if (p <= 0) continue;
        const x = d.x + d.jx * gone,
          y = d.y + d.jy * gone + (1 - p) * 3;
        let r = dotMax * d.s * p * (1 - gone);
        if (mouse) {
          const m = Math.hypot(x - mouse[0], y - mouse[1]);
          if (m < 110) r *= 1 + 0.8 * (1 - m / 110);
        }
        if (r < 0.2) continue;
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, Math.PI * 2);
      }
    }

    function draw(now) {
      const t = now - start;
      const dt = Math.min(64, now - last);
      last = now;
      let i = 0;
      while (i < shapes.length - 1 && t >= shapes[i + 1].at) i++;
      if (i !== shown && !leaving) label(i);
      g.clearRect(0, 0, w, h);
      if (!leaving) drawDust(g, dust, w, h, now, dt, mouse);
      g.fillStyle = CREAM;
      g.beginPath();
      if (i > 0) paint(shapes[i - 1], t, shapes[i].at);
      paint(shapes[i], t, null);
      g.fill();
      if (t >= end && !leaving) finish();
      frame = requestAnimationFrame(draw);
    }

    function finish() {
      if (leaving) return;
      leaving = true;
      veil.classList.add("lift");
      root.classList.remove("intro");
      root.classList.add("opened");
      if (typeof window.startFlight === "function") window.startFlight();
      try {
        sessionStorage.setItem("case-opened", "1");
      } catch (_) {}
      removeEventListener("keydown", finish);
      setTimeout(() => {
        cancelAnimationFrame(frame);
        veil.remove();
      }, 900);
      done();
    }

    veil.addEventListener("pointermove", (e) => (mouse = [e.clientX, e.clientY]));
    veil.addEventListener("pointerleave", () => (mouse = null));
    veil.addEventListener("click", finish);
    addEventListener("keydown", finish);
    addEventListener("resize", () => shown < shapes.length - 1 && finish(), { once: true });
    frame = requestAnimationFrame(draw);
  }

  function countUp() {
    const watch = new IntersectionObserver(
      (items) => {
        for (const { target, isIntersecting } of items) {
          if (!isIntersecting) continue;
          watch.unobserve(target);
          const goal = Number(target.dataset.goal);
          const began = performance.now();
          const run = (now) => {
            const p = Math.min(1, (now - began) / 1100);
            target.textContent = Math.round(goal * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(run);
          };
          requestAnimationFrame(run);
        }
      },
      { threshold: 0.6 },
    );
    for (const el of document.querySelectorAll(".stats strong")) {
      const goal = parseInt(el.textContent, 10);
      if (Number.isNaN(goal)) continue;
      el.dataset.goal = goal;
      el.parentElement.setAttribute("aria-label", el.parentElement.textContent.trim().replace(/\s+/, " "));
      el.textContent = "0";
      watch.observe(el);
    }
  }

  function progress() {
    const bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.append(bar);
    const set = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--read", max > 0 ? scrollY / max : 0);
    };
    addEventListener("scroll", set, { passive: true });
    set();
  }

  function splitHeadings() {
    for (const tab of document.querySelectorAll(".chapter .folder-tab")) {
      const words = tab.textContent.split(/(\s+)/);
      tab.setAttribute("aria-label", tab.textContent);
      tab.textContent = "";
      let n = 0;
      for (const word of words) {
        if (/^\s+$/.test(word)) {
          tab.append(word);
          continue;
        }
        const span = document.createElement("span");
        span.className = "word";
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--i", n++);
        span.textContent = word;
        tab.append(span);
      }
    }
  }

  function open() {
    root.classList.remove("intro");
    root.classList.add("opened");
    document.querySelector(".veil")?.remove();
  }

  progress();
  if (still) return;
  countUp();
  splitHeadings();
  if (!root.classList.contains("intro")) return coverDrift();
  try {
    intro(coverDrift);
  } catch (_) {
    open();
    coverDrift();
  }
})();
