import '../css/main.css';
import Lenis from 'lenis';
import { initHero } from './hero.js';
import { initTransitRail } from './transit-rail.js';
import { initFleet } from './fleet.js';
import { initCompany } from './company.js';
import { initFaq } from './faq.js';
import { initGallery } from './gallery.js';
import { initNavigation } from './nav.js';
import { initContact } from './contact.js';

function bootstrap() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  const lenis =
    hasFinePointer && !reducedMotion
      ? new Lenis({
          lerp: 0.085,
          smoothWheel: true,
          wheelMultiplier: 0.9,
          touchMultiplier: 1.15,
        })
      : null;

  const hero = initHero({ reducedMotion, lenis });
  const transitRail = initTransitRail({ reducedMotion, lenis });
  const fleet = initFleet({ reducedMotion, lenis });
  const company = initCompany({ reducedMotion });
  const faq = initFaq();
  const gallery = initGallery({ reducedMotion, lenis });
  const nav = initNavigation({ reducedMotion, lenis });
  const contact = initContact({ reducedMotion });

  let rafId = 0;
  let scrollRafId = 0;
  let lastUpdatedScrollY = -1;

  const syncScrollSections = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    if (scrollY === lastUpdatedScrollY) return;
    lastUpdatedScrollY = scrollY;

    transitRail.update(scrollY);
    company.update(scrollY);
    contact.update(scrollY);
    nav.updateScroll({ scrollY });
  };

  syncScrollSections();

  const onNativeScroll = () => {
    if (scrollRafId || nav.isDrawerOpen() || gallery.isLightboxOpen()) return;
    scrollRafId = window.requestAnimationFrame(() => {
      scrollRafId = 0;
      syncScrollSections();
    });
  };

  if (lenis) {
    const tick = (now) => {
      if (!nav.isDrawerOpen() && !gallery.isLightboxOpen()) {
        lenis.raf(now);
        syncScrollSections();
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
  } else {
    window.addEventListener('scroll', onNativeScroll, { passive: true });
  }

  window.addEventListener(
    'pagehide',
    () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (scrollRafId) {
        window.cancelAnimationFrame(scrollRafId);
        scrollRafId = 0;
      }
      window.removeEventListener('scroll', onNativeScroll);
      lenis?.destroy();
      transitRail.dispose();
      fleet.dispose();
      company.dispose();
      faq.dispose();
      gallery.dispose();
      contact.dispose();
      nav.dispose();
      hero.dispose();
    },
    { once: true }
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
