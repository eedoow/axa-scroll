import '../css/main.css';
import Lenis from 'lenis';
import { initWebGLSequence } from './webgl-sequence.js';
import { initChapters } from './animations.js';
import { initTransitRail } from './transit-rail.js';
import { initFleet } from './fleet.js';
import { initCompany } from './company.js';
import { initFaq } from './faq.js';
import { initNavigation } from './navigation.js';
import { initContact } from './contact.js';

const INTERNAL_HASH_RE = /^#[A-Za-z][A-Za-z0-9_-]*$/;

function bootstrap() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const storyTrack = document.getElementById('story-track');
  const siteHeader = document.getElementById('site-header');

  const lenis = reducedMotion
    ? null
    : new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.15,
      });

  const webgl = initWebGLSequence({
    canvasSelector: '#hero-canvas',
    reducedMotion,
  });

  const chapters = initChapters({ reducedMotion });
  const transitRail = initTransitRail({ reducedMotion, lenis });
  const fleet = initFleet({ reducedMotion, lenis });
  const company = initCompany({ reducedMotion });
  const faq = initFaq();
  const nav = initNavigation({ reducedMotion, lenis });
  const contact = initContact({ reducedMotion });

  const onAnchorClick = (event) => {
    if (!lenis) return;
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const hash = anchor.getAttribute('href');
    if (!hash || !INTERNAL_HASH_RE.test(hash)) return;
    const targetEl = document.getElementById(hash.slice(1));
    if (!targetEl) return;

    event.preventDefault();
    nav.closeDrawer();
    const isDesktop = window.innerWidth >= 1024;
    lenis.scrollTo(targetEl, {
      offset: isDesktop && hash !== '#story-track' ? -64 : 0,
    });
  };

  document.addEventListener('click', onAnchorClick);

  let rafId = 0;
  let lastTime = performance.now();

  const computeStoryProgress = (scrollY) => {
    if (!storyTrack) return 0;
    const rect = storyTrack.getBoundingClientRect();
    const isDesktop = window.innerWidth >= 1024;
    const headerOffset = isDesktop ? siteHeader?.offsetHeight || 64 : 0;
    const stageHeight = window.innerHeight - headerOffset;
    const scrollable = storyTrack.offsetHeight - stageHeight;
    if (scrollable <= 1) {
      return scrollY > window.innerHeight * 0.24 ? 0.5 : 0;
    }
    return Math.min(Math.max((headerOffset - rect.top) / scrollable, 0), 1);
  };

  const computePageProgress = (scrollY) => {
    const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(Math.max(scrollY / scrollable, 0), 1);
  };

  const tick = (now) => {
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.1);
    lastTime = now;

    if (!nav.isDrawerOpen()) {
      if (lenis) {
        lenis.raf(now);
      }

      // Batch DOM reads before DOM writes
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const rawStoryProgress = computeStoryProgress(scrollY);
      const pageProgress = computePageProgress(scrollY);

      webgl.update(rawStoryProgress, dt);
      const syncedProgress = reducedMotion ? 0 : webgl.getProgress();

      chapters.update(syncedProgress);
      transitRail.update(scrollY);
      company.update(scrollY);
      contact.update(scrollY);
      nav.updateScroll({
        pageProgress,
        storyProgress: reducedMotion ? rawStoryProgress : syncedProgress,
        isVideoTopDark: webgl.isTopZoneDark ? webgl.isTopZoneDark() : false,
      });
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  window.addEventListener(
    'pagehide',
    () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      document.removeEventListener('click', onAnchorClick);
      lenis?.destroy();
      chapters.dispose();
      transitRail.dispose();
      fleet.dispose();
      company.dispose();
      faq.dispose();
      contact.dispose();
      nav.dispose();
      webgl.dispose();
    },
    { once: true }
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
