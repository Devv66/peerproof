// PeerProof motion layer. Pure enhancement: if this file fails to load,
// every word on the page is still visible and the trust check still works.
// Transform/opacity only, one shared requestAnimationFrame loop for the
// pointer-driven pieces, butter easing cubic-bezier(.22,1,.36,1) in CSS.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const wideEnough = () => innerWidth > 760;
const easeOut = (t) => 1 - Math.pow(1 - t, 4); // matches the CSS butter curve closely

function countUp(el, target, prefix = "", duration = 1100) {
  if (reduced || !Number.isFinite(target)) {
    el.textContent = prefix + target;
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    el.textContent = prefix + Math.round(target * easeOut(t));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

if (!reduced) {
  document.documentElement.classList.add("js-motion");

  // Scroll reveal: below-the-fold blocks rise in once, staggered by --i.
  const revealTargets = document.querySelectorAll(
    ".sec-head, .steps li, .own-files, main > .card:not(.check-card), footer.wrap > span"
  );
  revealTargets.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.setProperty("--i", String(i % 4));
  });
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
        entry.target.addEventListener(
          "transitionend",
          () => entry.target.classList.add("done"),
          { once: true }
        );
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );
  revealTargets.forEach((el) => io.observe(el));

  // Hero numbers count up when they first appear.
  const counters = document.querySelectorAll("[data-count]");
  const cio = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        countUp(el, Number(el.dataset.count), el.dataset.prefix || "");
        cio.unobserve(el);
      }
    },
    { threshold: 0.6 }
  );
  counters.forEach((el) => cio.observe(el));

  // Consent / report / ask panels pop in when app.js unhides them, the
  // score counts up and its bar draws to the same value.
  const scoreEl = document.getElementById("report-score");
  const barFill = document.getElementById("score-bar-fill");
  const verdictEl = document.getElementById("report-verdict");
  for (const id of ["consent", "report", "ask"]) {
    const section = document.getElementById(id);
    if (!section) continue;
    new MutationObserver(() => {
      if (section.hidden) {
        section.classList.remove("pop");
        return;
      }
      section.classList.remove("pop");
      void section.offsetWidth; // restart the keyframe on repeat checks
      section.classList.add("pop");
      if (id === "report" && scoreEl) {
        const score = Number(scoreEl.textContent);
        if (Number.isFinite(score)) {
          countUp(scoreEl, score, "", 1200);
          if (barFill) {
            barFill.className = verdictEl ? verdictEl.className.replace("verdict", "").trim() : "";
            barFill.style.transform = "scaleX(0)";
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                barFill.style.transform = "scaleX(" + score / 100 + ")";
              })
            );
          }
        }
      }
    }).observe(section, { attributes: true, attributeFilter: ["hidden"] });
  }

  // Header gains a soft shadow once the page scrolls.
  const topbar = document.querySelector(".topbar");
  let scrolled = false;
  addEventListener(
    "scroll",
    () => {
      const next = scrollY > 8;
      if (next !== scrolled) {
        scrolled = next;
        topbar.classList.toggle("scrolled", next);
      }
    },
    { passive: true }
  );

  // Pointer work: gentle tilt on cards, light parallax on the hero copy.
  // One rAF loop, lerped toward targets, stops when everything settles.
  if (finePointer) {
    const tilts = [];
    const addTilt = (el, maxDeg, lift) => {
      if (!el) return;
      const state = { el, maxDeg, lift, rx: 0, ry: 0, ty: 0, trx: 0, try_: 0, tty: 0 };
      el.addEventListener("pointermove", (event) => {
        if (!wideEnough()) return;
        const rect = el.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        state.try_ = px * maxDeg * 2;
        state.trx = -py * maxDeg * 2;
        state.tty = -lift;
        el.classList.add("tilting");
        wake();
      });
      el.addEventListener("pointerleave", () => {
        state.trx = 0;
        state.try_ = 0;
        state.tty = 0;
        wake();
      });
      tilts.push(state);
    };
    addTilt(document.querySelector(".check-card"), 1.6, 4);
    document.querySelectorAll(".steps li").forEach((el) => addTilt(el, 2.2, 4));

    const heroCopy = document.querySelector(".hero-copy");
    const hero = document.querySelector(".hero");
    const par = { x: 0, y: 0, tx: 0, ty: 0 };
    if (hero && heroCopy) {
      hero.addEventListener("pointermove", (event) => {
        if (!wideEnough()) return;
        const rect = hero.getBoundingClientRect();
        par.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
        par.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 6;
        wake();
      });
      hero.addEventListener("pointerleave", () => {
        par.tx = 0;
        par.ty = 0;
        wake();
      });
    }

    let running = false;
    function wake() {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    }
    function frame() {
      let active = false;
      for (const s of tilts) {
        s.rx += (s.trx - s.rx) * 0.12;
        s.ry += (s.try_ - s.ry) * 0.12;
        s.ty += (s.tty - s.ty) * 0.12;
        if (Math.abs(s.trx - s.rx) + Math.abs(s.try_ - s.ry) + Math.abs(s.tty - s.ty) > 0.01) {
          active = true;
        } else if (s.trx === 0 && s.try_ === 0 && s.tty === 0) {
          s.el.style.transform = "";
          s.el.classList.remove("tilting");
          continue;
        }
        s.el.style.transform =
          "perspective(900px) translateY(" + s.ty.toFixed(2) + "px)" +
          " rotateX(" + s.rx.toFixed(3) + "deg) rotateY(" + s.ry.toFixed(3) + "deg)";
      }
      if (heroCopy) {
        par.x += (par.tx - par.x) * 0.08;
        par.y += (par.ty - par.y) * 0.08;
        if (Math.abs(par.tx - par.x) + Math.abs(par.ty - par.y) > 0.05) {
          active = true;
          heroCopy.style.transform =
            "translate3d(" + par.x.toFixed(2) + "px," + par.y.toFixed(2) + "px,0)";
        } else if (par.tx === 0 && par.ty === 0) {
          heroCopy.style.transform = "";
        }
      }
      if (active) requestAnimationFrame(frame);
      else running = false;
    }
  }
}
