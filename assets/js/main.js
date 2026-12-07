(() => {
  const root = document.documentElement;
  // The site's motion is gentle (fades, a soft glow, no big movement), so it plays for everyone
  const reduceMotion = false;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------------------------------------------------------------------
     Loader — shown once per session, waits for the page (max ~2.2s)
     --------------------------------------------------------------------- */
  const loader = $("#loader");
  const startHero = () => {
    document.body.classList.add("ready");
    countUp();
  };

  if (!loader || root.classList.contains("no-loader") || reduceMotion) {
    if (loader) loader.remove();
    startHero();
  } else {
    const bar = $("#loaderBar");
    const count = $("#loaderCount");
    const minTime = 1100;
    const maxTime = 2200;
    const t0 = performance.now();
    let progress = 0;
    let loaded = document.readyState === "complete";
    let finished = false;

    window.addEventListener("load", () => (loaded = true), { once: true });

    const finish = () => {
      if (finished) return;
      finished = true;
      bar.style.width = "100%";
      count.textContent = "100";
      try { sessionStorage.setItem("seenLoader", "1"); } catch (e) {}
      setTimeout(() => {
        loader.classList.add("done");
        startHero();
        setTimeout(() => loader.remove(), 900);
      }, 180);
    };

    const tick = () => {
      const elapsed = performance.now() - t0;
      // Ease towards 90% while loading, then complete once loaded and the minimum time has passed
      const target = loaded ? 100 : 90;
      progress += (target - progress) * 0.08;
      const shown = Math.min(99, Math.round(progress));
      bar.style.width = shown + "%";
      count.textContent = shown;
      if ((loaded && elapsed >= minTime) || elapsed >= maxTime) return finish();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------------
     Nav — scrolled state, hide on scroll down, progress bar
     --------------------------------------------------------------------- */
  const nav = $("#nav");
  const bar = $("#progress");
  const links = $$("[data-link]");
  let lastY = scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle("scrolled", y > 12);
    const menuOpen = document.body.classList.contains("menu-open");
    nav.classList.toggle("hidden", !menuOpen && y > 420 && y > lastY + 4);
    if (y < lastY - 4 || y < 420) nav.classList.remove("hidden");
    if (y < innerHeight * 0.5) links.forEach((a) => a.classList.remove("active"));
    lastY = y;
    ticking = false;
  };
  addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  // Active section in nav
  const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => spy.observe(s));

  /* ---------------------------------------------------------------------
     Mobile menu with focus handling
     --------------------------------------------------------------------- */
  const menuBtn = $("#menuToggle");
  const menu = $("#mobileMenu");
  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
    nav.classList.remove("hidden");
    if (open) $("a", menu).focus();
  };
  menuBtn.addEventListener("click", () => setMenu(menu.hidden));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); }
  });
  matchMedia("(min-width: 861px)").addEventListener("change", (e) => e.matches && setMenu(false));

  /* ---------------------------------------------------------------------
     Hero word rotator (typewriter)
     --------------------------------------------------------------------- */
  const rotator = $("#rotator");
  const words = ["React", "Next.js", "JavaScript", "care."];
  if (rotator && !reduceMotion) {
    let wi = 0, ci = words[0].length, deleting = false;
    const step = () => {
      const word = words[wi];
      if (!deleting && ci === word.length) { deleting = true; return setTimeout(step, 1900); }
      if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; return setTimeout(step, 260); }
      ci += deleting ? -1 : 1;
      rotator.textContent = words[wi].slice(0, ci);
      setTimeout(step, deleting ? 45 : 85);
    };
    setTimeout(step, 2600);
  }

  /* ---------------------------------------------------------------------
     Count-up stats
     --------------------------------------------------------------------- */
  function countUp() {
    if (reduceMotion) return;
    $$("[data-count]").forEach((el, i) => {
      const end = +el.dataset.count;
      const dur = 1200;
      const t0 = performance.now() + 500 + i * 120;
      el.textContent = "0";
      const frame = (now) => {
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  /* ---------------------------------------------------------------------
     Reveal on scroll, staggered within each group
     --------------------------------------------------------------------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
        entry.target.style.setProperty("--rd", i * 90 + "ms");
        entry.target.classList.add("visible");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  /* ---------------------------------------------------------------------
     Images fade in once decoded
     --------------------------------------------------------------------- */
  $$(".shot img").forEach((img) => {
    const done = () => img.classList.add("loaded");
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener("load", done, { once: true }); img.addEventListener("error", done, { once: true }); }
  });

  /* ---------------------------------------------------------------------
     Cursor spotlight on cards (pointer devices only)
     --------------------------------------------------------------------- */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$(".project, .product, .skill-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", e.clientX - r.left + "px");
        card.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
  }

  /* ---------------------------------------------------------------------
     Copy email + toast
     --------------------------------------------------------------------- */
  const toast = $("#toast");
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  };
  const copyBtn = $("#copyEmail");
  copyBtn.addEventListener("click", async () => {
    const email = copyBtn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast("Email copied to clipboard");
    } catch (e) {
      location.href = "mailto:" + email;
    }
  });

  /* ---------------------------------------------------------------------
     Footer: year + Mumbai clock
     --------------------------------------------------------------------- */
  $("#year").textContent = new Date().getFullYear();
  const clock = $("#clock");
  const fmt = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
  const tickClock = () => (clock.textContent = fmt.format(new Date()));
  tickClock();
  setInterval(tickClock, 30000);
  /* ---------------------------------------------------------------------
     Silk effects
     --------------------------------------------------------------------- */
  // Soft glow that trails the cursor
  const glow = $(".cursor-glow");
  if (glow && finePointer) {
    let tx = innerWidth / 2, ty = innerHeight * 0.3, gx = tx, gy = ty;
    addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() {
      gx += (tx - gx) * 0.08; gy += (ty - gy) * 0.08;
      glow.style.setProperty("--gx", gx + "px");
      glow.style.setProperty("--gy", gy + "px");
      requestAnimationFrame(loop);
    })();
  }

  // Custom cursor: a ring that eases after the pointer and grows over links
  if (finePointer) {
    const ring = document.createElement("div"); ring.className = "cursor-ring";
    const dot = document.createElement("div"); dot.className = "cursor-dot";
    document.body.append(ring, dot);
    let tx = -100, ty = -100, rx = tx, ry = ty;
    addEventListener("pointermove", (e) => {
      tx = e.clientX; ty = e.clientY;
      dot.style.translate = `${tx}px ${ty}px`;
      root.classList.add("cursor-on");
    }, { passive: true });
    document.addEventListener("pointerleave", () => root.classList.remove("cursor-on"));
    document.addEventListener("pointerover", (e) => ring.classList.toggle("big", !!e.target.closest("a, button")));
    (function loop() {
      rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
      ring.style.translate = `${rx}px ${ry}px`;
      requestAnimationFrame(loop);
    })();
  }

  // Magnetic buttons
  if (finePointer) {
    $$(".btn, .icon-btn").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        b.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }

  // Work list: a screenshot preview follows the cursor
  const preview = $(".work-preview");
  if (preview && finePointer) {
    const pImg = $("img", preview), pHost = $(".chrome em", preview);
    let px = 0, py = 0, cx = 0, cy = 0, running = false;
    const follow = () => {
      cx += (px - cx) * 0.14; cy += (py - cy) * 0.14;
      preview.style.translate = `${cx + 24}px ${cy - preview.offsetHeight / 2}px`;
      if (running) requestAnimationFrame(follow);
    };
    $$(".work-row a").forEach((a) => {
      a.addEventListener("pointerenter", (e) => {
        pImg.src = a.dataset.preview; pHost.textContent = a.dataset.host;
        if (!running) { cx = px = e.clientX; cy = py = e.clientY; running = true; requestAnimationFrame(follow); }
        preview.classList.add("on");
      });
      a.addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; });
      a.addEventListener("pointerleave", () => preview.classList.remove("on"));
    });
    $(".work-list").addEventListener("pointerleave", () => { running = false; });
  }

  // Section headings fade in word by word
  const heads = $$(".section-head h2, .big");
  heads.forEach((h) => {
    let i = 0;
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.append(part);
          const w = document.createElement("span");
          w.className = "w"; w.style.setProperty("--wi", i++); w.textContent = part;
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(h);
    h.classList.add("split");
  });
  const headIo = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); headIo.unobserve(e.target); }
  }), { threshold: 0.4 });
  heads.forEach((h) => headIo.observe(h));
})();

