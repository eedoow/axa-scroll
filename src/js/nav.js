import { animate, stagger } from 'motion';
import { evaluateOperationalStatus } from './company.js';

const EASE_OUT = [0.22, 1, 0.36, 1];
const EASE_CURTAIN = [0.77, 0, 0.175, 1];
const EASE_TAP = [0.2, 0, 0, 1];
const DESKTOP_BREAKPOINT = 1024;
const HEADER_OFFSET = 64;
const STATUS_REFRESH_MS = 60_000;
const INTERNAL_HASH_RE = /^#[A-Za-z][A-Za-z0-9_-]*$/;
const SCROLL_BLOCK_KEYS = new Set([
  ' ',
  'Spacebar',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

function resolveLocaleBase() {
  const raw = import.meta.env?.BASE_URL || '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function initNavigation({ reducedMotion = false, lenis = null } = {}) {
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const mainContent = document.getElementById('main-content');
  const siteFooter = document.querySelector('footer');

  const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
  const drawerLinks = Array.from(document.querySelectorAll('[data-drawer-link]'));
  const linkTexts = drawer ? Array.from(drawer.querySelectorAll('.drawer-link-text')) : [];
  const hairlines = drawer ? Array.from(drawer.querySelectorAll('.drawer-hairline')) : [];
  const watermarkSvg = drawer?.querySelector('.drawer-watermark-svg') || null;
  const drawerFooter = drawer?.querySelector('.drawer-footer') || null;
  const drawerStatusEl = drawer?.querySelector('[data-drawer-status]') || null;
  const drawerStatusTextEl = drawer?.querySelector('[data-drawer-status-text]') || null;
  const isEn = document.documentElement.lang === 'en';
  const allSectionLinks = [...navLinks, ...drawerLinks];

  const syncDrawerStatus = () => {
    if (!drawerStatusEl || !drawerStatusTextEl) return;
    const open = evaluateOperationalStatus();
    drawerStatusEl.dataset.open = open ? 'true' : 'false';
    drawerStatusTextEl.textContent = isEn
      ? open
        ? 'OPEN NOW'
        : 'CLOSED NOW'
      : open
        ? 'APERTO ORA'
        : 'CHIUSO ORA';
  };

  // Resolve IT | EN links via Vite BASE_URL
  const baseUrl = resolveLocaleBase();
  document.querySelectorAll('[data-lang-switch]').forEach((el) => {
    const locale = el.getAttribute('data-lang-switch');
    el.setAttribute('href', locale === 'en' ? `${baseUrl}en/` : baseUrl);
  });

  // Collect all 6 tracked section IDs (+ fallback guard for contacts section)
  const trackedIds = new Set();
  navLinks.forEach((link) => {
    const hash = link.getAttribute('href');
    if (hash && INTERNAL_HASH_RE.test(hash)) {
      trackedIds.add(hash.slice(1));
    }
  });
  const contactEl = document.getElementById('contatti') || document.getElementById('contacts');
  if (contactEl?.id) trackedIds.add(contactEl.id);

  const trackedElements = Array.from(trackedIds)
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const cached = {
    headerHeight: HEADER_OFFSET,
    viewportHeight: window.innerHeight || 900,
    sections: [],
  };

  let isDrawerOpen = false;
  let isTapClosing = false;
  let savedScrollY = 0;
  let lastActiveId = null;
  let resizeTimer = 0;
  let pendingTapTimer = 0;
  let animGen = 0;
  let activeAnims = [];
  let statusInterval = 0;

  const stopDrawerAnimations = () => {
    window.clearTimeout(pendingTapTimer);
    pendingTapTimer = 0;
    for (const control of activeAnims) {
      control?.stop?.();
    }
    activeAnims = [];
  };

  const resetDrawerStyles = () => {
    if (!drawer) return;
    drawer.style.clipPath = '';
    drawer.style.pointerEvents = '';
    drawerLinks.forEach((el) => {
      el.style.opacity = '';
      el.style.transform = '';
      el.style.color = '';
    });
    linkTexts.forEach((el) => {
      el.style.opacity = '';
      el.style.transform = '';
    });
    hairlines.forEach((el) => {
      el.style.transform = '';
    });
    if (watermarkSvg) {
      watermarkSvg.style.opacity = '';
      watermarkSvg.style.transform = '';
    }
    if (drawerFooter) {
      drawerFooter.style.opacity = '';
      drawerFooter.style.transform = '';
    }
  };

  const measure = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const headerHeight = header?.offsetHeight || HEADER_OFFSET;
    document.documentElement.style.setProperty('--header-height', `${headerHeight}px`);

    cached.headerHeight = headerHeight;
    cached.viewportHeight = window.innerHeight || 900;
    cached.sections = trackedElements
      .map((el) => {
        const rect = el.getBoundingClientRect();
        const top = rect.top + scrollY;
        return { id: el.id, top, bottom: top + rect.height };
      })
      .sort((a, b) => a.top - b.top);
  };

  const applyActiveSection = (activeId) => {
    if (activeId === lastActiveId) return;
    lastActiveId = activeId;

    allSectionLinks.forEach((link) => {
      const targetId = link.getAttribute('href')?.slice(1) || '';
      if (targetId && targetId === activeId) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const updateScroll = ({ scrollY = window.scrollY || window.pageYOffset || 0 } = {}) => {
    if (cached.sections.length === 0) return;

    const readingY = scrollY + cached.headerHeight + Math.min(cached.viewportHeight * 0.22, 160);
    let activeId = '';

    if (readingY >= cached.sections[0].top) {
      for (let i = cached.sections.length - 1; i >= 0; i -= 1) {
        if (cached.sections[i].top <= readingY) {
          activeId = cached.sections[i].id;
          break;
        }
      }
    }

    applyActiveSection(activeId);
  };

  const blockWheelOrTouch = (event) => {
    if (!isDrawerOpen) return;
    const target = event.target;
    if (drawer && target instanceof Node && drawer.contains(target)) {
      if (drawer.scrollHeight <= drawer.clientHeight) {
        event.preventDefault();
      }
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const blockScrollKeys = (event) => {
    if (!isDrawerOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setDrawerState(false, { restoreFocus: true });
      return;
    }
    if (SCROLL_BLOCK_KEYS.has(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const applyScrollLock = () => {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    lenis?.stop();

    document.documentElement.classList.add('drawer-scroll-locked');
    document.body.classList.add('drawer-scroll-locked');
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    document.addEventListener('wheel', blockWheelOrTouch, { passive: false, capture: true });
    document.addEventListener('touchmove', blockWheelOrTouch, { passive: false, capture: true });
    window.addEventListener('keydown', blockScrollKeys, { capture: true });
  };

  const releaseScrollLock = () => {
    document.removeEventListener('wheel', blockWheelOrTouch, { capture: true });
    document.removeEventListener('touchmove', blockWheelOrTouch, { capture: true });
    window.removeEventListener('keydown', blockScrollKeys, { capture: true });

    document.documentElement.classList.remove('drawer-scroll-locked');
    document.body.classList.remove('drawer-scroll-locked');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';

    window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    lenis?.resize?.();
    lenis?.start();
  };

  function setDrawerState(open, { restoreFocus = false } = {}) {
    if (!drawer || !menuToggle || isDrawerOpen === open) return;
    isDrawerOpen = open;
    isTapClosing = false;
    animGen += 1;
    const gen = animGen;
    stopDrawerAnimations();

    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    const openLabel = menuToggle.dataset.labelOpen || 'Open menu';
    const closeLabel = menuToggle.dataset.labelClose || 'Close menu';
    menuToggle.setAttribute('aria-label', open ? closeLabel : openLabel);

    if (open) {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      drawer.removeAttribute('inert');
      drawer.style.pointerEvents = '';
      mainContent?.setAttribute('inert', '');
      siteFooter?.setAttribute('inert', '');
      applyScrollLock();
      syncDrawerStatus();

      if (reducedMotion) {
        resetDrawerStyles();
        drawer.style.clipPath = 'inset(0 0 0% 0)';
        return;
      }

      drawerLinks.forEach((el) => {
        el.style.opacity = '';
        el.style.transform = '';
        el.style.color = '';
      });
      drawer.style.clipPath = 'inset(0 0 100% 0)';
      linkTexts.forEach((el) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(105%)';
      });
      hairlines.forEach((el) => {
        el.style.transform = 'scaleX(0)';
      });
      if (watermarkSvg) {
        watermarkSvg.style.opacity = '0';
        watermarkSvg.style.transform = 'scale(0.97)';
      }
      if (drawerFooter) {
        drawerFooter.style.opacity = '0';
        drawerFooter.style.transform = 'translateY(12px)';
      }

      activeAnims.push(
        animate(
          drawer,
          { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'] },
          { duration: 0.38, ease: EASE_CURTAIN }
        )
      );

      if (linkTexts.length > 0) {
        activeAnims.push(
          animate(
            linkTexts,
            { transform: ['translateY(105%)', 'translateY(0%)'], opacity: [0, 1] },
            { duration: 0.36, delay: stagger(0.045, { startDelay: 0.11 }), ease: EASE_OUT }
          )
        );
      }

      if (hairlines.length > 0) {
        activeAnims.push(
          animate(
            hairlines,
            { transform: ['scaleX(0)', 'scaleX(1)'] },
            { duration: 0.34, delay: stagger(0.04, { startDelay: 0.12 }), ease: EASE_OUT }
          )
        );
      }

      if (watermarkSvg) {
        activeAnims.push(
          animate(
            watermarkSvg,
            { opacity: [0, 1], transform: ['scale(0.97)', 'scale(1)'] },
            { duration: 0.42, delay: 0.22, ease: EASE_OUT }
          )
        );
      }

      if (drawerFooter) {
        activeAnims.push(
          animate(
            drawerFooter,
            { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0px)'] },
            { duration: 0.32, delay: 0.24, ease: EASE_OUT }
          )
        );
      }
    } else {
      drawer.setAttribute('aria-hidden', 'true');
      drawer.style.pointerEvents = 'none';
      mainContent?.removeAttribute('inert');
      siteFooter?.removeAttribute('inert');
      releaseScrollLock();

      if (restoreFocus) {
        menuToggle.focus();
      }

      if (reducedMotion) {
        drawer.classList.remove('is-open');
        drawer.setAttribute('inert', '');
        resetDrawerStyles();
        return;
      }

      const closeAnim = animate(
        drawer,
        { clipPath: ['inset(0 0 0% 0)', 'inset(0 0 100% 0)'] },
        { duration: 0.26, ease: EASE_CURTAIN }
      );
      activeAnims.push(closeAnim);

      Promise.resolve(closeAnim.finished)
        .then(() => {
          if (gen !== animGen || isDrawerOpen) return;
          drawer.classList.remove('is-open');
          drawer.setAttribute('inert', '');
          resetDrawerStyles();
        })
        .catch(() => {});
    }
  }

  const scrollToTop = () => {
    const run = () => {
      if (!reducedMotion && lenis) {
        lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      if (window.location.hash) {
        history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
    };

    if (isDrawerOpen) {
      setDrawerState(false, { restoreFocus: false });
      window.requestAnimationFrame(run);
      return;
    }
    run();
  };

  const scrollToTarget = (target, hash, anchor = null) => {
    const performScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const targetTop = target.getBoundingClientRect().top + scrollY;
      if (!reducedMotion && lenis) {
        lenis.resize?.();
        lenis.scrollTo(targetTop, { offset: -HEADER_OFFSET });
      } else {
        window.scrollTo({
          top: Math.max(0, targetTop - HEADER_OFFSET),
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
      if (window.location.hash !== hash) {
        history.replaceState(null, '', hash);
      }
    };

    if (isDrawerOpen) {
      const isDrawerLink = Boolean(anchor && anchor.hasAttribute('data-drawer-link'));
      if (isDrawerLink && !reducedMotion) {
        if (isTapClosing) return;
        isTapClosing = true;
        const siblings = drawerLinks.filter((el) => el !== anchor);
        if (siblings.length > 0) {
          activeAnims.push(animate(siblings, { opacity: 0.28 }, { duration: 0.14, ease: EASE_TAP }));
        }
        activeAnims.push(
          animate(
            anchor,
            { transform: 'translateX(8px)', color: '#6b1426' },
            { duration: 0.14, ease: EASE_TAP }
          )
        );
        pendingTapTimer = window.setTimeout(() => {
          pendingTapTimer = 0;
          setDrawerState(false, { restoreFocus: false });
          window.requestAnimationFrame(performScroll);
        }, 140);
        return;
      }

      setDrawerState(false, { restoreFocus: false });
      window.requestAnimationFrame(performScroll);
      return;
    }

    performScroll();
  };

  const onDocumentClick = (event) => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;

    const hash = anchor.getAttribute('href');
    if (!hash || !INTERNAL_HASH_RE.test(hash)) return;

    if (anchor.hasAttribute('data-nav-top')) {
      event.preventDefault();
      scrollToTop();
      return;
    }

    const target = document.getElementById(hash.slice(1));
    if (!target) return;

    event.preventDefault();
    scrollToTarget(target, hash, anchor);
  };

  const onToggleClick = () => {
    setDrawerState(!isDrawerOpen, { restoreFocus: false });
  };

  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (isDrawerOpen && window.innerWidth >= DESKTOP_BREAKPOINT) {
        setDrawerState(false, { restoreFocus: false });
      }
      measure();
      updateScroll();
    }, 120);
  };

  const resizeObserver =
    typeof ResizeObserver === 'function' && mainContent
      ? new ResizeObserver(() => {
          measure();
          updateScroll();
        })
      : null;

  drawer?.setAttribute('inert', '');
  menuToggle?.addEventListener('click', onToggleClick);
  document.addEventListener('click', onDocumentClick);
  window.addEventListener('resize', onResize, { passive: true });
  resizeObserver?.observe(mainContent);
  document.fonts?.ready?.then(() => {
    measure();
    updateScroll();
  });

  measure();
  updateScroll();
  syncDrawerStatus();
  statusInterval = window.setInterval(syncDrawerStatus, STATUS_REFRESH_MS);

  return {
    measure,
    updateScroll,
    isDrawerOpen: () => isDrawerOpen,
    closeDrawer: () => setDrawerState(false, { restoreFocus: false }),
    dispose() {
      animGen += 1;
      stopDrawerAnimations();
      window.clearTimeout(resizeTimer);
      window.clearInterval(statusInterval);
      resizeObserver?.disconnect();
      if (isDrawerOpen) {
        isDrawerOpen = false;
        mainContent?.removeAttribute('inert');
        siteFooter?.removeAttribute('inert');
        releaseScrollLock();
      }
      resetDrawerStyles();
      menuToggle?.removeEventListener('click', onToggleClick);
      document.removeEventListener('click', onDocumentClick);
      window.removeEventListener('resize', onResize);
    },
  };
}
