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

  const SHAPES = {
    spark: '<path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill="currentColor"/>',
    twin: '<path d="M9 0C9.8 6 12 8.2 18 9C12 9.8 9.8 12 9 18C8.2 12 6 9.8 0 9C6 8.2 8.2 6 9 0Z" fill="currentColor"/><path d="M20 13C20.4 16 21 16.6 24 17C21 17.4 20.4 18 20 21C19.6 18 19 17.4 16 17C19 16.6 19.6 16 20 13Z" fill="currentColor"/>',
    ring: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>',
    target:
      '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    plus: '<path d="M12 4V20M4 12H20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    flower:
      '<circle cx="12" cy="5" r="3.4" fill="currentColor"/><circle cx="19" cy="12" r="3.4" fill="currentColor"/><circle cx="12" cy="19" r="3.4" fill="currentColor"/><circle cx="5" cy="12" r="3.4" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="var(--bling-mid, #fff)"/>',
    dots: '<circle cx="5" cy="15" r="2.2" fill="currentColor"/><circle cx="12" cy="8" r="2.2" fill="currentColor"/><circle cx="19" cy="15" r="2.2" fill="currentColor"/>',
    wave: '<path d="M1 13C4 7 7 7 9 12S14 17 17 12S21 8 23 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const KINDS = ["spark", "spark", "spark", "twin", "twin", "ring", "target", "plus", "flower", "dots"];
  const PALETTE = {
    light: ["#812b36", "#2f4a68", "#c08a2e", "#812b36", "#5d8a95"],
    dark: ["#f4e4c9", "#e0b35a", "#a4c9d0", "#f4e4c9"],
  };
  const FRAMED =
    "section.stats, section.details, header figure, figure.chart, figure.forest, figure.meeting, figure.plate, aside.index, .manuscript, .tablewrap";

  function seeded(n) {
    let x = (n * 2654435761) >>> 0 || 1;
    return () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return ((x >>> 0) % 100000) / 100000;
    };
  }

  function obstacles(section) {
    const base = section.getBoundingClientRect();
    const out = [];
    for (const el of section.querySelectorAll("*")) {
      if (el.closest(".bling-layer")) continue;
      if (el.ownerSVGElement) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none") continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const graphic = /^(img|svg|image|canvas|video|table|figure|button|input)$/i.test(el.tagName);
      const boxed =
        (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== getComputedStyle(section).backgroundColor) ||
        cs.backgroundImage !== "none" ||
        cs.boxShadow !== "none" ||
        parseFloat(cs.borderTopWidth) > 0;
      const grow = cs.boxShadow !== "none" ? 10 : 0;
      const rise = el.closest(".cover-gallery") ? 16 : 0;
      if (text || graphic || boxed)
        out.push({ x: r.left - base.left, y: r.top - base.top - rise, w: r.width + grow, h: r.height + grow + rise });
    }
    return out;
  }

  function bling() {
    const sections = [...document.querySelectorAll(".cover-field, .chapter")];
    const shown = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("on");
          shown.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    const lay = (section, index) => {
      section.querySelector(":scope > .bling-layer")?.remove();
      const W = section.clientWidth,
        H = section.clientHeight;
      const small = W < 700;
      const pad = small ? 10 : section.classList.contains("cover-field") ? 14 : 26;
      const blocked = obstacles(section);
      const rand = seeded(index + 7);
      const dark = /^rgb\((\d+), (\d+), (\d+)/.exec(getComputedStyle(section).backgroundColor);
      const lum = dark ? (+dark[1] * 0.3 + +dark[2] * 0.59 + +dark[3] * 0.11) / 255 : 1;
      const colors = lum < 0.45 ? PALETTE.dark : PALETTE.light;
      const placed = [];
      const clear = (x, y, size) =>
        x - size / 2 > (small ? 6 : 24) &&
        y - size / 2 > 20 &&
        x + size / 2 < W - (small ? 6 : 24) &&
        y + size / 2 < H - 6 &&
        blocked.every(
          (b) => x + size / 2 + pad < b.x || x - size / 2 - pad > b.x + b.w || y + size / 2 + pad < b.y || y - size / 2 - pad > b.y + b.h,
        );
      const free = (x, y, size) =>
        x - size / 2 > (small ? 6 : 24) &&
        y - size / 2 > 20 &&
        x + size / 2 < W - (small ? 6 : 24) &&
        y + size / 2 < H - 6 &&
        blocked.every(
          (b) => x + size / 2 + pad < b.x || x - size / 2 - pad > b.x + b.w || y + size / 2 + pad < b.y || y - size / 2 - pad > b.y + b.h,
        ) &&
        placed.every((p) => Math.hypot(p.x - x, p.y - y) > (small ? 80 : 120));

      const tries = [];
      const base = section.getBoundingClientRect();
      for (const box of section.querySelectorAll(FRAMED)) {
        const r = box.getBoundingClientRect();
        const x0 = r.left - base.left,
          y0 = r.top - base.top;
        for (const [cx, cy] of [
          [x0 - 40, y0 + 18],
          [x0 + r.width + 48, y0 + 14],
          [x0 - 40, y0 + r.height - 10],
          [x0 + r.width + 48, y0 + r.height - 24],
        ])
          tries.push([cx, cy, true]);
      }
      const step = small ? 70 : 96;
      for (let y = 40; y < H; y += step)
        for (let x = 20; x < W; x += step) tries.push([x + (rand() - 0.5) * step * 0.8, y + (rand() - 0.5) * step * 0.8, false]);
      for (let i = tries.length - 1; i > 0; i--) {
        if (tries[i][2]) continue;
        const j = Math.floor(rand() * (i + 1));
        if (!tries[j][2]) [tries[i], tries[j]] = [tries[j], tries[i]];
      }
      const cap = Math.min(small ? 8 : 22, Math.round((W * H) / (small ? 70000 : 80000)));

      const layer = document.createElement("div");
      layer.className = "bling-layer";
      layer.setAttribute("aria-hidden", "true");
      const mark = (kind, x, y, size, color) => {
        placed.push({ x, y });
        const span = document.createElement("span");
        span.className = `bling bling-${kind}`;
        const spin = kind === "plus" ? rand() * 20 - 10 : rand() * 90 - 45;
        span.style.cssText = `left:${(x - size / 2).toFixed(1)}px;top:${(y - size / 2).toFixed(1)}px;width:${size}px;height:${size}px;color:${color};--bling-mid:${getComputedStyle(section).backgroundColor};--spin:${Math.round(spin)}deg;--beat:${(2.4 + rand() * 2.2).toFixed(2)}s;--wait:${(rand() * -4).toFixed(2)}s;--pop:${placed.length * 60}ms`;
        span.innerHTML = `<svg viewBox="0 0 24 24">${SHAPES[kind]}</svg>`;
        layer.append(span);
      };
      if (!small) {
        let clusters = 0;
        for (const [x, y, near] of tries) {
          if (near || clusters >= 2) continue;
          if (!clear(x, y, 200) || !placed.every((p) => Math.hypot(p.x - x, p.y - y) > 420)) continue;
          const c = colors[Math.floor(rand() * colors.length)];
          mark("spark", x, y, Math.round(40 + rand() * 12), c);
          mark("twin", x + 38, y - 30, 18, colors[Math.floor(rand() * colors.length)]);
          mark("ring", x - 40, y + 34, 22, colors[Math.floor(rand() * colors.length)]);
          clusters++;
        }
      }
      for (const [x, y, near] of tries) {
        if (placed.length >= cap) break;
        const kind = near ? (rand() < 0.6 ? "spark" : "twin") : KINDS[Math.floor(rand() * KINDS.length)];
        const starry = kind === "spark" || kind === "twin";
        const size = Math.round(small ? (starry ? 16 : 18) + rand() * (starry ? 12 : 8) : (starry ? 20 : 22) + rand() * (starry ? 20 : 12));
        if (!free(x, y, size)) continue;
        mark(kind, x, y, size, colors[Math.floor(rand() * colors.length)]);
      }
      section.append(layer);
      for (const b of layer.children) shown.observe(b);
    };

    let wait;
    const all = () => sections.forEach(lay);
    const later = () => {
      clearTimeout(wait);
      wait = setTimeout(all, 200);
    };
    all();
    addEventListener("load", later);
    document.fonts?.ready.then(later);
    let lastW = innerWidth;
    addEventListener("resize", () => {
      if (innerWidth !== lastW) {
        lastW = innerWidth;
        later();
      }
    });
  }

  function popUp() {
    const blocks = [
      ".chapter > .folder-tab",
      ".chapter > *:not(.folder-tab):not(.reading):not(.exhibit):not(.back):not(.bling-layer)",
      ".chapter .exhibit > svg",
      ".chapter .chart > *",
      ".chapter .reading > aside",
      ".chapter .manuscript > *:not(.tablewrap):not(.back)",
      ".chapter .tablewrap tr",
      ".chapter .back",
      ".cover-gallery > button",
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

  function chart() {
    const figure = document.querySelector(".chapter figure.chart");
    if (!figure) return;
    const intro = figure.querySelector(":scope > p");
    const legend = document.createElement("div");
    legend.className = "chart-key";
    legend.setAttribute("aria-hidden", "true");
    legend.innerHTML = '<span class="key-jp">Japan</span><span class="key-nl">Netherlands</span><span class="key-sg">SG · Singapore</span>';
    intro?.after(legend);
    const rows = [...figure.querySelectorAll(".row")];
    for (const row of rows) {
      const singapore = Number(row.querySelector("small")?.textContent.match(/Singapore score\D*(\d+)/)?.[1]);
      row.querySelectorAll(".bar").forEach((bar, i) => {
        const last = [...bar.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
        if (last) {
          const num = document.createElement("span");
          num.className = "num";
          num.dataset.goal = last.textContent.trim();
          num.textContent = num.dataset.goal;
          last.replaceWith(num);
        }
        if (Number.isFinite(singapore)) {
          const mark = document.createElement("span");
          mark.className = i === 0 ? "sg sg-top" : "sg";
          mark.setAttribute("aria-hidden", "true");
          mark.style.setProperty("--sg", singapore / 100);
          if (i === 0) mark.dataset.score = singapore;
          bar.querySelector("i")?.after(mark);
        }
      });
    }
    if (still) return;
    const ease = (p) => 1 - Math.pow(1 - p, 4);
    const count = (row) => {
      const wait = parseFloat(row.style.getPropertyValue("--pop-delay")) || 0;
      row.querySelectorAll(".num").forEach((num, i) => {
        const goal = Number(num.dataset.goal);
        num.textContent = "0";
        setTimeout(() => {
          const began = performance.now();
          const run = (now) => {
            const p = Math.min(1, (now - began) / 1000);
            num.textContent = Math.round(goal * ease(p));
            if (p < 1) requestAnimationFrame(run);
          };
          requestAnimationFrame(run);
        }, wait + 220 + i * 140);
      });
    };
    const seen = new MutationObserver((changes) => {
      for (const { target } of changes) {
        if (!target.classList.contains("shown") || target.dataset.counted) continue;
        target.dataset.counted = "1";
        count(target);
      }
    });
    for (const row of rows) {
      row.querySelectorAll(".num").forEach((num) => (num.textContent = "0"));
      seen.observe(row, { attributes: true, attributeFilter: ["class"] });
    }
  }

  function letGo() {
    const gallery = document.querySelector(".cover-gallery");
    if (gallery) {
      const cards = [...gallery.querySelectorAll("button")];
      let open = null;
      const close = () => {
        for (const card of cards) {
          card.setAttribute("aria-pressed", "false");
          delete card.dataset.pinned;
        }
        if (gallery.contains(document.activeElement)) document.activeElement.blur();
      };
      gallery.addEventListener("pointerdown", (e) => {
        open = e.target.closest('button[aria-pressed="true"]');
      }, true);
      gallery.addEventListener("click", (e) => {
        const card = e.target.closest("button");
        if (card && e.detail > 0) {
          if (card === open && card.dataset.pinned) close();
          else {
            for (const c of cards) delete c.dataset.pinned;
            card.dataset.pinned = "1";
          }
        }
        open = null;
      });
      gallery.addEventListener("pointerenter", (e) => {
        const pinned = gallery.querySelector("[data-pinned]");
        if (pinned && e.target !== gallery && e.target !== pinned) e.stopPropagation();
      }, true);
      gallery.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "mouse" && !gallery.querySelector("[data-pinned]")) close();
      });
      document.addEventListener("pointerdown", (e) => {
        if (!gallery.contains(e.target)) close();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") close();
      });
    }
    const globe = document.querySelector(".cover-field header figure");
    if (globe) {
      document.addEventListener("pointerdown", (e) => {
        if (!globe.contains(e.target)) globe.classList.remove("engaged");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") globe.classList.remove("engaged");
      });
    }
    const map = document.querySelector(".model-map");
    if (!map) return;
    let was = null;
    const clear = () => {
      const chosen = map.querySelector(".model-node.chosen");
      if (!chosen) return;
      chosen.classList.remove("chosen");
      if (document.activeElement === chosen) chosen.blur();
    };
    map.addEventListener("pointerdown", (e) => {
      was = e.target.closest(".model-node.chosen");
    }, true);
    map.addEventListener("click", (e) => {
      const node = e.target.closest(".model-node");
      if (node && node === was) clear();
      was = null;
    });
    document.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".model-node")) clear();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") clear();
    });
  }

  function drift() {
    const gallery = document.querySelector(".cover-gallery");
    if (!gallery) return;
    const SPEED = 32;
    gallery.scrollTo = () => {};
    gallery.classList.add("drifting");
    for (const card of gallery.querySelectorAll("button")) card.setAttribute("aria-pressed", "false");
    let seen = false;
    let inside = false;
    let heldUntil = 0;
    let pos = gallery.scrollLeft;
    let last = 0;
    const hold = (ms = 2500) => (heldUntil = Math.max(heldUntil, performance.now() + ms));
    const paused = (now) =>
      !seen ||
      inside ||
      document.hidden ||
      root.classList.contains("intro") ||
      now < heldUntil ||
      !!gallery.querySelector('button[aria-pressed="true"]') ||
      gallery.contains(document.activeElement);
    const recycle = () => {
      const first = gallery.firstElementChild;
      const gap = parseFloat(getComputedStyle(gallery).columnGap) || 0;
      const width = first.getBoundingClientRect().width + gap;
      if (pos < width) return;
      pos -= width;
      gallery.append(first);
      gallery.scrollLeft = pos;
    };
    const tick = (now) => {
      const dt = last ? Math.min(64, now - last) : 0;
      last = now;
      if (paused(now)) pos = gallery.scrollLeft;
      else {
        pos += (SPEED * dt) / 1000;
        recycle();
        gallery.scrollLeft = pos;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    new IntersectionObserver((entries) => {
      seen = entries.some((e) => e.isIntersecting);
    }).observe(gallery);
    gallery.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") inside = true;
    });
    gallery.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      inside = false;
      hold(600);
    });
    gallery.addEventListener("pointerdown", () => hold(3000), true);
    gallery.addEventListener("touchmove", () => hold(3000), { passive: true });
    gallery.addEventListener("wheel", () => hold(3000), { passive: true });
    gallery.addEventListener("keydown", () => hold(3000), true);
    gallery.addEventListener("focusin", (e) => {
      const card = e.target.closest("button");
      if (!card) return;
      setTimeout(() => {
        const box = gallery.getBoundingClientRect();
        const r = card.getBoundingClientRect();
        if (r.left < box.left) gallery.scrollLeft += r.left - box.left - 8;
        else if (r.right > box.right) gallery.scrollLeft += r.right - box.right + 8;
        pos = gallery.scrollLeft;
      }, 650);
    });
  }

  function newParts() {
    if (still) return;
    const once = (el, fn, margin = "0px 0px -15% 0px") => {
      const watch = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          watch.disconnect();
          fn();
        },
        { rootMargin: margin },
      );
      watch.observe(el);
    };
    const month = document.querySelector(".month-chart");
    if (month) {
      month.classList.add("drawn-pending");
      const dots = [...month.querySelectorAll("svg circle")];
      dots.forEach((dot, i) => dot.style.setProperty("--i", Math.floor(i / 2)));
      once(month, () => requestAnimationFrame(() => month.classList.remove("drawn-pending")));
    }
    const map = document.querySelector(".model-map");
    if (map) {
      map.classList.add("lit-pending");
      map.querySelectorAll(".model-node").forEach((node, i) => node.style.setProperty("--i", i));
      once(map, () => requestAnimationFrame(() => map.classList.remove("lit-pending")));
    }
  }

  function profile() {
    const card = document.querySelector("#dossier .passport");
    if (!card) return;
    const title = card.querySelector("h2");
    if (title) {
      title.innerHTML = 'Reina Mori<span class="who">Operational Excellence Director · Yokohama → Almere</span>';
    }
    const kicker = card.querySelector(":scope > small");
    if (kicker) kicker.textContent = "INB30025 · Fictional case · Expatriate profile";
    const photos = {
      "Age and origin": ["origin", "Yokohama · Minato Mirai", "Yokohama’s Minato Mirai waterfront"],
      Education: ["education", "TUMSAT · Shinagawa campus", "Tokyo University of Marine Science and Technology, Shinagawa campus"],
      Career: ["career", "Quality on the line", "A drinks bottling and packing line"],
      "Current assignment": ["assignment", "Almere · Weerwater", "Almere’s city centre across the Weerwater"],
      Family: ["family", "Kenji’s drawing desk", "An illustrator’s desk with pens, ruler and sketch pad"],
    };
    const list = card.querySelector("dl");
    if (!list) return;
    let i = 0;
    const plain = [];
    for (const row of list.querySelectorAll(":scope > div")) {
      const key = row.querySelector("dt")?.textContent.trim();
      const photo = photos[key];
      if (!photo) {
        plain.push(row);
        continue;
      }
      row.classList.add("with-photo", i % 2 ? "flip" : "keep");
      row.style.setProperty("--i", i++);
      const figure = document.createElement("figure");
      figure.className = "snap";
      figure.innerHTML = `<img src="assets/profile/${photo[0]}.webp" alt="${photo[2]}" loading="lazy" width="900" height="600"><figcaption>${photo[1]}</figcaption>`;
      const text = document.createElement("div");
      text.className = "said";
      text.append(...row.childNodes);
      row.append(figure, text);
    }
    if (plain.length) {
      const pair = document.createElement("div");
      pair.className = "plain-pair";
      plain.forEach((row) => pair.append(row));
      list.append(pair);
    }
    const credit = document.createElement("p");
    credit.className = "credits";
    credit.innerHTML =
      'Photos: <a href="https://commons.wikimedia.org/wiki/File:Yokohama_M4837.jpg">Fg2</a> (public domain) · ' +
      '<a href="https://commons.wikimedia.org/wiki/File:Administration_Building_-_Tokyo_University_of_Marine_Science_and_Technology_-_DSC00940.JPG">Daderot</a> (CC0) · ' +
      '<a href="https://commons.wikimedia.org/wiki/File:Francis_Ford_Coppola_Winery_bottling_plant,_near_Geyserville,_2011.jpg">DimiTalen</a> (CC0) · ' +
      '<a href="https://commons.wikimedia.org/wiki/File:Almere,_skyline_met_het_Weerwater_foto5_2014-03-09_16.08.jpg">Michielverbeek</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) · ' +
      '<a href="https://unsplash.com/photos/sketch-pad-and-coloring-pens-pvMVecxVoW0">KOBU Agency</a> (Unsplash)';
    card.append(credit);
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
  profile();
  chart();
  letGo();
  bling();
  if (still) return;
  countUp();
  drift();
  newParts();
  popUp();
  if (root.classList.contains("intro")) intro().catch(open);
})();
