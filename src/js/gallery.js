const GALLERY_ITEMS = [
  {
    file: 'gruppo-sinistra.webp',
    alt: {
      it: 'Flotta mezzi AXA Trasporti & Logistica schierata in piazzale',
      en: 'AXA Trasporti & Logistica fleet lined up in the yard',
    },
  },
  {
    file: 'gruppo-destra.webp',
    alt: {
      it: 'Veicoli commerciali della flotta AXA Trasporti in formazione',
      en: 'AXA Trasporti commercial fleet vehicles in formation',
    },
  },
  {
    file: 'centinato-blu.webp',
    alt: {
      it: 'Furgone centinato della flotta AXA Trasporti',
      en: 'AXA Trasporti curtainsider van',
    },
  },
  {
    file: 'lato-centinato.webp',
    alt: {
      it: 'Vista laterale di furgone centinato AXA Trasporti',
      en: 'Side view of AXA Trasporti curtainsider van',
    },
  },
  {
    file: 'fiat.webp',
    alt: {
      it: 'Furgone della flotta AXA Trasporti in sosta operativa',
      en: 'AXA Trasporti fleet van parked at operations base',
    },
  },
  {
    file: 'lato-fiat.webp',
    alt: {
      it: 'Profilo laterale di furgone AXA Trasporti',
      en: 'Side profile of AXA Trasporti van',
    },
  },
  {
    file: 'lato-benz.webp',
    alt: {
      it: 'Vista laterale di veicolo commerciale AXA Trasporti',
      en: 'Side view of AXA Trasporti commercial van',
    },
  },
  {
    file: 'renault.webp',
    alt: {
      it: 'Furgone operativo AXA Trasporti pronto per la partenza',
      en: 'AXA Trasporti operational van ready for dispatch',
    },
  },
  {
    file: 'standard-pego.webp',
    alt: {
      it: 'Furgone furgonato standard AXA Trasporti',
      en: 'AXA Trasporti standard box van',
    },
  },
  {
    file: 'wolk.webp',
    alt: {
      it: 'Mezzo della flotta AXA Trasporti sul campo',
      en: 'AXA Trasporti fleet vehicle in the field',
    },
  },
];

const COPY = {
  it: {
    openPrefix: 'Apri immagine',
    closeLabel: 'Chiudi immagine',
    dialogLabel: 'Visualizzazione immagine galleria',
  },
  en: {
    openPrefix: 'Open image',
    closeLabel: 'Close image',
    dialogLabel: 'Gallery image viewer',
  },
};

