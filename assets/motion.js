(() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVG = "http://www.w3.org/2000/svg";

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = (t) => 1 - Math.pow(1 - t, 3);
  const span = (t, a, b) => clamp((t - a) / (b - a));

  const FLIGHT =
    "M400 196C330 120 170 118 132 226C100 318 192 398 284 360C362 328 336 246 282 262C228 278 246 378 356 402C512 436 662 344 618 210C596 104 430 64 336 138C296 170 326 238 400 240";
  const HUB = { x: 400, y: 240 };

  const SCENES = ["Tokyo, Japan", "9,300 km west", "Almere, the Netherlands"];

  const T = {
    fujiDraw: [0, 1500],
    fujiOut: [2100, 2700],
    flight: [1700, 4400],
    morph: [4400, 5700],
    tower: [5150, 6250],
    end: 6500,
  };

  async function loadArt() {
    const names = ["fuji", "plane", "windmill"];
    const texts = await Promise.all(names.map((n) => fetch(`assets/intro/${n}.svg`).then((r) => (r.ok ? r.text() : Promise.reject(n)))));
    const art = {};
    names.forEach((n, i) => {
      const doc = new DOMParser().parseFromString(texts[i], "image/svg+xml").documentElement;
      const g = document.createElementNS(SVG, "g");
      g.append(...[...doc.childNodes].map((c) => document.importNode(c, true)));
      art[n] = g;
    });
    return art;
  }

  function strokes(group) {
    const all = [...group.querySelectorAll(".ln")];
    const late = (el) => !!el.closest("#sails, #hub");
    const list = [...all.filter((el) => !late(el)), ...all.filter(late)];
    for (const el of list) {
      el.setAttribute("pathLength", "1");
      el.style.strokeDasharray = "1 1";
      el.style.strokeDashoffset = "1";
    }
    return list;
  }

  function drawIn(list, fills, t, [a, b]) {
    const each = (b - a) / Math.max(1, list.length * 0.6 + 0.4);
    list.forEach((el, i) => {
      const s = a + i * each * 0.6;
      const k = span(t, s, s + each);
      el.style.strokeDashoffset = String(1 - inOut(k));
      el.style.opacity = k > 0 ? "" : "0";
    });
    for (const f of fills) f.style.opacity = String((f.classList.contains("soft") ? 0.14 : 1) * out(span(t, a + (b - a) * 0.55, b)));
  }

  async function intro() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!location.hash) scrollTo(0, 0);

    const field = document.querySelector(".cover-field");
    const veil = document.createElement("div");
    veil.className = "veil";
    veil.setAttribute("aria-hidden", "true");
    const paper = getComputedStyle(field || document.body).backgroundColor;
    veil.style.background = paper;
    veil.style.setProperty("--paper", paper);
    veil.innerHTML =
      '<svg class="veil-stage"></svg>' +
      '<p class="veil-file">Case file INB30025 <span>Reina Mori</span></p>' +
      '<p class="veil-step"><b>01</b><span></span></p><p class="veil-skip">Click to skip</p>';
    document.body.append(veil);

    let leaving = false,
      frame;
    const finish = () => {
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
      }, 1100);
    };
    veil.addEventListener("click", finish);
    addEventListener("keydown", finish);

    const art = await loadArt();
    if (leaving) return;

    const stage = veil.querySelector(".veil-stage");
    stage.setAttribute("viewBox", innerWidth < innerHeight ? "110 -40 580 680" : "0 0 800 600");
    stage.setAttribute("preserveAspectRatio", "xMidYMid meet");

    const place = (g, cls) => {
      const wrap = document.createElementNS(SVG, "g");
      wrap.setAttribute("class", cls);
      wrap.setAttribute("transform", "translate(200 100)");
      wrap.append(g);
      stage.append(wrap);
      return wrap;
    };

    const fuji = place(art.fuji, "art-fuji");
    const mill = place(art.windmill, "art-mill");
    const fujiLines = strokes(fuji);
    const fujiFills = [...fuji.querySelectorAll(".fill,.shade,.soft")];
    for (const f of fujiFills) f.style.opacity = "0";

    const sails = mill.querySelector("#sails");
    const hub = mill.querySelector("#hub");
    for (const el of [sails, hub]) el.style.opacity = "0";
    const inTurn = (el) => !!el.closest("#sails, #hub");
    const towerLines = [...mill.querySelectorAll(".ln")]
      .filter((el) => !inTurn(el))
      .map((el) => [el, el.getBBox().y])
      .sort((a, b) => a[1] - b[1])
      .map(([el]) => el);
    for (const el of towerLines) {
      el.setAttribute("pathLength", "1");
      el.style.strokeDasharray = "1 1";
      el.style.strokeDashoffset = "1";
    }
    const towerFills = [...mill.querySelectorAll(".fill,.shade,.soft,.bg")].filter((el) => !inTurn(el));
    for (const f of towerFills) f.style.opacity = "0";

    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", FLIGHT);
    path.setAttribute("class", "trail");
    stage.append(path);
    const L = path.getTotalLength();

    const plane = document.createElementNS(SVG, "g");
    plane.setAttribute("class", "art-plane");
    plane.append(art.plane);
    plane.style.opacity = "0";
    stage.append(plane);

    const step = veil.querySelector(".veil-step");
    let shown = -1;
    const label = (i) => {
      if (i === shown) return;
      shown = i;
      step.querySelector("b").textContent = String(i + 1).padStart(2, "0");
      step.querySelector("span").textContent = SCENES[i];
      step.classList.remove("swap");
      void step.offsetWidth;
      step.classList.add("swap");
    };

    const backOut = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
    const bank = (h) => {
      const r = Math.tanh(Math.cos(h) * 3);
      return Math.sign(r || 1) * Math.max(0.45, Math.abs(r));
    };
    const turn = (t) => {
      const m = span(t, ...T.morph);
      return 330 * (1 - (1 - m) * (1 - m)) + (150 * Math.max(0, t - T.morph[1])) / 1000;
    };
    let heading = null;
    const start = performance.now();

    function draw(now) {
      const t = now - start;
      label(t < T.flight[0] ? 0 : t < T.morph[0] ? 1 : 2);

      drawIn(fujiLines, fujiFills, t, T.fujiDraw);
      const gone = inOut(span(t, ...T.fujiOut));
      fuji.style.opacity = String(1 - gone);
      fuji.setAttribute("transform", `translate(200 ${100 + gone * 18})`);

      const f = span(t, ...T.flight);
      const m = span(t, ...T.morph);
      const deg = (r) => (r * 180) / Math.PI;

      if (f > 0 && f < 1) {
        const s = ((1 - Math.cos(Math.PI * f)) / 2) * L;
        const p = path.getPointAtLength(s);
        const q = path.getPointAtLength(Math.min(L, s + 2));
        if (s < L - 2) {
          const target = Math.atan2(q.y - p.y, q.x - p.x);
          if (heading === null) heading = target;
          heading += Math.atan2(Math.sin(target - heading), Math.cos(target - heading)) * 0.35;
        }
        const roll = bank(heading);
        const size = 0.2 + 0.05 * Math.sin(f * Math.PI);
        plane.setAttribute(
          "transform",
          `translate(${p.x} ${p.y}) rotate(${deg(heading)}) scale(${size} ${size * roll}) translate(-200 -200)`,
        );
        plane.style.opacity = String(Math.min(1, f * 12));
        const tail = Math.max(0, s - L * 0.32);
        path.style.strokeDasharray = `0 ${tail} ${s - tail} ${L}`;
        path.style.opacity = String(Math.min(0.5, (1 - f) * 2.5));
      } else if (f >= 1 && m < 1) {
        // landed on the hub: the plane spins flat and folds away into the sails
        const flat = bank(heading) + (1 - bank(heading)) * out(span(m, 0, 0.4));
        const size = 0.2 * (1 - inOut(span(m, 0.1, 0.6)));
        plane.setAttribute(
          "transform",
          `translate(${HUB.x} ${HUB.y}) rotate(${deg(heading) + turn(t)}) scale(${size} ${size * flat}) translate(-200 -200)`,
        );
        plane.style.opacity = String(1 - span(m, 0.35, 0.6));
        path.style.opacity = "0";
      } else {
        plane.style.opacity = "0";
        path.style.opacity = "0";
      }

      if (m > 0) {
        const g = span(m, 0.05, 0.85);
        const grow = Math.max(0.02, g * g * (3 - 2 * g) + 0.06 * Math.sin(Math.PI * g));
        for (const el of [sails, hub]) el.style.opacity = String(out(span(m, 0.08, 0.35)));
        sails.setAttribute("transform", `rotate(${deg(heading) + turn(t)} 200 140) translate(200 140) scale(${grow}) translate(-200 -140)`);
      }

      drawIn(towerLines, towerFills, t, T.tower);

      if (t >= T.end) finish();
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  function popUp() {
    const blocks = [
      ".chapter > .folder-tab",
      ".chapter > *:not(.folder-tab):not(.reading):not(.exhibit):not(.back)",
      ".chapter .exhibit > svg",
      ".chapter .chart > *",
      ".chapter .reading > aside",
      ".chapter .manuscript > *:not(.tablewrap):not(.back)",
      ".chapter .tablewrap tr",
      ".chapter .back",
    ].join(",");
    const items = [...document.querySelectorAll(blocks)];
    for (const el of items) el.classList.add("pop");
    const watch = new IntersectionObserver(
      (entries) => {
        const fresh = entries
          .filter((e) => e.isIntersecting)
          .map((e) => ({ el: e.target, r: e.boundingClientRect }))
          .sort((a, b) => (Math.abs(a.r.top - b.r.top) > 12 ? a.r.top - b.r.top : a.r.left - b.r.left));
        fresh.forEach(({ el }, i) => {
          el.style.setProperty("--pop-delay", `${Math.min(i, 7) * 120}ms`);
          el.classList.add("shown");
          watch.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    for (const el of items) watch.observe(el);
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

  function open() {
    root.classList.remove("intro");
    root.classList.add("opened");
    document.querySelector(".veil")?.remove();
  }

  progress();
  if (still) return;
  countUp();
  popUp();
  if (root.classList.contains("intro")) intro().catch(open);
})();
