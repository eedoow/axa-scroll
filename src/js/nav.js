import { animate, stagger } from 'motion';

const EASE_OUT = [0.23, 1, 0.32, 1];
const DESKTOP_BREAKPOINT = 1024;
const HEADER_OFFSET = 64;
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
  const allSectionLinks = [...navLinks, ...drawerLinks];

  // Resolve IT | EN links via Vite BASE_URL
  const baseUrl = resolveLocaleBase();
  document.querySelectorAll('[data-lang-switch]').forEach((el) => {
    const locale = el.getAttribute('data-lang-switch');
    el.setAttribute('href', locale === 'en' ? `${baseUrl}en/` : baseUrl);
  });

  // Collect tracked section IDs (5 nav sections + contact section so CTA area clears previous active state)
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
  let savedScrollY = 0;
  let lastActiveId = null;
  let resizeTimer = 0;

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

    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    const openLabel = menuToggle.dataset.labelOpen || 'Open menu';
    const closeLabel = menuToggle.dataset.labelClose || 'Close menu';
    menuToggle.setAttribute('aria-label', open ? closeLabel : openLabel);

    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');

    if (open) {
      drawer.removeAttribute('inert');
      mainContent?.setAttribute('inert', '');
      siteFooter?.setAttribute('inert', '');
      applyScrollLock();

      const items = drawer.querySelectorAll('.drawer-item');
      if (reducedMotion) {
        items.forEach((el) => {
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
      } else if (items.length > 0) {
        animate(
          items,
          { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] },
          { duration: 0.22, delay: stagger(0.03), ease: EASE_OUT }
        );
      }
    } else {
      drawer.setAttribute('inert', '');
      mainContent?.removeAttribute('inert');
      siteFooter?.removeAttribute('inert');
      releaseScrollLock();

      if (restoreFocus) {
        menuToggle.focus();
      }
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

  const scrollToTarget = (target, hash) => {
    const run = () => {
      if (!reducedMotion && lenis) {
        lenis.resize?.();
        const scrollY = window.scrollY || window.pageYOffset || 0;
        const targetTop = target.getBoundingClientRect().top + scrollY;
        lenis.scrollTo(targetTop, { offset: -HEADER_OFFSET });
      } else {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      if (window.location.hash !== hash) {
        history.replaceState(null, '', hash);
      }
    };

    if (isDrawerOpen) {
      setDrawerState(false, { restoreFocus: false });
      window.requestAnimationFrame(run);
      return;
    }
    run();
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
    scrollToTarget(target, hash);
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

  return {
    measure,
    updateScroll,
    isDrawerOpen: () => isDrawerOpen,
    closeDrawer: () => setDrawerState(false, { restoreFocus: false }),
    dispose() {
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      if (isDrawerOpen) {
        isDrawerOpen = false;
        mainContent?.removeAttribute('inert');
        siteFooter?.removeAttribute('inert');
        releaseScrollLock();
      }
      menuToggle?.removeEventListener('click', onToggleClick);
      document.removeEventListener('click', onDocumentClick);
      window.removeEventListener('resize', onResize);
    },
  };
}