const DESKTOP_BREAKPOINT = 1024;
const SCROLL_LOCK_KEYS = new Set([
  ' ',
  'Spacebar',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function resolveGallerySrc(file) {
  const base = import.meta.env?.BASE_URL || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}assets/gallery/${file}`;
}

function createCloseSvg() {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'square');
  svg.setAttribute('aria-hidden', 'true');

  const lineA = document.createElementNS(svgNS, 'line');
  lineA.setAttribute('x1', '5');
  lineA.setAttribute('y1', '5');
  lineA.setAttribute('x2', '19');
  lineA.setAttribute('y2', '19');

  const lineB = document.createElementNS(svgNS, 'line');
  lineB.setAttribute('x1', '19');
  lineB.setAttribute('y1', '5');
  lineB.setAttribute('x2', '5');
  lineB.setAttribute('y2', '19');

  svg.appendChild(lineA);
  svg.appendChild(lineB);
  return svg;
}

export function initGallery({ reducedMotion = false, lenis = null } = {}) {
  const section = document.getElementById('galleria') || document.getElementById('gallery');
  if (!section) {
    return { isLightboxOpen: () => false, dispose: () => {} };
  }

  const lang = document.documentElement.lang === 'en' ? 'en' : 'it';
  const copy = COPY[lang];

  const region = section.querySelector('[data-gallery-region]');
  const track = section.querySelector('[data-gallery-track]');
  const prevBtn = section.querySelector('[data-gallery-prev]');
  const nextBtn = section.querySelector('[data-gallery-next]');

  if (!track) {
    return { isLightboxOpen: () => false, dispose: () => {} };
  }

  // Build 4:3 slides with separate outer perspective frame and inner hover-scale image (DOM APIs only)
  const slideNodes = [];
  const fragment = document.createDocumentFragment();

  GALLERY_ITEMS.forEach((item, index) => {
    const src = resolveGallerySrc(item.file);
    const altText = item.alt[lang];

    const slide = document.createElement('div');
    slide.className = 'gallery-slide';

    const frame = document.createElement('div');
    frame.className = 'gallery-slide-frame';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gallery-slide-btn';
    btn.dataset.galleryIndex = String(index);
    btn.setAttribute('aria-label', `${copy.openPrefix}: ${altText}`);

    const img = document.createElement('img');
    img.src = src;
    img.alt = altText;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 1600;
    img.height = 1200;
    img.className = 'gallery-slide-img';

    btn.appendChild(img);
    frame.appendChild(btn);
    slide.appendChild(frame);
    fragment.appendChild(slide);

    slideNodes.push({ slide, frame, lastT: -1 });
  });

  track.appendChild(fragment);

  // Build fullscreen lightbox dialog outside section flow on document.body
  const lightbox = document.createElement('div');
  lightbox.className = 'gallery-lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', copy.dialogLabel);
  lightbox.setAttribute('aria-hidden', 'true');
  lightbox.setAttribute('hidden', '');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'gallery-lightbox-close';
  closeBtn.setAttribute('aria-label', copy.closeLabel);
  closeBtn.appendChild(createCloseSvg());

  const lightboxImg = document.createElement('img');
  lightboxImg.className = 'gallery-lightbox-img';
  lightboxImg.alt = '';
  lightboxImg.decoding = 'async';

  lightbox.appendChild(closeBtn);
  lightbox.appendChild(lightboxImg);
  document.body.appendChild(lightbox);

  const layout = {
    isDesktop: window.innerWidth >= DESKTOP_BREAKPOINT,
    maxScroll: 0,
    stepDistance: 400,
    leftBound: 0,
    rightBound: 400,
    slides: slideNodes.map(() => ({ left: 0, width: 0 })),
  };

  let lightboxOpen = false;
  let activeIndex = 0;
  let lastTriggerEl = null;
  let closeTimer = 0;
  let resizeTimer = 0;
  let scrollRafId = 0;

  const measureLayout = () => {
    const styles = window.getComputedStyle(track);
    const gutterLeft = Number.parseFloat(styles.paddingLeft || '0') || 0;
    const gap = Number.parseFloat(styles.columnGap || styles.gap || '16') || 16;

    layout.isDesktop = window.innerWidth >= DESKTOP_BREAKPOINT;
    layout.maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);

    let firstWidth = 0;
    for (let i = 0; i < slideNodes.length; i += 1) {
      const s = slideNodes[i].slide;
      const left = s.offsetLeft;
      const width = s.offsetWidth;
      layout.slides[i].left = left;
      layout.slides[i].width = width;
      if (i === 0) firstWidth = width;
    }

    layout.stepDistance = (firstWidth || track.clientWidth * 0.42) + gap;
    // Desktop: central 2-up window [flankPad, flankPad + step]; Mobile: 1-up active [gutterLeft, gutterLeft]
    layout.leftBound = gutterLeft;
    layout.rightBound = layout.isDesktop ? gutterLeft + layout.stepDistance : gutterLeft;
  };

  const syncArrowState = (scrollLeft) => {
    if (!prevBtn || !nextBtn) return;
    prevBtn.disabled = scrollLeft <= 4;
    nextBtn.disabled = scrollLeft >= layout.maxScroll - 4;
  };

  const renderTrackFrame = () => {
    scrollRafId = 0;
    const scrollLeft = track.scrollLeft;
    syncArrowState(scrollLeft);

    if (reducedMotion) {
      for (let i = 0; i < slideNodes.length; i += 1) {
        const node = slideNodes[i];
        if (node.lastSignedT !== 0) {
          node.lastSignedT = 0;
          node.frame.style.transform = '';
          node.frame.style.opacity = '';
          node.frame.style.transformOrigin = '';
        }
      }
      return;
    }

    const perspectivePx = layout.isDesktop ? 1000 : 1100;
    const maxAngle = layout.isDesktop ? 24 : 18;
    const maxTranslateX = layout.isDesktop ? 6 : 0;
    const minScale = layout.isDesktop ? 0.84 : 0.93;
    const minOpacity = layout.isDesktop ? 0.88 : 0.78;
    const span = Math.max(1, layout.stepDistance);

    for (let i = 0; i < slideNodes.length; i += 1) {
      const node = slideNodes[i];
      const screenLeft = layout.slides[i].left - scrollLeft;

      let signedT = 0;
      let origin = 'left center';

      if (layout.isDesktop && screenLeft < layout.leftBound - 2) {
        signedT = -clamp((layout.leftBound - screenLeft) / span, 0, 1);
        origin = 'right center';
      } else if (screenLeft > layout.rightBound + 2) {
        signedT = clamp((screenLeft - layout.rightBound) / span, 0, 1);
        origin = 'left center';
      }

      if (node.lastOrigin !== origin) {
        node.lastOrigin = origin;
        node.frame.style.transformOrigin = origin;
      }

      if (node.lastSignedT === undefined || Math.abs(signedT - node.lastSignedT) >= 0.002) {
        node.lastSignedT = signedT;
        const mag = Math.abs(signedT);
        if (mag <= 0.001) {
          node.frame.style.transform = `perspective(${perspectivePx}px) rotateY(0deg) translateX(0px) scale(1)`;
          node.frame.style.opacity = '1';
        } else {
          const angle = signedT * maxAngle;
          const shiftX = -signedT * maxTranslateX;
          const scale = 1 - mag * (1 - minScale);
          const opacity = 1 - mag * (1 - minOpacity);
          node.frame.style.transform = `perspective(${perspectivePx}px) rotateY(${angle.toFixed(2)}deg) translateX(${shiftX.toFixed(2)}px) scale(${scale.toFixed(4)})`;
          node.frame.style.opacity = opacity.toFixed(3);
        }
      }
    }
  };

  const scheduleRender = () => {
    if (scrollRafId) return;
    scrollRafId = window.requestAnimationFrame(renderTrackFrame);
  };

  const stepTrack = (direction) => {
    track.scrollBy({
      left: direction * layout.stepDistance,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const onPrevClick = () => stepTrack(-1);
  const onNextClick = () => stepTrack(1);

  const onRegionKeydown = (event) => {
    if (lightboxOpen) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepTrack(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepTrack(1);
    }
  };

  const setLightboxImage = (index) => {
    const normalized = (index + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    activeIndex = normalized;
    const item = GALLERY_ITEMS[normalized];
    lightboxImg.src = resolveGallerySrc(item.file);
    lightboxImg.alt = item.alt[lang];
  };

  const blockScrollInput = (event) => {
    if (!lightboxOpen) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const onWindowKeydown = (event) => {
    if (!lightboxOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setLightboxImage(activeIndex - 1);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setLightboxImage(activeIndex + 1);
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      closeBtn.focus();
      return;
    }

    if (SCROLL_LOCK_KEYS.has(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const lockScroll = () => {
    lenis?.stop();
    document.documentElement.classList.add('gallery-scroll-locked');
    document.body.classList.add('gallery-scroll-locked');
    document.addEventListener('wheel', blockScrollInput, { passive: false, capture: true });
    document.addEventListener('touchmove', blockScrollInput, { passive: false, capture: true });
    window.addEventListener('keydown', onWindowKeydown, { capture: true });
  };

  const unlockScroll = () => {
    document.removeEventListener('wheel', blockScrollInput, { capture: true });
    document.removeEventListener('touchmove', blockScrollInput, { capture: true });
    window.removeEventListener('keydown', onWindowKeydown, { capture: true });
    document.documentElement.classList.remove('gallery-scroll-locked');
    document.body.classList.remove('gallery-scroll-locked');
    lenis?.start();
  };

  function openLightbox(index, triggerEl) {
    if (lightboxOpen) return;
    window.clearTimeout(closeTimer);
    lightboxOpen = true;
    lastTriggerEl = triggerEl || document.activeElement;

    setLightboxImage(index);
    lightbox.removeAttribute('hidden');
    lightbox.setAttribute('aria-hidden', 'false');
    lockScroll();

    if (reducedMotion) {
      lightbox.classList.add('is-open');
      closeBtn.focus();
    } else {
      window.requestAnimationFrame(() => {
        lightbox.classList.add('is-open');
        closeBtn.focus();
      });
    }
  }

  function closeLightbox() {
    if (!lightboxOpen) return;
    lightboxOpen = false;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    unlockScroll();

    const finishClose = () => {
      if (lightboxOpen) return;
      lightbox.setAttribute('hidden', '');
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
      lastTriggerEl = null;
    };

    if (reducedMotion) {
      finishClose();
    } else {
      closeTimer = window.setTimeout(finishClose, 240);
    }
  }

  const onTrackClick = (event) => {
    const btn = event.target.closest('[data-gallery-index]');
    if (!btn || !track.contains(btn)) return;
    const index = Number.parseInt(btn.dataset.galleryIndex || '0', 10);
    if (Number.isNaN(index)) return;
    openLightbox(index, btn);
  };

  const onLightboxClick = (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  };

  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      measureLayout();
      renderTrackFrame();
    }, 120);
  };

  const resizeObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          measureLayout();
          renderTrackFrame();
        })
      : null;

  resizeObserver?.observe(track);
  prevBtn?.addEventListener('click', onPrevClick);
  nextBtn?.addEventListener('click', onNextClick);
  region?.addEventListener('keydown', onRegionKeydown);
  track.addEventListener('click', onTrackClick);
  track.addEventListener('scroll', scheduleRender, { passive: true });
  closeBtn.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', onLightboxClick);
  window.addEventListener('resize', onResize, { passive: true });

  measureLayout();
  renderTrackFrame();

  return {
    isLightboxOpen: () => lightboxOpen,
    dispose() {
      window.clearTimeout(closeTimer);
      window.clearTimeout(resizeTimer);
      if (scrollRafId) {
        window.cancelAnimationFrame(scrollRafId);
        scrollRafId = 0;
      }
      if (lightboxOpen) {
        lightboxOpen = false;
        unlockScroll();
      }
      resizeObserver?.disconnect();
      prevBtn?.removeEventListener('click', onPrevClick);
      nextBtn?.removeEventListener('click', onNextClick);
      region?.removeEventListener('keydown', onRegionKeydown);
      track.removeEventListener('click', onTrackClick);
      track.removeEventListener('scroll', scheduleRender);
      closeBtn.removeEventListener('click', closeLightbox);
      lightbox.removeEventListener('click', onLightboxClick);
      window.removeEventListener('resize', onResize);
      lightbox.remove();
    },
  };
}
