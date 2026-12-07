const DESKTOP_BREAKPOINT = 1024;
const RAIL_END = 0.88;
const NODE_POSITIONS = [0, 1 / 3, 2 / 3, 1];
const ACTIVE_THRESHOLDS = [0.28, 0.58, 0.86];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function resolveActiveIndex(railProgress) {
  if (railProgress < ACTIVE_THRESHOLDS[0]) return 0;
  if (railProgress < ACTIVE_THRESHOLDS[1]) return 1;
  if (railProgress < ACTIVE_THRESHOLDS[2]) return 2;
  return 3;
}

export function initTransitRail({ reducedMotion = false, lenis = null } = {}) {
  const section = document.getElementById('tempi') || document.getElementById('transit');
  if (!section) {
    return { measure: () => {}, update: () => {}, dispose: () => {} };
  }

  const header = document.getElementById('site-header');
  const lang = document.documentElement.lang === 'en' ? 'en' : 'it';
  const desktopFill = section.querySelector('[data-rail-fill-desktop]');
  const stepLabel = section.querySelector('[data-rail-step-label]');
  const stepProgressFill = section.querySelector('[data-rail-step-progress]');
  const mobileTrack = section.querySelector('[data-rail-mobile-track]');
  const mobileFill = section.querySelector('[data-rail-fill-mobile]');
  const desktopNodes = Array.from(section.querySelectorAll('[data-rail-node]'));
  const codeItems = Array.from(section.querySelectorAll('[data-rail-code]'));
  const rows = Array.from(section.querySelectorAll('[data-rail-row]'));
  const mobileNodes = Array.from(section.querySelectorAll('[data-rail-mobile-node]'));

  if (reducedMotion) {
    rows.forEach((row) => {
      row.dataset.active = 'true';
    });
    return { measure: () => {}, update: () => {}, dispose: () => {} };
  }

  // Cached layout dimensions updated only on init, debounced resize, and ResizeObserver
  const layout = {
    isDesktop: window.innerWidth >= DESKTOP_BREAKPOINT,
    viewportHeight: window.innerHeight || 900,
    headerHeight: 64,
    sectionTop: 0,
    sectionHeight: 1,
    stageHeight: 1,
    scrollable: 1,
    mobileTrackTop: 0,
    mobileTrackHeight: 1,
    mobileThresholds: [0, 0.33, 0.66, 0.9],
  };

  let lastDesktopFill = -1;
  let lastActiveIdx = -1;
  let lastMobileFill = -1;
  const lastDesktopPassed = desktopNodes.map(() => null);
  const lastMobileActive = mobileNodes.map(() => null);
  let resizeTimer = 0;

  const measure = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const viewportWidth = window.innerWidth || 1440;
    const viewportHeight = window.innerHeight || 900;
    const isDesktop = viewportWidth >= DESKTOP_BREAKPOINT;
    const headerHeight = isDesktop ? header?.offsetHeight || 64 : 0;
    const sectionRect = section.getBoundingClientRect();
    const stageHeight = Math.max(1, viewportHeight - headerHeight);

    let mobileTrackTop = 0;
    let mobileTrackHeight = 1;
    let mobileThresholds = layout.mobileThresholds;

    if (!isDesktop && mobileTrack) {
      const trackRect = mobileTrack.getBoundingClientRect();
      mobileTrackTop = trackRect.top + scrollY;
      mobileTrackHeight = Math.max(1, trackRect.height);
      mobileThresholds = mobileNodes.map((node) => {
        const nodeRect = node.getBoundingClientRect();
        const centerY = nodeRect.top + scrollY + nodeRect.height * 0.5;
        return clamp((centerY - mobileTrackTop) / mobileTrackHeight, 0, 1);
      });
    }

    layout.isDesktop = isDesktop;
    layout.viewportHeight = viewportHeight;
    layout.headerHeight = headerHeight;
    layout.sectionTop = sectionRect.top + scrollY;
    layout.sectionHeight = Math.max(1, sectionRect.height);
    layout.stageHeight = stageHeight;
    layout.scrollable = Math.max(1, sectionRect.height - stageHeight);
    layout.mobileTrackTop = mobileTrackTop;
    layout.mobileTrackHeight = mobileTrackHeight;
    layout.mobileThresholds = mobileThresholds;
  };

  const applyActiveTier = (activeIdx) => {
    if (activeIdx === lastActiveIdx) return;
    lastActiveIdx = activeIdx;

    codeItems.forEach((item, idx) => {
      const isCurrent = idx === activeIdx;
      const offset = idx < activeIdx ? '-105%' : idx > activeIdx ? '105%' : '0%';
      item.style.transform = `translate3d(0, ${offset}, 0)`;
      item.style.opacity = isCurrent ? '1' : '0';
      item.setAttribute('aria-hidden', isCurrent ? 'false' : 'true');
    });

    rows.forEach((row, idx) => {
      row.dataset.active = idx === activeIdx ? 'true' : 'false';
    });

    desktopNodes.forEach((node, idx) => {
      const isCurrent = idx === activeIdx;
      node.dataset.active = isCurrent ? 'true' : 'false';
      if (isCurrent) {
        node.setAttribute('aria-current', 'step');
      } else {
        node.removeAttribute('aria-current');
      }
    });

    if (stepLabel) {
      const stepNum = activeIdx + 1;
      if (lang === 'en') {
        stepLabel.textContent = stepNum === 1 ? 'SCROLL · 1 / 4' : `STEP · ${stepNum} / 4`;
      } else {
        stepLabel.textContent = stepNum === 1 ? 'SCORRI · 1 / 4' : `FASE · ${stepNum} / 4`;
      }
    }
  };

  const scrollToTier = (idx) => {
    measure();
    const safeIdx = clamp(idx, 0, NODE_POSITIONS.length - 1);
    const startScrollY = layout.sectionTop - layout.headerHeight;
    const targetScrollY = startScrollY + NODE_POSITIONS[safeIdx] * RAIL_END * layout.scrollable;

    if (lenis) {
      lenis.scrollTo(targetScrollY, { duration: 0.65 });
    } else {
      window.scrollTo({ top: targetScrollY, behavior: 'auto' });
    }
  };

  const onSectionClick = (event) => {
    const trigger = event.target.closest('[data-rail-node], [data-rail-row-btn]');
    if (!trigger) return;
    const rawIdx = trigger.dataset.railNode ?? trigger.dataset.railRowBtn;
    const idx = Number.parseInt(rawIdx, 10);
    if (!Number.isNaN(idx)) {
      scrollToTier(idx);
    }
  };

  const update = (scrollY = window.scrollY || 0) => {
    if (layout.isDesktop) {
      const startScrollY = layout.sectionTop - layout.headerHeight;
      const sectionProgress = clamp((scrollY - startScrollY) / layout.scrollable, 0, 1);
      const railProgress = clamp(sectionProgress / RAIL_END, 0, 1);

      if (Math.abs(railProgress - lastDesktopFill) >= 0.0005) {
        lastDesktopFill = railProgress;
        const scaleValue = `scaleX(${railProgress.toFixed(4)})`;
        if (desktopFill) {
          desktopFill.style.transform = scaleValue;
        }
        if (stepProgressFill) {
          stepProgressFill.style.transform = scaleValue;
        }
      }

      desktopNodes.forEach((node, idx) => {
        const passed = railProgress >= NODE_POSITIONS[idx] - 0.01;
        if (lastDesktopPassed[idx] !== passed) {
          lastDesktopPassed[idx] = passed;
          node.dataset.passed = passed ? 'true' : 'false';
        }
      });

      applyActiveTier(resolveActiveIndex(railProgress));
      return;
    }

    const readPoint = scrollY + layout.viewportHeight * 0.68;
    const mobileProgress = clamp((readPoint - layout.mobileTrackTop) / layout.mobileTrackHeight, 0, 1);

    if (mobileFill && Math.abs(mobileProgress - lastMobileFill) >= 0.0005) {
      lastMobileFill = mobileProgress;
      mobileFill.style.transform = `scaleY(${mobileProgress.toFixed(4)})`;
    }

    mobileNodes.forEach((node, idx) => {
      const threshold = layout.mobileThresholds[idx] ?? 0;
      const active = mobileProgress > 0 && mobileProgress >= threshold - 0.005;
      if (lastMobileActive[idx] !== active) {
        lastMobileActive[idx] = active;
        node.dataset.active = active ? 'true' : 'false';
      }
    });
  };

  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      measure();
      update(window.scrollY || window.pageYOffset || 0);
    }, 120);
  };

  const resizeObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          measure();
          update(window.scrollY || window.pageYOffset || 0);
        })
      : null;

  resizeObserver?.observe(section);
  section.addEventListener('click', onSectionClick);
  window.addEventListener('resize', onResize, { passive: true });
  document.fonts?.ready?.then(() => {
    measure();
    update(window.scrollY || window.pageYOffset || 0);
  });

  measure();
  applyActiveTier(0);
  update(window.scrollY || window.pageYOffset || 0);

  return {
    measure,
    update,
    dispose() {
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      section.removeEventListener('click', onSectionClick);
      window.removeEventListener('resize', onResize);
    },
  };
}
