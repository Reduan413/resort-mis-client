"use client";

import { useEffect } from "react";

/**
 * Fades in every element with the class "reveal" when it scrolls into view,
 * and runs the count-up numbers inside it.
 *
 * Safety nets so content never stays invisible:
 *  - elements added or re-rendered later are picked up too (MutationObserver)
 *  - when the page opens at an anchor like /#my-booking, everything already on screen
 *    or above it is shown right away
 */
const RevealObserver = () => {
  useEffect(() => {
    document.documentElement.classList.add("js");

    const show = (el: Element) => {
      if (el.classList.contains("is-visible")) return;
      el.classList.add("is-visible");
      el.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp);
    };

    // 1. Show elements as they scroll into view
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          io.unobserve(entry.target);
        }
      },
      { threshold: 0, rootMargin: "0px 0px -40px 0px" },
    );

    const watchAll = () => {
      document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => io.observe(el));
    };

    // 2. Show everything that is already on screen or above it (e.g. after jumping to #my-booking)
    const showPassed = () => {
      document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight) show(el);
      });
    };

    watchAll();
    const timer = window.setTimeout(showPassed, 300); // after the browser has jumped to the #anchor
    window.addEventListener("hashchange", showPassed);

    // 3. Watch for new .reveal elements (parts of the page that re-render)
    const mo = new MutationObserver(watchAll);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", showPassed);
    };
  }, []);

  return null;
};

export default RevealObserver;

/** Animate a number from 0 to the value in data-count. */
const countUp = (el: HTMLElement) => {
  const target = Number(el.dataset.count);
  const decimals = Number(el.dataset.decimals || 0);
  const start = performance.now();
  const duration = 1400;

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3); // fast start, slow end
    el.textContent = (target * eased).toFixed(decimals);
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
