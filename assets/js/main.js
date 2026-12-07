(() => {
  const root = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
     Theme — saved choice wins, otherwise follow the system
     --------------------------------------------------------------------- */
  const toggle = $("#themeToggle");
  const themeMeta = $('meta[name="theme-color"]');
  const syncThemeUi = () => {
    const isDark = root.dataset.theme === "dark";
    toggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    themeMeta.setAttribute("content", isDark ? "#0b0d12" : "#f5f4ef");
  };
  const setTheme = (theme, save) => {
    root.dataset.theme = theme;
    if (save) try { localStorage.setItem("theme", theme); } catch (e) {}
    syncThemeUi();
  };
  syncThemeUi();

  toggle.addEventListener("click", (e) => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    if (!document.startViewTransition || reduceMotion) return setTheme(next, true);

    // Circular reveal from the toggle button
    const r = toggle.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => setTheme(next, true));
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
  });

  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch (err) {}
    if (!saved) setTheme(e.matches ? "light" : "dark", false);
  });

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
})();
