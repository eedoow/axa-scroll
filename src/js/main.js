import '../css/main.css';
import Lenis from 'lenis';
import { initWebGLSequence } from './webgl-sequence.js';
import { initChapters } from './animations.js';
import { initTransitRail } from './transit-rail.js';
import { initFleet } from './fleet.js';
import { initCompany } from './company.js';
import { initFaq } from './faq.js';
import { initGallery } from './gallery.js';
import { initNavigation } from './nav.js';
import { initContact } from './contact.js';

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
  const gallery = initGallery({ reducedMotion, lenis });
  const nav = initNavigation({ reducedMotion, lenis });
  const contact = initContact({ reducedMotion });

  let rafId = 0;
  let lastTime = performance.now();

  const computeStoryProgress = (scrollY) => {
    if (!storyTrack) return 0;
    const rect = storyTrack.getBoundingClientRect();
    const headerOffset = siteHeader?.offsetHeight || 64;
    const stageHeight = window.innerHeight - headerOffset;
    const scrollable = storyTrack.offsetHeight - stageHeight;
    if (scrollable <= 1) {
      return scrollY > window.innerHeight * 0.24 ? 0.5 : 0;
    }
    return Math.min(Math.max((headerOffset - rect.top) / scrollable, 0), 1);
  };

  const tick = (now) => {
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.1);
    lastTime = now;

    if (!nav.isDrawerOpen() && !gallery.isLightboxOpen()) {
      if (lenis) {
        lenis.raf(now);
      }

      // Batch DOM reads before DOM writes
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const rawStoryProgress = computeStoryProgress(scrollY);

      webgl.update(rawStoryProgress, dt);
      const syncedProgress = reducedMotion ? 0 : webgl.getProgress();

      chapters.update(syncedProgress);
      transitRail.update(scrollY);
      company.update(scrollY);
      contact.update(scrollY);
      nav.updateScroll({ scrollY });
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
      lenis?.destroy();
      chapters.dispose();
      transitRail.dispose();
      fleet.dispose();
      company.dispose();
      faq.dispose();
      gallery.dispose();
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
