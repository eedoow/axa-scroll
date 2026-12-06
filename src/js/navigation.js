import { animate, stagger } from 'motion';

const EASE_DRAWER = [0.16, 1, 0.3, 1];
const DESKTOP_BREAKPOINT = 1024;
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

export function initNavigation({ reducedMotion = false, lenis = null } = {}) {
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('header-progress');
  const menuToggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const desktopCta = document.getElementById('nav-desktop-cta');
  const storyTrack = document.getElementById('story-track');

  let isDrawerOpen = false;
  let savedScrollY = 0;
  let currentTone = '';
  let currentSurface = '';
  let currentHidden = false;
  let currentDesktopCtaVisible = null;
  let lastStoryProgress = 0;
  let lastTopDark = false;
  let lastScrollY = window.scrollY || 0;
  let scrollDeltaAcc = 0;

  const syncHeaderHeight = () => {
    if (!header) return;
    document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  };

  const setHeaderTone = (tone) => {
    if (!header || currentTone === tone) return;
    currentTone = tone;
    header.dataset.headerTone = tone;
  };

  const setHeaderSurface = (surface) => {
    if (!header || currentSurface === surface) return;
    currentSurface = surface;
    header.dataset.headerSurface = surface;
  };

  const setHeaderHidden = (hidden) => {
    if (!header || currentHidden === hidden) return;
    currentHidden = hidden;
    header.dataset.headerHidden = hidden ? 'true' : 'false';
  };

  const isPastHeroSection = () => {
    if (!storyTrack) return false;
    const headerHeight = header?.offsetHeight || 64;
    return storyTrack.getBoundingClientRect().bottom <= headerHeight;
  };

  const syncDesktopCta = (pastHero) => {
    if (!desktopCta || currentDesktopCtaVisible === pastHero) return;
    currentDesktopCtaVisible = pastHero;
    desktopCta.classList.toggle('opacity-100', pastHero);
    desktopCta.classList.toggle('pointer-events-auto', pastHero);
    desktopCta.classList.toggle('translate-y-0', pastHero);
    desktopCta.classList.toggle('opacity-0', !pastHero);
    desktopCta.classList.toggle('pointer-events-none', !pastHero);
    desktopCta.classList.toggle('translate-y-1.5', !pastHero);
    desktopCta.setAttribute('aria-hidden', pastHero ? 'false' : 'true');
    if (pastHero) {
      desktopCta.removeAttribute('tabindex');
    } else {
      desktopCta.setAttribute('tabindex', '-1');
    }
  };

  const syncHeaderContrast = (storyProgress = lastStoryProgress) => {
    const pastHero = isPastHeroSection();

    if (window.innerWidth >= DESKTOP_BREAKPOINT) {
      setHeaderSurface('solid');
      setHeaderTone('light');
      setHeaderHidden(false);
      syncDesktopCta(pastHero);
      return;
    }

    syncDesktopCta(false);

    if (isDrawerOpen) {
      setHeaderSurface('solid');
      setHeaderTone('light');
      setHeaderHidden(false);
      return;
    }

    if (pastHero) {
      setHeaderSurface('solid');
      setHeaderTone('light');
      return;
    }

    setHeaderSurface('transparent');
    setHeaderHidden(false);
    setHeaderTone(lastTopDark ? 'dark' : 'light');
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
      setDrawerState(false);
      menuToggle?.focus();
      return;
    }
    if (SCROLL_BLOCK_KEYS.has(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const applyHardScrollLock = () => {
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

  const releaseHardScrollLock = () => {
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
    lastScrollY = savedScrollY;
    scrollDeltaAcc = 0;
    lenis?.start();
  };

  const setDrawerState = (open) => {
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
      applyHardScrollLock();
    } else {
      drawer.setAttribute('inert', '');
      releaseHardScrollLock();
    }

    syncHeaderContrast(lastStoryProgress);

    if (open) {
      syncHeaderHeight();
      const items = drawer.querySelectorAll('.drawer-item');
      if (reducedMotion) {
        items.forEach((el) => {
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
      } else if (items.length > 0) {
        animate(
          items,
          { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0px)'] },
          { duration: 0.26, delay: stagger(0.045), ease: EASE_DRAWER }
        );
      }
    }
  };

  const onToggleClick = () => {
    setDrawerState(!isDrawerOpen);
  };

  const onDrawerClick = (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    setDrawerState(false);
  };

  const onResize = () => {
    syncHeaderHeight();
    if (isDrawerOpen && window.innerWidth >= DESKTOP_BREAKPOINT) {
      setDrawerState(false);
    }
    syncHeaderContrast(lastStoryProgress);
  };

  syncHeaderHeight();
  drawer?.setAttribute('inert', '');
  menuToggle?.addEventListener('click', onToggleClick);
  drawer?.addEventListener('click', onDrawerClick);
  window.addEventListener('resize', onResize, { passive: true });

  const updateScroll = ({ pageProgress = 0, storyProgress = 0, isVideoTopDark = false } = {}) => {
    lastStoryProgress = storyProgress;
    lastTopDark = Boolean(isVideoTopDark);
    if (progressBar) {
      progressBar.style.transform = `scaleX(${Math.min(Math.max(pageProgress, 0), 1)})`;
    }

    const currentScrollY = window.scrollY || window.pageYOffset || 0;
    const deltaY = currentScrollY - lastScrollY;
    lastScrollY = currentScrollY;

    syncHeaderContrast(storyProgress);

    if (window.innerWidth < DESKTOP_BREAKPOINT && !isDrawerOpen && isPastHeroSection()) {
      if ((deltaY > 0 && scrollDeltaAcc < 0) || (deltaY < 0 && scrollDeltaAcc > 0)) {
        scrollDeltaAcc = 0;
      }
      scrollDeltaAcc += deltaY;
      if (scrollDeltaAcc > 8) {
        setHeaderHidden(true);
        scrollDeltaAcc = 0;
      } else if (scrollDeltaAcc < -8) {
        setHeaderHidden(false);
        scrollDeltaAcc = 0;
      }
    } else {
      scrollDeltaAcc = 0;
    }
  };

  syncHeaderContrast(0);

  return {
    updateScroll,
    isDrawerOpen: () => isDrawerOpen,
    closeDrawer: () => setDrawerState(false),
    dispose() {
      if (isDrawerOpen) {
        isDrawerOpen = false;
        releaseHardScrollLock();
      }
      menuToggle?.removeEventListener('click', onToggleClick);
      drawer?.removeEventListener('click', onDrawerClick);
      window.removeEventListener('resize', onResize);
    },
  };
}
