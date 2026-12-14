const MOBILE_BREAKPOINT = 768;
const FRAME_VERSION = '';

function resolveBaseUrl() {
  const base = import.meta.env?.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

export const HERO_FRAME_SETS = {
  desktop: {
    basePath: `${resolveBaseUrl()}frames/desktop/`,
    count: 72,
    prefix: 'frame_',
    ext: '.webp',
    padLength: 3,
    startIndex: 1,
  },
  mobile: {
    basePath: `${resolveBaseUrl()}frames/mobile/`,
    count: 72,
    prefix: 'frame_',
    ext: '.webp',
    padLength: 3,
    startIndex: 1,
  },
};

export const HERO_BEATS = [
  { index: 0, start: 0.0, end: 0.23, anchor: 0.0 },
  { index: 1, start: 0.28, end: 0.56, anchor: 0.38 },
  { index: 2, start: 0.64, end: 0.96, anchor: 0.72 },
];

const BEAT_PROGRESSES = [0.0, 0.28, 0.38, 0.64, 0.72];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getFrameUrl(frameSet, index) {
  const frameNumber = String(frameSet.startIndex + index).padStart(frameSet.padLength, '0');
  const query = FRAME_VERSION ? `?v=${FRAME_VERSION}` : '';
  return `${frameSet.basePath}${frameSet.prefix}${frameNumber}${frameSet.ext}${query}`;
}

export function buildLoadOrder(totalFrames, beatProgresses = BEAT_PROGRESSES) {
  const seen = new Set();
  const urgentQueue = [];
  const backgroundQueue = [];

  const pushUrgent = (idx) => {
    if (idx >= 0 && idx < totalFrames && !seen.has(idx)) {
      seen.add(idx);
      urgentQueue.push(idx);
    }
  };

  const pushBackground = (idx) => {
    if (idx >= 0 && idx < totalFrames && !seen.has(idx)) {
      seen.add(idx);
      backgroundQueue.push(idx);
    }
  };

  // Tier 0: LCP frame
  pushUrgent(0);

  // Tier 1: Beat anchors + final frame
  for (let i = 0; i < beatProgresses.length; i += 1) {
    pushUrgent(Math.round(clamp(beatProgresses[i], 0, 1) * (totalFrames - 1)));
  }
  pushUrgent(totalFrames - 1);

  // Tier 2 Pass A: i % 4 === 0
  for (let i = 0; i < totalFrames; i += 4) {
    pushUrgent(i);
  }

  // Tier 2 Pass B: i % 4 === 2
  for (let i = 2; i < totalFrames; i += 4) {
    pushBackground(i);
  }

  // Tier 2 Pass C: i % 4 === 1
  for (let i = 1; i < totalFrames; i += 4) {
    pushBackground(i);
  }

  // Tier 2 Pass D: i % 4 === 3
  for (let i = 3; i < totalFrames; i += 4) {
    pushBackground(i);
  }

  return { urgentQueue, backgroundQueue };
}

function resolveBeatIndex(progress) {
  for (let i = 0; i < HERO_BEATS.length; i += 1) {
    const beat = HERO_BEATS[i];
    if (progress >= beat.start && progress <= beat.end) {
      return beat.index;
    }
  }
  return -1;
}

async function decodeImageFallback(blob, signal) {
  const objectUrl = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = 'async';

  try {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    img.src = objectUrl;
    if (typeof img.decode === 'function') {
      await img.decode();
    } else {
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Image fallback decode error'));
      });
    }
    return img;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function initHero({ reducedMotion = false, lenis = null } = {}) {
  const heroSection = document.getElementById('hero') || document.getElementById('story-track');
  const stageEl = heroSection?.querySelector('.hero-stage') || heroSection?.firstElementChild;
  const canvas = document.getElementById('hero-canvas');
  const underlay = document.getElementById('hero-underlay');
  const scrollCue = document.getElementById('scroll-cue');
  const headerEl = document.getElementById('site-header');
  const beatEls = heroSection ? Array.from(heroSection.querySelectorAll('[data-chapter]')) : [];

  if (!heroSection || !stageEl || !canvas) {
    return { dispose: () => {} };
  }

  const ctx =
    canvas.getContext('2d', { alpha: false, desynchronized: true }) ||
    canvas.getContext('2d', { alpha: false });

  if (!ctx) {
    return { dispose: () => {} };
  }

  const prefersReducedMotion =
    Boolean(reducedMotion) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beatControls = beatEls.map((el) => Array.from(el.querySelectorAll('a, button')));

  let isMobile = window.innerWidth < MOBILE_BREAKPOINT;
  let activeKey = isMobile ? 'mobile' : 'desktop';
  let activeSet = HERO_FRAME_SETS[activeKey];
  let totalFrames = activeSet.count;
  let frames = new Array(totalFrames).fill(null);
  let status = new Uint8Array(totalFrames);

  let abortController = null;
  let loadGeneration = 0;
  let idleKind = null;
  let idleHandle = 0;
  let resizeTimer = 0;
  let disposed = false;

  let isHeroInView = true;
  let canvasRevealed = false;
  let currentBeatIndex = 0;

  let lastWindowWidth = window.innerWidth;
  let heroTop = 0;
  let heroScrollDistance = 1;
  let canvasW = 0;
  let canvasH = 0;
  let cueStartY = isMobile ? 20 : 24;
  let cueTravel = 0;
  let lastCueY = -1;
  let lastAriaValue = -1;
  let activePointerId = null;
  let dragStartY = 0;
  let dragStartProgress = 0;
  let isDragging = false;
  let suppressNextClick = false;
  let suppressClickTimer = 0;
  let sourceImgW = isMobile ? 720 : 1280;
  let sourceImgH = isMobile ? 1280 : 720;

  const coverRect = { sx: 0, sy: 0, sw: 0, sh: 0, dx: 0, dy: 0, dw: 0, dh: 0 };

  let currentFrame = 0;
  let targetFrame = 0;
  let lastDrawnFrame = -1;
  let rafId = null;
  let lastTimestamp = 0;

  function resolveNearestFrame(targetIdx) {
    if (frames[targetIdx]) return targetIdx;
    for (let d = 1; d < totalFrames; d += 1) {
      const prev = targetIdx - d;
      if (prev >= 0 && frames[prev]) return prev;
      const next = targetIdx + d;
      if (next < totalFrames && frames[next]) return next;
    }
    return -1;
  }

  function updateCoverRect(imgW, imgH) {
    const cw = canvas.width;
    const ch = canvas.height;
    if (!cw || !ch || !imgW || !imgH) return;

    sourceImgW = imgW;
    sourceImgH = imgH;

    const canvasAspect = cw / ch;
    const imgAspect = imgW / imgH;

    if (canvasAspect > imgAspect) {
      coverRect.sw = imgW;
      coverRect.sh = imgW / canvasAspect;
      coverRect.sx = 0;
      coverRect.sy = (imgH - coverRect.sh) * 0.5;
    } else {
      coverRect.sw = imgH * canvasAspect;
      coverRect.sh = imgH;
      coverRect.sx = (imgW - coverRect.sw) * 0.5;
      coverRect.sy = 0;
    }

    coverRect.dx = 0;
    coverRect.dy = 0;
    coverRect.dw = cw;
    coverRect.dh = ch;
  }

  function syncCanvasResolution() {
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = Math.max(1, Math.round(canvasW * dpr));
    const targetH = Math.max(1, Math.round(canvasH * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      lastDrawnFrame = -1;
    }

    updateCoverRect(sourceImgW, sourceImgH);
  }

  function measureGeometry() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const rect = heroSection.getBoundingClientRect();
    const headerHeight = headerEl ? headerEl.offsetHeight : 64;

    heroTop = rect.top + scrollY - headerHeight;
    heroScrollDistance = Math.max(1, heroSection.offsetHeight - stageEl.offsetHeight);
    canvasW = stageEl.clientWidth || window.innerWidth;
    canvasH = stageEl.clientHeight || window.innerHeight;

    const cueHeight = isMobile ? 132 : 156;
    const cueMargin = isMobile ? 20 : 24;
    cueStartY = cueMargin;
    cueTravel = Math.max(0, canvasH - cueHeight - cueMargin * 2);
    lastCueY = -1;

    syncCanvasResolution();
    if (!isDragging) {
      syncCuePosition(totalFrames > 1 ? currentFrame / (totalFrames - 1) : 0);
    }
  }

  function setBeatVisibility(nextBeatIndex) {
    if (nextBeatIndex === currentBeatIndex) return;
    currentBeatIndex = nextBeatIndex;
    stageEl.dataset.activeBeat = String(nextBeatIndex);

    for (let i = 0; i < beatEls.length; i += 1) {
      const el = beatEls[i];
      const active = i === nextBeatIndex;
      el.dataset.active = active ? 'true' : 'false';
      el.setAttribute('aria-hidden', active ? 'false' : 'true');

      const ctrls = beatControls[i];
      for (let j = 0; j < ctrls.length; j += 1) {
        const ctrl = ctrls[j];
        ctrl.classList.toggle('pointer-events-auto', active);
        ctrl.classList.toggle('pointer-events-none', !active);
        if (active) {
          ctrl.removeAttribute('tabindex');
        } else {
          ctrl.setAttribute('tabindex', '-1');
        }
      }
    }
  }

  function cancelIdleTask() {
    if (!idleHandle) return;
    if (idleKind === 'ric' && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleHandle);
    } else {
      window.clearTimeout(idleHandle);
    }
    idleKind = null;
    idleHandle = 0;
  }

  function scheduleIdleTask(cb) {
    cancelIdleTask();
    if (typeof window.requestIdleCallback === 'function') {
      idleKind = 'ric';
      idleHandle = window.requestIdleCallback(cb, { timeout: 1500 });
    } else {
      idleKind = 'timeout';
      idleHandle = window.setTimeout(cb, 120);
    }
  }

  function releaseFrames() {
    loadGeneration += 1;
    cancelIdleTask();

    if (abortController) {
      abortController.abort();
      abortController = null;
    }

    for (let i = 0; i < frames.length; i += 1) {
      const bmp = frames[i];
      if (bmp && typeof bmp.close === 'function') {
        bmp.close();
      }
      frames[i] = null;
      if (i < status.length) {
        status[i] = 0;
      }
    }

    lastDrawnFrame = -1;
  }

  function drawFrameIndex(idx) {
    const bmp = frames[idx];
    if (!bmp) return false;

    ctx.drawImage(
      bmp,
      coverRect.sx,
      coverRect.sy,
      coverRect.sw,
      coverRect.sh,
      coverRect.dx,
      coverRect.dy,
      coverRect.dw,
      coverRect.dh
    );
    lastDrawnFrame = idx;

    if (!canvasRevealed) {
      canvasRevealed = true;
      canvas.classList.add('is-ready');
      underlay?.classList.add('is-hidden');
    }
    return true;
  }

  function tick(timestamp) {
    if (disposed || !isHeroInView) {
      rafId = null;
      lastTimestamp = 0;
      return;
    }

    if (lastTimestamp === 0) {
      lastTimestamp = timestamp - 16.667;
    }

    const dt = Math.min(Math.max(timestamp - lastTimestamp, 0), 50);
    lastTimestamp = timestamp;

    const factor = prefersReducedMotion ? 1 : 1 - Math.pow(1 - 0.16, dt / 16.667);
    currentFrame += (targetFrame - currentFrame) * factor;
    if (Math.abs(targetFrame - currentFrame) < 0.04) {
      currentFrame = targetFrame;
    }

    const targetIdx = clamp(Math.round(currentFrame), 0, totalFrames - 1);
    const resolved = resolveNearestFrame(targetIdx);

    if (resolved !== -1 && resolved !== lastDrawnFrame) {
      drawFrameIndex(resolved);
    }

    if (!isDragging) {
      syncCuePosition(totalFrames > 1 ? currentFrame / (totalFrames - 1) : 0);
    }

    if (currentFrame === targetFrame) {
      rafId = null;
      lastTimestamp = 0;
      return;
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function wakeLoop() {
    if (disposed || !isHeroInView || rafId !== null) return;
    rafId = window.requestAnimationFrame(tick);
  }

  function syncCuePosition(progress) {
    if (!scrollCue || prefersReducedMotion) return;
    const clamped = clamp(progress, 0, 1);
    const y = cueStartY + clamped * cueTravel;
    if (lastCueY < 0 || Math.abs(y - lastCueY) >= 0.25) {
      lastCueY = y;
      scrollCue.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    }
    const pct = Math.round(clamped * 100);
    if (pct !== lastAriaValue) {
      lastAriaValue = pct;
      scrollCue.setAttribute('aria-valuenow', String(pct));
    }
  }

  function scrubToProgress(progress) {
    const clamped = clamp(progress, 0, 1);
    const targetScrollY = Math.round(heroTop + clamped * heroScrollDistance);

    if (lenis) {
      lenis.scrollTo(targetScrollY, { immediate: true });
    } else {
      window.scrollTo({ top: targetScrollY, behavior: 'auto' });
    }

    targetFrame = clamped * (totalFrames - 1);
    setBeatVisibility(resolveBeatIndex(clamped));
    syncCuePosition(clamped);
    if (isHeroInView) {
      wakeLoop();
    }
  }

  function syncFromScroll() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const progress = prefersReducedMotion
      ? 0
      : clamp((scrollY - heroTop) / heroScrollDistance, 0, 1);

    targetFrame = progress * (totalFrames - 1);

    if (lastCueY < 0) {
      syncCuePosition(progress);
    }

    const nextBeatIndex = prefersReducedMotion ? 0 : resolveBeatIndex(progress);
    setBeatVisibility(nextBeatIndex);
  }

  function onScrollCuePointerDown(event) {
    if (disposed || prefersReducedMotion || !scrollCue) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    activePointerId = event.pointerId;
    dragStartY = event.clientY;
    dragStartProgress = clamp((scrollY - heroTop) / heroScrollDistance, 0, 1);
    isDragging = false;
    suppressNextClick = false;
    window.clearTimeout(suppressClickTimer);

    try {
      scrollCue.setPointerCapture?.(event.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointers
    }
  }

  function onScrollCuePointerMove(event) {
    if (disposed || prefersReducedMotion || activePointerId === null) return;
    if (event.pointerId !== activePointerId) return;

    const dy = event.clientY - dragStartY;
    if (!isDragging) {
      if (Math.abs(dy) < 5) return;
      isDragging = true;
      scrollCue?.classList.add('is-dragging');
    }

    if (event.cancelable) {
      event.preventDefault();
    }

    const travel = Math.max(1, cueTravel);
    scrubToProgress(dragStartProgress + dy / travel);
  }

  function finishScrollCueDrag(event) {
    if (activePointerId === null || event.pointerId !== activePointerId) return;

    try {
      scrollCue?.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore release errors when capture is inactive
    }

    const wasDragging = isDragging;
    activePointerId = null;
    isDragging = false;
    scrollCue?.classList.remove('is-dragging');

    if (wasDragging) {
      suppressNextClick = true;
      window.clearTimeout(suppressClickTimer);
      suppressClickTimer = window.setTimeout(() => {
        suppressNextClick = false;
      }, 120);
    }
  }

  function onScrollCueKeydown(event) {
    if (disposed || prefersReducedMotion) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const progress = clamp((scrollY - heroTop) / heroScrollDistance, 0, 1);

    if (event.key === 'ArrowDown' || event.key === 'PageDown') {
      event.preventDefault();
      scrubToProgress(progress + 0.12);
    } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault();
      scrubToProgress(progress - 0.12);
    } else if (event.key === 'Home') {
      event.preventDefault();
      scrubToProgress(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      scrubToProgress(1);
    }
  }

  function onScrollCueClick() {
    if (suppressNextClick) {
      suppressNextClick = false;
      window.clearTimeout(suppressClickTimer);
      return;
    }
    if (disposed || prefersReducedMotion) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const progress = clamp((scrollY - heroTop) / heroScrollDistance, 0, 1);

    let targetY = null;
    for (let i = 1; i < HERO_BEATS.length; i += 1) {
      if (progress < HERO_BEATS[i].start - 0.04) {
        targetY = Math.round(heroTop + HERO_BEATS[i].anchor * heroScrollDistance);
        break;
      }
    }

    if (targetY === null) {
      const nextSection = document.getElementById('tempi') || document.getElementById('transit');
      if (nextSection) {
        const headerHeight = headerEl ? headerEl.offsetHeight : 64;
        targetY = Math.round(nextSection.getBoundingClientRect().top + scrollY - headerHeight);
      } else {
        targetY = Math.round(heroTop + heroScrollDistance);
      }
    }

    if (lenis) {
      lenis.scrollTo(targetY, { duration: 0.75 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }

  function onScroll() {
    if (disposed || document.documentElement.classList.contains('drawer-scroll-locked')) return;
    syncFromScroll();
    if (isHeroInView) {
      wakeLoop();
    }
  }

  async function fetchAndDecodeFrame(idx, setCfg, gen, signal, highPriority = false) {
    if (disposed || signal.aborted || gen !== loadGeneration || status[idx] !== 0) {
      return;
    }

    status[idx] = 1;
    const url = getFrameUrl(setCfg, idx);

    try {
      const fetchOpts = highPriority ? { signal, priority: 'high' } : { signal };
      const res = await fetch(url, fetchOpts);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const blob = await res.blob();
      if (disposed || signal.aborted || gen !== loadGeneration) return;

      let bitmap;
      if (typeof createImageBitmap === 'function') {
        if (isMobile) {
          const maxMobileDecodeWidth = Math.min(Math.round(window.innerWidth * 1.5), 640);
          try {
            bitmap = await createImageBitmap(blob, {
              resizeWidth: maxMobileDecodeWidth,
              resizeQuality: 'medium',
            });
          } catch {
            bitmap = await createImageBitmap(blob);
          }
        } else {
          bitmap = await createImageBitmap(blob);
        }
      } else {
        bitmap = await decodeImageFallback(blob, signal);
      }

      if (disposed || signal.aborted || gen !== loadGeneration) {
        if (bitmap && typeof bitmap.close === 'function') {
          bitmap.close();
        }
        return;
      }

      frames[idx] = bitmap;
      status[idx] = 2;

      if (idx === 0) {
        updateCoverRect(bitmap.width || sourceImgW, bitmap.height || sourceImgH);
        const targetIdx = clamp(Math.round(currentFrame), 0, totalFrames - 1);
        if (lastDrawnFrame === -1 && targetIdx === 0) {
          drawFrameIndex(0);
        } else if (isHeroInView) {
          wakeLoop();
        }
        return;
      }

      if (isHeroInView) {
        const rounded = clamp(Math.round(currentFrame), 0, totalFrames - 1);
        if (
          lastDrawnFrame === -1 ||
          Math.abs(idx - rounded) < Math.abs(lastDrawnFrame - rounded)
        ) {
          wakeLoop();
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError' || signal.aborted || gen !== loadGeneration) {
        return;
      }
      status[idx] = 3;
    }
  }

  async function runWorkerPool(indices, maxConcurrency, setCfg, gen, signal) {
    let cursor = 0;
    const workerCount = Math.min(maxConcurrency, indices.length);
    const workers = new Array(workerCount);

    const runWorker = async () => {
      while (!disposed && !signal.aborted && gen === loadGeneration) {
        const pos = cursor;
        cursor += 1;
        if (pos >= indices.length) break;
        await fetchAndDecodeFrame(indices[pos], setCfg, gen, signal, false);
      }
    };

    for (let i = 0; i < workerCount; i += 1) {
      workers[i] = runWorker();
    }
    await Promise.all(workers);
  }

  function processBackgroundQueue(backgroundQueue, batchSize, setCfg, gen, signal) {
    let cursor = 0;

    const scheduleNextSlice = () => {
      if (disposed || signal.aborted || gen !== loadGeneration || cursor >= backgroundQueue.length) {
        return;
      }

      scheduleIdleTask(async () => {
        if (disposed || signal.aborted || gen !== loadGeneration) return;

        const slice = backgroundQueue.slice(cursor, cursor + batchSize);
        cursor += slice.length;
        if (slice.length === 0) return;

        await Promise.all(
          slice.map((idx) => fetchAndDecodeFrame(idx, setCfg, gen, signal, false))
        );

        if (!disposed && !signal.aborted && gen === loadGeneration && cursor < backgroundQueue.length) {
          scheduleNextSlice();
        }
      });
    };

    scheduleNextSlice();
  }

  async function startFramePipeline(key) {
    releaseFrames();

    activeKey = key;
    activeSet = HERO_FRAME_SETS[key];
    totalFrames = activeSet.count;
    frames = new Array(totalFrames).fill(null);
    status = new Uint8Array(totalFrames);
    sourceImgW = key === 'mobile' ? 720 : 1280;
    sourceImgH = key === 'mobile' ? 1280 : 720;
    updateCoverRect(sourceImgW, sourceImgH);

    const gen = loadGeneration;
    abortController = new AbortController();
    const { signal } = abortController;

    const { urgentQueue, backgroundQueue } = buildLoadOrder(totalFrames, BEAT_PROGRESSES);

    // Load Tier 0 (frame_001) first for instant LCP handoff
    if (urgentQueue.length > 0 && urgentQueue[0] === 0) {
      await fetchAndDecodeFrame(0, activeSet, gen, signal, true);
    }

    if (disposed || signal.aborted || gen !== loadGeneration) return;

    // Under reduced motion, render static frame 0 only
    if (prefersReducedMotion) {
      return;
    }

    const saveData = Boolean(navigator.connection?.saveData);
    const maxConcurrency = isMobile ? 4 : 6;

    if (saveData) {
      const beatOnly = urgentQueue.filter((idx) => idx !== 0 && idx % 4 !== 0);
      if (beatOnly.length > 0) {
        await runWorkerPool(beatOnly, maxConcurrency, activeSet, gen, signal);
      }
      return;
    }

    const remainingUrgent = urgentQueue[0] === 0 ? urgentQueue.slice(1) : urgentQueue;
    if (remainingUrgent.length > 0) {
      await runWorkerPool(remainingUrgent, maxConcurrency, activeSet, gen, signal);
    }

    if (disposed || signal.aborted || gen !== loadGeneration) return;

    if (backgroundQueue.length > 0) {
      processBackgroundQueue(backgroundQueue, maxConcurrency, activeSet, gen, signal);
    }
  }

  function onResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (disposed) return;

      const nextWidth = window.innerWidth;
      const nextIsMobile = nextWidth < MOBILE_BREAKPOINT;

      // Ignore iOS Safari height-only URL bar collapses/expansions on mobile
      if (nextIsMobile && isMobile && nextWidth === lastWindowWidth) {
        return;
      }

      lastWindowWidth = nextWidth;
      isMobile = nextIsMobile;

      const desiredKey = nextIsMobile ? 'mobile' : 'desktop';
      measureGeometry();
      syncFromScroll();

      if (desiredKey !== activeKey) {
        currentFrame = clamp(targetFrame, 0, HERO_FRAME_SETS[desiredKey].count - 1);
        startFramePipeline(desiredKey);
      } else {
        const resolved = resolveNearestFrame(clamp(Math.round(currentFrame), 0, totalFrames - 1));
        if (resolved !== -1) {
          drawFrameIndex(resolved);
        }
      }
    }, 150);
  }

  const intersectionObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            isHeroInView = entry.isIntersecting;
            if (!isHeroInView) {
              if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
                lastTimestamp = 0;
              }
            } else {
              syncFromScroll();
              wakeLoop();
            }
          },
          { rootMargin: '100px 0px' }
        )
      : null;

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.clearTimeout(resizeTimer);
    window.clearTimeout(suppressClickTimer);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pagehide', releaseFrames);
    scrollCue?.removeEventListener('pointerdown', onScrollCuePointerDown);
    scrollCue?.removeEventListener('pointermove', onScrollCuePointerMove);
    scrollCue?.removeEventListener('pointerup', finishScrollCueDrag);
    scrollCue?.removeEventListener('pointercancel', finishScrollCueDrag);
    scrollCue?.removeEventListener('keydown', onScrollCueKeydown);
    scrollCue?.removeEventListener('click', onScrollCueClick);
    scrollCue?.classList.remove('is-dragging');
    intersectionObserver?.disconnect();
    releaseFrames();
  }

  // Initialize beat state & geometry
  stageEl.dataset.activeBeat = '0';
  if (prefersReducedMotion && scrollCue) {
    scrollCue.setAttribute('tabindex', '-1');
    scrollCue.setAttribute('aria-hidden', 'true');
  }

  measureGeometry();
  syncFromScroll();
  currentFrame = targetFrame;
  syncCuePosition(totalFrames > 1 ? currentFrame / (totalFrames - 1) : 0);

  scrollCue?.addEventListener('pointerdown', onScrollCuePointerDown);
  scrollCue?.addEventListener('pointermove', onScrollCuePointerMove);
  scrollCue?.addEventListener('pointerup', finishScrollCueDrag);
  scrollCue?.addEventListener('pointercancel', finishScrollCueDrag);
  scrollCue?.addEventListener('keydown', onScrollCueKeydown);
  scrollCue?.addEventListener('click', onScrollCueClick);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('pagehide', releaseFrames, { once: true });
  intersectionObserver?.observe(heroSection);

  startFramePipeline(activeKey);

  return {
    dispose,
  };
}
