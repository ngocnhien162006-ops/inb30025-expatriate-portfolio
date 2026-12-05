(() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVG = "http://www.w3.org/2000/svg";

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = (t) => 1 - Math.pow(1 - t, 3);
  const span = (t, a, b) => clamp((t - a) / (b - a));

  const FLIGHT =
    "M400 196C330 120 170 118 132 226C100 318 192 398 284 360C362 328 336 246 282 262C228 278 246 378 356 402C512 436 662 344 618 210C586 112 466 86 432 156C404 214 528 168 640 96C700 58 760 20 860 -60";

  const SCENES = ["Tokyo, Japan", "9,300 km west", "Almere, the Netherlands"];

  const T = {
    fujiDraw: [0, 1500],
    fujiOut: [2400, 3000],
    flight: [2000, 5100],
    millDraw: [2800, 4300],
    sails: 4100,
    end: 6100,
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
      el.style.strokeDashoffset = String(1 - inOut(span(t, s, s + each)));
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
      }, 900);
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
    const fujiLines = strokes(fuji),
      millLines = strokes(mill);
    const fujiFills = [...fuji.querySelectorAll(".fill,.shade,.soft")];
    const millFills = [...mill.querySelectorAll(".fill,.shade,.soft")];
    for (const f of [...fujiFills, ...millFills]) f.style.opacity = "0";
    const sails = mill.querySelector("#sails");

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

    let heading = null;
    const start = performance.now();

    function draw(now) {
      const t = now - start;
      label(t < T.flight[0] ? 0 : t < T.millDraw[0] + 400 ? 1 : 2);

      drawIn(fujiLines, fujiFills, t, T.fujiDraw);
      const gone = inOut(span(t, ...T.fujiOut));
      fuji.style.opacity = String(1 - gone);
      fuji.setAttribute("transform", `translate(200 ${100 + gone * 18})`);

      drawIn(millLines, millFills, t, T.millDraw);
      if (sails) {
        const spin = Math.max(0, t - T.sails) / 1000;
        const angle = spin < 1.5 ? 60 * spin * spin : 135 + (spin - 1.5) * 180;
        sails.setAttribute("transform", `rotate(${angle} 200 140)`);
      }

      const f = span(t, ...T.flight);
      if (f > 0 && f < 1) {
        const s = inOut(f) * L;
        const p = path.getPointAtLength(s);
        const q = path.getPointAtLength(Math.min(L, s + 2));
        const target = Math.atan2(q.y - p.y, q.x - p.x);
        if (heading === null) heading = target;
        const delta = Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
        heading += delta * 0.35;
        const roll = Math.tanh(Math.cos(heading) * 3);
        const size = 0.2 + 0.06 * Math.sin(f * Math.PI);
        plane.setAttribute(
          "transform",
          `translate(${p.x} ${p.y}) rotate(${(heading * 180) / Math.PI}) scale(${size} ${size * roll}) translate(-200 -200)`,
        );
        plane.style.opacity = String(Math.min(1, f * 12, (1 - f) * 12));
        const tail = Math.max(0, s - L * 0.32);
        path.style.strokeDasharray = `0 ${tail} ${s - tail} ${L}`;
        path.style.opacity = String(Math.min(0.5, (1 - f) * 3));
      } else {
        plane.style.opacity = "0";
        path.style.opacity = "0";
      }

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
        const fresh = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        fresh.forEach((e, i) => {
          e.target.style.setProperty("--pop-delay", `${Math.min(i, 6) * 90}ms`);
          e.target.classList.add("shown");
          watch.unobserve(e.target);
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
