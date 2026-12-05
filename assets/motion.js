(() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const INK = ["#812b36", "#a93542", "#702833", "#332d29", "#5a614f"];

  function sample(draw, w, h, count) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = "#000";
    g.strokeStyle = "#000";
    draw(g, w, h);
    const data = g.getImageData(0, 0, w, h).data;
    const hits = [];
    const step = Math.max(2, Math.round(Math.sqrt((w * h) / 60000)));
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 128) hits.push([x, y]);
    const out = [];
    for (let i = 0; i < count; i++) {
      const p = hits[Math.floor(Math.random() * hits.length)] || [w / 2, h / 2];
      out.push([p[0] + Math.random() * step, p[1] + Math.random() * step]);
    }
    return out;
  }

  function sun(g, w, h) {
    const r = Math.min(w, h) * 0.2;
    g.beginPath();
    g.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    g.fill();
  }

  function route(g, w, h) {
    const s = Math.min(w, h);
    const ax = w / 2 + s * 0.42, ay = h / 2 + s * 0.08;
    const bx = w / 2 - s * 0.42, by = h / 2 + s * 0.02;
    g.lineWidth = s * 0.018;
    g.lineCap = "round";
    g.setLineDash([s * 0.03, s * 0.025]);
    g.beginPath();
    g.moveTo(ax, ay);
    g.quadraticCurveTo(w / 2, h / 2 - s * 0.38, bx, by);
    g.stroke();
    g.setLineDash([]);
    for (const [x, y, r] of [[ax, ay, 0.05], [bx, by, 0.035]]) {
      g.beginPath();
      g.arc(x, y, s * r, 0, Math.PI * 2);
      g.fill();
    }
  }

  function tulip(g, w, h) {
    const s = Math.min(w, h) * 0.5;
    g.save();
    g.translate(w / 2, h / 2 - s * 0.08);
    g.scale(s / 100, s / 100);
    g.beginPath();
    g.moveTo(-24, -20);
    g.quadraticCurveTo(-30, 18, 0, 26);
    g.quadraticCurveTo(30, 18, 24, -20);
    g.lineTo(13, -6);
    g.lineTo(0, -32);
    g.lineTo(-13, -6);
    g.closePath();
    g.fill();
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(0, 24);
    g.quadraticCurveTo(3, 52, -1, 76);
    g.stroke();
    g.beginPath();
    g.moveTo(0, 70);
    g.quadraticCurveTo(-30, 52, -30, 30);
    g.quadraticCurveTo(-10, 44, 0, 62);
    g.fill();
    g.restore();
  }

  function ring(cx, cy, r, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.01;
      const k = r + (Math.random() - 0.5) * 4;
      out.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]);
    }
    return out;
  }

  function globeTarget(w, h) {
    const svg = document.querySelector("#cover header figure > svg");
    if (!svg) return [w / 2, h / 2, Math.min(w, h) * 0.25];
    const box = svg.getBoundingClientRect();
    if (box.bottom < 0 || box.top > h || !box.width) return [w / 2, h / 2, Math.min(w, h) * 0.25];
    const k = box.width / 500;
    return [box.left + 250 * k, box.top + 205 * k, 183 * k];
  }

  function intro() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!location.hash) scrollTo(0, 0);
    const veil = document.createElement("div");
    veil.className = "veil";
    veil.setAttribute("aria-hidden", "true");
    veil.innerHTML =
      '<canvas></canvas><p class="veil-file">Case file INB30025 <span>· opening</span></p>' +
      '<p class="veil-step"><b>01</b><span>Tokyo, Japan</span></p><p class="veil-skip">Click to skip</p>';
    document.body.append(veil);

    const canvas = veil.querySelector("canvas");
    const g = canvas.getContext("2d");
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = innerWidth, h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);

    const count = Math.round(Math.min(900, Math.max(380, (w * h) / 1500)));
    const stages = [
      { at: 350, label: "Tokyo, Japan", shape: sample(sun, w, h, count) },
      { at: 1650, label: "9,300 km west", shape: sample(route, w, h, count) },
      { at: 2900, label: "Almere, the Netherlands", shape: sample(tulip, w, h, count) },
    ];
    const finale = { at: 4150, label: "Reina Mori", shape: null };
    stages.push(finale);
    const end = 5000;

    const dots = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: 0,
      vy: 0,
      r: 0.9 + Math.random() * 1.6,
      c: INK[i % 7 === 0 ? 3 : i % 11 === 0 ? 4 : i % 3],
      lag: Math.random() * 260,
      tx: Math.random() * w,
      ty: Math.random() * h,
    }));

    const step = veil.querySelector(".veil-step");
    let current = -1;
    let mouse = [-999, -999];
    let start = performance.now();
    let frame;

    function show(i) {
      current = i;
      if (!stages[i].shape) stages[i].shape = ring(...globeTarget(w, h), count);
      for (const [n, d] of dots.entries()) [d.tx, d.ty] = stages[i].shape[n];
      step.querySelector("b").textContent = String(i + 1).padStart(2, "0");
      step.querySelector("span").textContent = stages[i].label;
      step.classList.remove("swap");
      void step.offsetWidth;
      step.classList.add("swap");
    }

    function tick(now) {
      const t = now - start;
      while (current < stages.length - 1 && t >= stages[current + 1].at) show(current + 1);
      g.clearRect(0, 0, w, h);
      for (const d of dots) {
        const live = t > d.lag;
        const dx = d.x - mouse[0], dy = d.y - mouse[1];
        const near = dx * dx + dy * dy;
        if (near < 9000 && current < stages.length - 1) {
          const push = (1 - near / 9000) * 2.4;
          const len = Math.sqrt(near) || 1;
          d.vx += (dx / len) * push;
          d.vy += (dy / len) * push;
        }
        if (live) {
          d.vx += (d.tx - d.x) * 0.045;
          d.vy += (d.ty - d.y) * 0.045;
        }
        d.vx *= 0.8;
        d.vy *= 0.8;
        d.x += d.vx;
        d.y += d.vy;
        g.fillStyle = d.c;
        g.beginPath();
        g.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        g.fill();
      }
      if (t >= end) return finish();
      frame = requestAnimationFrame(tick);
    }

    function finish() {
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
      if (current < stages.length - 1) {
        show(stages.length - 1);
        start = performance.now() - finale.at;
      }
    }

    veil.addEventListener("pointermove", (e) => (mouse = [e.clientX, e.clientY]));
    veil.addEventListener("pointerleave", () => (mouse = [-999, -999]));
    veil.addEventListener("click", skip);
    addEventListener("keydown", skip);
    addEventListener("resize", () => current < stages.length - 1 && finish(), { once: true });
    frame = requestAnimationFrame(tick);
  }

  function countUp() {
    const figures = [...document.querySelectorAll(".stats strong")];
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
    for (const el of figures) {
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
  if (root.classList.contains("intro")) {
    intro();
  }
})();
