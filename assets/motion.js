(() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function gridShape(draw, w, h, gap, shade) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = "#000";
    g.strokeStyle = "#000";
    const box = draw(g, w, h);
    const data = g.getImageData(0, 0, w, h).data;
    const ox = (w % gap) / 2 + gap / 2, oy = (h % gap) / 2 + gap / 2;
    const points = [];
    for (let y = oy; y < h; y += gap)
      for (let x = ox; x < w; x += gap)
        if (data[(Math.round(y) * w + Math.round(x)) * 4 + 3] > 128) points.push({ x, y, s: shade(x, y, box) });
    return points;
  }

  function sun(g, w, h) {
    const r = Math.min(w, h) * 0.21;
    g.beginPath();
    g.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    g.fill();
    return { cx: w / 2, cy: h / 2, r };
  }
  const sunShade = (x, y, b) => 1 - 0.55 * Math.pow(Math.hypot(x - b.cx, y - b.cy) / b.r, 2);

  function route(g, w, h) {
    const s = Math.min(w, h);
    const ax = w / 2 + s * 0.4, ay = h / 2 + s * 0.06;
    const bx = w / 2 - s * 0.4, by = h / 2 + s * 0.02;
    g.lineWidth = s * 0.022;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(ax, ay);
    g.quadraticCurveTo(w / 2, h / 2 - s * 0.42, bx, by);
    g.stroke();
    for (const [x, y, k] of [[ax, ay, 0.06], [bx, by, 0.045]]) {
      g.beginPath();
      g.arc(x, y, s * k, 0, Math.PI * 2);
      g.fill();
    }
    return { ax, bx };
  }
  const routeShade = (x, y, b) => 0.55 + 0.45 * ((x - b.bx) / (b.ax - b.bx));

  function tulip(g, w, h) {
    const s = Math.min(w, h) * 0.55;
    const top = h / 2 - s * 0.42, bottom = h / 2 + s * 0.45;
    g.save();
    g.translate(w / 2, h / 2 - s * 0.08);
    g.scale(s / 100, s / 100);
    g.beginPath();
    g.moveTo(-25, -22);
    g.quadraticCurveTo(-31, 18, 0, 27);
    g.quadraticCurveTo(31, 18, 25, -22);
    g.lineTo(13, -7);
    g.lineTo(0, -34);
    g.lineTo(-13, -7);
    g.closePath();
    g.fill();
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 25);
    g.quadraticCurveTo(3, 52, -1, 78);
    g.stroke();
    g.beginPath();
    g.moveTo(0, 72);
    g.quadraticCurveTo(-32, 54, -32, 30);
    g.quadraticCurveTo(-10, 44, 0, 62);
    g.fill();
    g.restore();
    return { top, bottom };
  }
  const tulipShade = (x, y, b) => 1 - 0.45 * ((y - b.top) / (b.bottom - b.top));

  function ring(cx, cy, r, gap) {
    const count = Math.max(60, Math.round((Math.PI * 2 * r) / (gap * 0.95)));
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, s: 0.85 };
    });
  }

  function byAngle(points, w, h) {
    return points
      .map((p) => ({ ...p, a: Math.atan2(p.y - h / 2, p.x - w / 2), d: Math.hypot(p.x - w / 2, p.y - h / 2) }))
      .sort((p, q) => p.a - q.a || p.d - q.d);
  }

  function globeTarget(w, h) {
    const svg = document.querySelector("#cover header figure > svg");
    const box = svg && svg.getBoundingClientRect();
    if (!box || !box.width || box.bottom < 0 || box.top > h) return [w / 2, h / 2, Math.min(w, h) * 0.25];
    const k = box.width / 500;
    return [box.left + 250 * k, box.top + 205 * k, 189 * k];
  }

  function intro() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!location.hash) scrollTo(0, 0);

    const field = document.querySelector(".cover-field");
    const paper = getComputedStyle(field || document.body).backgroundColor;

    const veil = document.createElement("div");
    veil.className = "veil";
    veil.setAttribute("aria-hidden", "true");
    veil.style.background = paper;
    veil.innerHTML =
      '<canvas></canvas><p class="veil-file">Case file INB30025 <span>Reina Mori</span></p>' +
      '<p class="veil-step"><b>01</b><span></span></p><p class="veil-skip">Click to skip</p>';
    document.body.append(veil);

    const canvas = veil.querySelector("canvas");
    const g = canvas.getContext("2d");
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = innerWidth, h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);

    const gap = Math.max(8, Math.min(13, Math.round(Math.min(w, h) / 64)));
    const dotMax = gap * 0.36;
    const shapes = [
      { at: 0, label: "Tokyo, Japan", points: byAngle(gridShape(sun, w, h, gap, sunShade), w, h) },
      { at: 1300, label: "9,300 km west", points: byAngle(gridShape(route, w, h, gap, routeShade), w, h) },
      { at: 2850, label: "Almere, the Netherlands", points: byAngle(gridShape(tulip, w, h, gap, tulipShade), w, h) },
      { at: 4400, label: "Between Tokyo and Almere", points: null },
    ];
    const end = 5800;
    const total = Math.max(...shapes.filter((s) => s.points).map((s) => s.points.length));

    const plans = [];
    const step = veil.querySelector(".veil-step");
    let shown = -1, mouse = null, frame, start = performance.now();

    function plan(i) {
      const shape = shapes[i];
      if (!shape.points) shape.points = byAngle(ring(...globeTarget(w, h), gap), w, h);
      const k = shape.points.length;
      plans[i] = Array.from({ length: total }, (_, n) => {
        const slot = Math.floor((n * k) / total);
        const lead = n === 0 || Math.floor(((n - 1) * k) / total) !== slot;
        const p = shape.points[slot];
        const wait = i === 0 ? (Math.hypot(p.x - w / 2, p.y - h / 2) / (Math.min(w, h) * 0.21)) * 420 : (n / total) * 300;
        return { x: p.x, y: p.y, r: lead ? dotMax * Math.max(0.25, p.s) : 0, wait };
      });
      return plans[i];
    }

    function label(i) {
      shown = i;
      step.querySelector("b").textContent = String(i + 1).padStart(2, "0");
      step.querySelector("span").textContent = shapes[i].label;
      step.classList.remove("swap");
      void step.offsetWidth;
      step.classList.add("swap");
    }

    function draw(now) {
      const t = now - start;
      let i = 0;
      while (i < shapes.length - 1 && t >= shapes[i + 1].at) i++;
      if (i !== shown) label(i);
      const to = plans[i] || plan(i);
      const from = i > 0 ? plans[i - 1] || plan(i - 1) : null;
      const local = t - shapes[i].at;
      const dur = i === 0 ? 700 : 900;
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#f4e4c9";
      g.beginPath();
      for (let n = 0; n < total; n++) {
        const b = to[n], a = from ? from[n] : { x: b.x, y: b.y, r: 0 };
        const p = ease(Math.min(1, Math.max(0, (local - b.wait) / dur)));
        const x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p;
        let r = a.r + (b.r - a.r) * p;
        if (mouse && r > 0) {
          const near = Math.hypot(x - mouse[0], y - mouse[1]);
          if (near < 110) r *= 1 + 0.9 * (1 - near / 110);
        }
        if (r < 0.2) continue;
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, Math.PI * 2);
      }
      g.fill();
      if (t >= end) return finish();
      frame = requestAnimationFrame(draw);
    }

    function finish() {
      if (veil.classList.contains("lift")) return;
      cancelAnimationFrame(frame);
      veil.classList.add("lift");
      root.classList.remove("intro");
      root.classList.add("opened");
      if (typeof window.startFlight === "function") window.startFlight();
      sessionStorage.setItem("case-opened", "1");
      setTimeout(() => veil.remove(), 900);
      removeEventListener("keydown", skip);
    }

    function skip() {
      finish();
    }

    veil.addEventListener("pointermove", (e) => (mouse = [e.clientX, e.clientY]));
    veil.addEventListener("pointerleave", () => (mouse = null));
    veil.addEventListener("click", skip);
    addEventListener("keydown", skip);
    addEventListener("resize", () => shown < shapes.length - 1 && finish(), { once: true });
    frame = requestAnimationFrame(draw);
  }

  function countUp() {
    const watch = new IntersectionObserver((items) => {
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
    }, { threshold: 0.6 });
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

  if (!still) {
    countUp();
    splitHeadings();
  }
  progress();
  if (root.classList.contains("intro")) intro();
})();
