(() => {
  const hover = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
  document.querySelectorAll(".site-navigation-works").forEach((menu) => {
    const trigger = menu.querySelector("summary");
    let pinned = false;

    function close() {
      pinned = false;
      menu.open = false;
    }

    menu.addEventListener("pointerenter", (event) => {
      if (hover.matches && event.pointerType === "mouse") menu.open = true;
    });
    menu.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && !pinned &&
          !menu.querySelector(".site-navigation-submenu").contains(document.activeElement)) close();
    });

    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      if (pinned) close();
      else {
        pinned = true;
        menu.open = true;
      }
    });

    // Touch browsers can blur the summary with no next focus target before
    // the submenu anchor receives its click. Close only on an actual move
    // to a control outside the menu; outside taps are handled below.
    document.addEventListener("focusin", (event) => {
      if (!menu.contains(event.target)) close();
    });
    menu.addEventListener("click", (event) => {
      if (event.target.closest(".site-navigation-submenu a")) {
        // Defer until the link's default navigation has been dispatched.
        window.setTimeout(() => {
          if (menu.contains(document.activeElement)) trigger.focus({preventScroll: true});
          close();
        }, 0);
      }
    });
    document.addEventListener("pointerdown", (event) => {
      if (!menu.contains(event.target)) close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.open) {
        if (menu.contains(document.activeElement)) {
          event.preventDefault();
          trigger.focus({preventScroll: true});
        }
        close();
      }
    });
  });
})();

/* One small gold burst on work cards and navigation controls. */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rays = [[-45,-22],[-24,-40],[10,-43],[34,-29],[46,5],[25,31],[-10,39],[-41,21]];
  let opening = false;

  function addBurst(surface, x, y, nav) {
    const burst = document.createElement("span");
    burst.className = nav ? "work-gold-burst nav-gold-burst" : "work-gold-burst";
    burst.setAttribute("aria-hidden", "true");
    burst.style.left = x + "px";
    burst.style.top = y + "px";
    const scale = nav ? .7 : 1;
    rays.forEach(([dx, dy], i) => {
      const spark = document.createElement("i");
      spark.style.setProperty("--spark-x", dx * scale + "px");
      spark.style.setProperty("--spark-y", dy * scale + "px");
      spark.style.setProperty("--spark-size", (i % 3 === 0 ? 13 : 7) * scale + "px");
      burst.append(spark);
    });
    surface.append(burst);
    return burst;
  }

  window.addEventListener("pageshow", () => { opening = false; });
  document.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey ||
        event.altKey || reduceMotion.matches) return;
    const navControl = event.target.closest(".site-navigation a[href], .site-navigation-works > summary");
    const disclosure = navControl?.matches("summary");
    if (event.defaultPrevented && !disclosure) return;
    const link = navControl || event.target.closest(".graphics .gallery a, a.work-rail-card");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const surface = navControl ? navControl.closest(".site-navigation") :
      link.matches(".work-rail-card") ? link.querySelector(".work-rail-image") :
      link.closest("figure")?.querySelector("a.artwork");
    if (!surface) return;
    const bounds = surface.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const controlBounds = navControl ? navControl.getBoundingClientRect() : bounds;
    const point = (value, size) => Math.min(size * .75, Math.max(size * .25, value));
    const keyboard = event.detail === 0;
    const x = keyboard ? controlBounds.left + controlBounds.width / 2 - bounds.left :
      navControl ? event.clientX - bounds.left : point(event.clientX - bounds.left, bounds.width);
    const y = keyboard ? controlBounds.top + controlBounds.height / 2 - bounds.top :
      navControl ? event.clientY - bounds.top : point(event.clientY - bounds.top, bounds.height);

    let navigate = !navControl;
    // Category links use native navigation, including from work pages.
    if (navControl && !disclosure && !link.closest(".site-navigation-submenu")) {
      const next = new URL(link.href, window.location.href);
      const current = new URL(window.location.href);
      navigate = next.origin !== current.origin || next.pathname !== current.pathname || next.search !== current.search;
    }
    if (navigate) {
      event.preventDefault();
      if (opening) return;
      opening = true;
    }
    const burst = addBurst(surface, x, y, Boolean(navControl));
    const href = link.href;
    window.setTimeout(() => {
      burst.remove();
      if (navigate) {
        opening = false;
        window.location.assign(href);
      }
    }, 260);
  });
})();


