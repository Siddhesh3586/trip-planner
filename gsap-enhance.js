/* TripBudget — "Travel Journal Map" animation personality (Batch 8).
   Motion signature: rubber-stamp slam on hero bits, dashed route line
   draws itself across the journal page, cards slide in along the route
   direction (alternating left/right), destination ticket stubs arrive
   like stamps pressed one by one.
   Safe by design:
   - No GSAP (CDN fail / offline)  -> does nothing, site works as before.
   - prefers-reduced-motion        -> does nothing.
   - Never hides content via CSS; initial states are set by GSAP only,
     and a safety net force-shows anything still hidden after 4s.
   - Transform/opacity only. No scroll-jacking, no pinning, no blur.
   - Never touches inputs, sliders, or the app's own dynamic lists
     (itinerary days / packing items re-render on user action).
   - Idempotent: a second run is a no-op. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__tripBudgetGsapDone) return;
  window.__tripBudgetGsapDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: leave the page exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function all(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(visible);
  }

  function run() {
    /* ---------- 1. Topbar: map margin slides down ---------- */
    var header = document.querySelector(".topbar");
    if (header && visible(header)) {
      gsap.from(header, {
        y: -26, autoAlpha: 0, duration: 0.55, ease: "power3.out",
        clearProps: "transform,opacity,visibility"
      });
    }

    /* ---------- 2. Hero: stamp-slam ----------
       Eyebrow stamp, headline and lede press onto the page: slightly
       oversized + tilted, settling flat like a rubber stamp. */
    var heroBits = all(".hero .eyebrow, .hero h1, .hero .lede");
    if (heroBits.length) {
      gsap.from(heroBits, {
        scale: 1.15, rotation: -2, autoAlpha: 0,
        duration: 0.5, stagger: 0.14, delay: 0.1,
        ease: "power4.out", transformOrigin: "left center",
        clearProps: "transform,opacity,visibility"
      });
    }

    /* ---------- 3. Route draw ----------
       The dashed route line draws from origin dot to the ✕ destination,
       then the legend box stamps in underneath it. */
    var path = document.querySelector(".route-path");
    var dot = document.querySelector(".route-dot");
    var cross = document.querySelector(".route-x");
    var legend = document.querySelector(".hero-stats");
    var tl = gsap.timeline({ delay: 0.45 });
    if (dot && visible(dot)) {
      tl.from(dot, { scale: 0, duration: 0.3, ease: "back.out(2.5)", clearProps: "transform" });
    }
    if (path && visible(path)) {
      tl.from(path, {
        scaleX: 0, duration: 1.05, ease: "power2.inOut",
        transformOrigin: "left center", clearProps: "transform"
      }, "-=0.05");
    }
    if (cross && visible(cross)) {
      tl.from(cross, {
        scale: 1.9, rotation: 14, autoAlpha: 0, duration: 0.32,
        ease: "power4.out", clearProps: "transform,opacity,visibility"
      }, "-=0.08");
    }
    if (legend && visible(legend)) {
      tl.from(legend, {
        scale: 1.06, rotation: -0.8, autoAlpha: 0, duration: 0.45,
        ease: "power4.out", clearProps: "transform,opacity,visibility"
      }, "-=0.05");
      var stats = all(".hero-stats .hstat");
      if (stats.length) {
        tl.from(stats, {
          y: 12, autoAlpha: 0, duration: 0.4, stagger: 0.1,
          ease: "power3.out", clearProps: "transform,opacity,visibility"
        }, "-=0.2");
      }
    }

    if (!hasST) return;

    /* ---------- 4. Cards slide along the route ----------
       Each journal page arrives from alternating sides, as if following
       the dashed route down the page. */
    var cards = all("main .card");
    if (cards.length) {
      cards.forEach(function (card, i) {
        gsap.set(card, { x: i % 2 ? 44 : -44, rotation: i % 2 ? 0.6 : -0.6, autoAlpha: 0 });
      });
      window.ScrollTrigger.batch(cards, {
        start: "top 94%",
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            x: 0, rotation: 0, autoAlpha: 1, duration: 0.75, stagger: 0.09,
            ease: "power3.out", overwrite: true,
            clearProps: "transform,opacity,visibility"
          });
        }
      });
    }

    /* ---------- 5. Destination stubs: stamped in one by one ----------
       Ticket stubs press onto the page in reading order. */
    var dests = all(".dest-grid .dest");
    if (dests.length) {
      gsap.set(dests, { scale: 1.12, rotation: -2.5, autoAlpha: 0 });
      window.ScrollTrigger.batch(dests, {
        start: "top 96%",
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            scale: 1, rotation: 0, autoAlpha: 1, duration: 0.42, stagger: 0.09,
            ease: "power4.out", overwrite: true,
            clearProps: "transform,opacity,visibility"
          });
        }
      });
    }

    /* ---------- 6. Savings legend cells stamp in ---------- */
    var saveBoxes = all(".save-grid .save-box");
    if (saveBoxes.length) {
      gsap.set(saveBoxes, { scale: 1.14, rotation: 2, autoAlpha: 0 });
      window.ScrollTrigger.batch(saveBoxes, {
        start: "top 96%",
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            scale: 1, rotation: 0, autoAlpha: 1, duration: 0.42, stagger: 0.1,
            ease: "power4.out", overwrite: true,
            clearProps: "transform,opacity,visibility"
          });
        }
      });
    }

    /* Safety net: content must never stay invisible (layout shift,
       missed trigger, etc.) — force-show anything still hidden. */
    setTimeout(function () {
      cards.concat(dests, saveBoxes).forEach(function (el) {
        if (gsap.getProperty(el, "opacity") === 0) {
          gsap.set(el, { clearProps: "transform,opacity,visibility" });
        }
      });
    }, 4000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