/* Native horizontal swipes with seamless repeats at both ends. */
(() => {
  const mobile = window.matchMedia("(max-width: 720px)");
  document.querySelectorAll(".work-rail-list").forEach((rail) => {
    const originals = Array.from(rail.children);
    if (originals.length < 2) return;
    const length = originals.length;
    let cards = originals;
    let selected = null, current = 0;
    let frame = 0, settled = 0, touching = false, lastWidth = 0;

    function stripOffset(card) {
      const rect = card.getBoundingClientRect();
      const track = rail.getBoundingClientRect();
      return rect.left - track.left + (rect.width - rail.clientWidth) / 2;
    }

    function nearest() {
      let distance = Infinity, at = length;
      cards.forEach((card, i) => {
        const next = Math.abs(stripOffset(card));
        if (next < distance) { distance = next; at = i; }
      });
      return at;
    }

    function paint() {
      if (!rail.classList.contains("is-looping")) return;
      const at = nearest();
      const card = cards[at];
      if (selected !== card) {
        selected?.classList.remove("is-rail-center");
        card.classList.add("is-rail-center");
        selected = card;
      }
      current = at % length;
    }

    function center(card) {
      rail.scrollTo({left: rail.scrollLeft + stripOffset(card), behavior: "instant"});
    }

    function wrap() {
      if (touching || !rail.classList.contains("is-looping")) return;
      const at = nearest();
      if (at < length || at >= length * 2) {
        const twin = originals[at % length];
        // Preserve the visible offset; the middle copy looks identical.
        const shift = stripOffset(twin) - stripOffset(cards[at]);
        rail.scrollTo({left: rail.scrollLeft + shift, behavior: "instant"});
      }
      paint();
    }

    function afterScroll() {
      if (!rail.classList.contains("is-looping")) return;
      if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; paint(); });
      window.clearTimeout(settled);
      settled = window.setTimeout(wrap, 140);
    }

    function duplicate(card) {
      const clone = card.cloneNode(true);
      clone.setAttribute("data-rail-copy", "");
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      clone.removeAttribute("id");
      clone.querySelectorAll("a").forEach((link) => { link.tabIndex = -1; });
      return clone;
    }

    function setup() {
      if (mobile.matches && !rail.classList.contains("is-looping")) {
        rail.prepend(...originals.map(duplicate));
        rail.append(...originals.map(duplicate));
        cards = Array.from(rail.children);
        rail.classList.add("is-looping");
        lastWidth = rail.clientWidth;
        center(originals[current]);
        paint();
      } else if (!mobile.matches && rail.classList.contains("is-looping")) {
        window.clearTimeout(settled);
        window.cancelAnimationFrame(frame);
        frame = 0;
        touching = false;
        selected?.classList.remove("is-rail-center");
        selected = null;
        cards.filter((card) => card.hasAttribute("data-rail-copy")).forEach((card) => card.remove());
        cards = originals;
        rail.classList.remove("is-looping");
        rail.scrollLeft = 0;
      }
    }

    rail.addEventListener("scroll", afterScroll, {passive: true});
    rail.addEventListener("touchstart", () => { touching = true; }, {passive: true});
    function endTouch(event) {
      touching = event.touches.length > 0;
      if (!touching) afterScroll();
    }
    rail.addEventListener("touchend", endTouch, {passive: true});
    rail.addEventListener("touchcancel", endTouch, {passive: true});
    mobile.addEventListener("change", setup);
    new ResizeObserver(() => {
      if (!rail.classList.contains("is-looping") || lastWidth === rail.clientWidth) return;
      lastWidth = rail.clientWidth;
      center(originals[current]);
      paint();
    }).observe(rail);
    setup();
  });
})();
