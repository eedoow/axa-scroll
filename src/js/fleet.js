const BASE_URL = import.meta.env.BASE_URL || '/';
const DESKTOP_BREAKPOINT = 1024;
const MIN_WEIGHT = 100;
const MAX_WEIGHT = 3500;
const WEIGHT_STEP = 100;
const CYCLE_INTERVAL_MS = 3800;
const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';
const VALID_VEHICLES = new Set(['standard', 'refrigerato', 'centinato', 'motrice']);

function assetUrl(filename) {
  const prefix = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  return `${prefix}assets/fleet/${filename}`;
}

function formatThousands(num, sep) {
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

// Per-vehicle (x%, y%) anchor coordinates across Cab (0), Cargo Body (1), Rear Axle (2)
export const VEHICLE_ANCHORS = {
  standard: [
    [19, 45],
    [58, 36],
    [72, 79],
  ],
  refrigerato: [
    [19, 45],
    [58, 36],
    [72, 79],
  ],
  centinato: [
    [19, 47],
    [58, 34],
    [72, 79],
  ],
  motrice: [
    [17, 38],
    [56, 33],
    [76, 76],
  ],
};

const VEHICLE_FILES = {
  standard: 'standard.webp',
  refrigerato: 'refrigerato.webp',
  centinato: 'centinato.webp',
  motrice: 'motrice.webp',
};

const COPY = {
  it: {
    formatWeight: (w) => (w >= MAX_WEIGHT ? '3.500+ kg' : `${formatThousands(w, '.')} kg`),
    cabPhrase: 'GPS & ZTL — Localizzazione satellitare su 8 mezzi diretti e accessi ZTL abilitati.',
    vehicles: {
      standard: {
        alt: 'Furgone chiuso standard AXA fino a 3,5 tonnellate',
        bodyPhrase: 'Cassone chiuso 3,5t — Carichi completi, parziali e collettame.',
        axlePhrase: 'Portata utile — Fino a 1.300 kg per singolo furgone.',
      },
      refrigerato: {
        alt: 'Furgone refrigerato isotermico AXA fino a 3,5 tonnellate',
        bodyPhrase: 'Cella isotermica 3,5t — Trasporto a temperatura controllata.',
        axlePhrase: 'Portata utile — Fino a 1.300 kg per singolo furgone.',
      },
      centinato: {
        alt: 'Furgone centinato AXA con telo apribile fino a 3,5 tonnellate',
        bodyPhrase: 'Telo apribile 3,5t — Carico laterale e dall’alto agevolato.',
        axlePhrase: 'Portata utile — Fino a 1.000 kg per singolo furgone.',
      },
      motrice: {
        alt: 'Motrice AXA per grandi volumi e carichi pesanti',
        bodyPhrase: 'Motrice / Bilico — Gestione diretta per grandi volumi e carichi pesanti.',
        axlePhrase: 'Portata estesa — Soluzioni dedicate oltre 1.300 kg.',
      },
    },
    badges: {
      standard: ['1× FURGONE STANDARD', '2× FURGONI · O MOTRICE', '3× FURGONI · O MOTRICE / BILICO'],
      refrigerato: ['1× FURGONE REFRIGERATO', '2× FURGONI · O MOTRICE', '3× FURGONI · O MOTRICE / BILICO'],
      centinato: ['1× FURGONE CENTINATO', '2× CENTINATI · O MOTRICE', '3× CENTINATI · O MOTRICE / BILICO'],
      motrice: 'MOTRICE / BILICO DEDICATO',
    },
  },
  en: {
    formatWeight: (w) => (w >= MAX_WEIGHT ? '3,500+ kg' : `${formatThousands(w, ',')} kg`),
    cabPhrase: 'GPS & ZTL — Live satellite tracking across 8 direct vehicles and enabled ZTL access.',
    vehicles: {
      standard: {
        alt: 'AXA standard closed box van up to 3.5 tonnes',
        bodyPhrase: '3.5t closed box — Full loads, part loads, and groupage.',
        axlePhrase: 'Useful payload — Up to 1,300 kg per van.',
      },
      refrigerato: {
        alt: 'AXA refrigerated insulated box van up to 3.5 tonnes',
        bodyPhrase: '3.5t insulated box — Temperature-controlled transport.',
        axlePhrase: 'Useful payload — Up to 1,300 kg per van.',
      },
      centinato: {
        alt: 'AXA curtainsider van with tarpaulin sides up to 3.5 tonnes',
        bodyPhrase: '3.5t curtainsider — Side and top loading access.',
        axlePhrase: 'Useful payload — Up to 1,000 kg per van.',
      },
      motrice: {
        alt: 'AXA rigid truck for high-volume heavy loads',
        bodyPhrase: 'Rigid / Articulated — Direct dispatch for high-volume heavy loads.',
        axlePhrase: 'Extended payload — Dedicated solutions over 1,300 kg.',
      },
    },
    badges: {
      standard: ['1× STANDARD VAN', '2× VANS · OR RIGID TRUCK', '3× VANS · OR HEAVY TRUCK'],
      refrigerato: ['1× REFRIGERATED VAN', '2× VANS · OR RIGID TRUCK', '3× VANS · OR HEAVY TRUCK'],
      centinato: ['1× CURTAINSIDER VAN', '2× CURTAINSIDERS · OR RIGID TRUCK', '3× CURTAINSIDERS · OR HEAVY TRUCK'],
      motrice: 'DEDICATED RIGID / ARTICULATED',
    },
  },
};

export function clampWeight(rawWeight) {
  const numeric = Number(rawWeight);
  const safe = Number.isFinite(numeric) ? numeric : 1000;
  const clamped = Math.min(Math.max(safe, MIN_WEIGHT), MAX_WEIGHT);
  return Math.round(clamped / WEIGHT_STEP) * WEIGHT_STEP;
}

export function resolveDispatch(activeVehicle, rawWeight, lang = 'it') {
  const vehicle = VALID_VEHICLES.has(activeVehicle) ? activeVehicle : 'standard';
  const weight = clampWeight(rawWeight);
  const locale = COPY[lang === 'en' ? 'en' : 'it'];
  const vehicleCopy = locale.vehicles[vehicle];

  let badge;
  let serviceValue;

  if (vehicle === 'motrice') {
    badge = locale.badges.motrice;
    serviceValue = 'heavy';
  } else if (vehicle === 'centinato') {
    const tier = weight <= 1000 ? 0 : weight <= 2000 ? 1 : 2;
    badge = locale.badges.centinato[tier];
    serviceValue = 'curtainsider';
  } else {
    const tier = weight <= 1300 ? 0 : weight <= 2600 ? 1 : 2;
    badge = locale.badges[vehicle][tier];
    serviceValue = vehicle === 'refrigerato' ? 'refrigerated' : 'standard';
  }

  return {
    vehicle,
    weight,
    weightLabel: locale.formatWeight(weight),
    imageSrc: assetUrl(VEHICLE_FILES[vehicle]),
    imageAlt: vehicleCopy.alt,
    badge,
    phrases: [locale.cabPhrase, vehicleCopy.bodyPhrase, vehicleCopy.axlePhrase],
    anchors: VEHICLE_ANCHORS[vehicle],
    serviceValue,
  };
}

export function initFleet({ reducedMotion = false, lenis = null } = {}) {
  const section = document.getElementById('flotta') || document.getElementById('fleet');
  if (!section) {
    return { dispose: () => {} };
  }

  const lang = document.documentElement.lang === 'en' ? 'en' : 'it';
  const vehicleButtons = Array.from(section.querySelectorAll('[data-fleet-vehicle]'));
  const slider = section.querySelector('[data-fleet-slider]');
  const weightReadout = section.querySelector('[data-fleet-weight-readout]');
  const dispatchBadge = section.querySelector('[data-fleet-dispatch-badge]');
  const stageGroup = section.querySelector('[data-fleet-stage-group]');
  const stageCanvas = section.querySelector('[data-fleet-stage-canvas]');
  const layerA = section.querySelector('[data-fleet-layer="a"]');
  const layerB = section.querySelector('[data-fleet-layer="b"]');
  const dotEl = section.querySelector('[data-fleet-dot]');
  const dotInnerEl = section.querySelector('[data-fleet-dot-inner]');
  const specTextEl = section.querySelector('[data-fleet-spec-text]');
  const stepButtons = Array.from(section.querySelectorAll('[data-fleet-step]'));
  const bridgeBtn = section.querySelector('[data-fleet-bridge]');

  const state = {
    vehicle: 'standard',
    weight: 1000,
    stepIdx: 0,
    renderedVehicle: '',
    renderedBadge: '',
    activeLayer: layerA,
    stageWidth: 0,
    stageHeight: 0,
    inView: true,
    hoveredOrFocused: false,
    swapGeneration: 0,
  };

  let cycleTimer = 0;
  let cueTimer = 0;
  let dotAnim = null;
  let phraseAnim = null;
  let badgeAnim = null;
  let outAnim = null;
  let inAnim = null;

  const isPaused = () => reducedMotion || !state.inView || state.hoveredOrFocused;

  const measureStage = () => {
    if (!stageCanvas) return;
    state.stageWidth = stageCanvas.clientWidth;
    state.stageHeight = stageCanvas.clientHeight;
  };

  const positionDot = (animateScale = false) => {
    if (!dotEl) return;
    const anchors = VEHICLE_ANCHORS[state.vehicle] || VEHICLE_ANCHORS.standard;
    const [xPct, yPct] = anchors[state.stepIdx] || anchors[0];

    if (state.stageWidth > 0 && state.stageHeight > 0) {
      const px = ((xPct / 100) * state.stageWidth).toFixed(1);
      const py = ((yPct / 100) * state.stageHeight).toFixed(1);
      dotEl.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
    }

    if (animateScale && !reducedMotion && dotInnerEl && typeof dotInnerEl.animate === 'function') {
      dotAnim?.cancel();
      dotAnim = dotInnerEl.animate(
        [{ transform: 'scale(0.85)' }, { transform: 'scale(1)' }],
        { duration: 300, easing: EASE_OUT_EXPO, fill: 'both' }
      );
    }
  };

  const syncStepButtons = () => {
    const paused = isPaused();
    stepButtons.forEach((btn, idx) => {
      const active = idx === state.stepIdx;
      btn.dataset.active = active ? 'true' : 'false';
      btn.dataset.paused = paused ? 'true' : 'false';
      btn.dataset.static = reducedMotion ? 'true' : 'false';
      if (active) {
        btn.setAttribute('aria-current', 'step');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  };

  const restartProgressBar = () => {
    const activeBtn = stepButtons[state.stepIdx];
    const fill = activeBtn?.querySelector('.fleet-step-fill');
    if (!fill || reducedMotion) return;
    fill.style.animation = 'none';
    void fill.offsetWidth;
    fill.style.animation = '';
  };

  const updateSpecStrip = ({ animatePhrase = false, announce = false } = {}) => {
    const match = resolveDispatch(state.vehicle, state.weight, lang);
    if (specTextEl) {
      specTextEl.setAttribute('aria-live', announce ? 'polite' : 'off');
      specTextEl.textContent = match.phrases[state.stepIdx] || match.phrases[0];
      if (animatePhrase && !reducedMotion && typeof specTextEl.animate === 'function') {
        phraseAnim?.cancel();
        phraseAnim = specTextEl.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: 280, easing: EASE_OUT_EXPO, fill: 'both' }
        );
      }
    }
    syncStepButtons();
  };

  const clearCycleTimer = () => {
    if (cycleTimer) {
      window.clearInterval(cycleTimer);
      cycleTimer = 0;
    }
  };

  const startCycleTimer = () => {
    clearCycleTimer();
    if (isPaused()) return;
    cycleTimer = window.setInterval(() => {
      state.stepIdx = (state.stepIdx + 1) % 3;
      positionDot(false);
      updateSpecStrip({ animatePhrase: true, announce: false });
    }, CYCLE_INTERVAL_MS);
  };

  const swapVehicleImage = async (nextSrc, nextAlt, isInitial) => {
    const currentLayer = state.activeLayer;
    const incomingLayer = currentLayer === layerA ? layerB : layerA;
    if (!currentLayer || !incomingLayer) return;

    if (isInitial) {
      if (currentLayer.getAttribute('src') !== nextSrc) {
        currentLayer.setAttribute('src', nextSrc);
      }
      currentLayer.alt = nextAlt;
      currentLayer.style.opacity = '1';
      currentLayer.style.transform = 'translate3d(0, 0, 0) scale(1)';
      currentLayer.setAttribute('aria-hidden', 'false');
      incomingLayer.style.opacity = '0';
      incomingLayer.setAttribute('aria-hidden', 'true');
      return;
    }

    const gen = ++state.swapGeneration;
    incomingLayer.setAttribute('src', nextSrc);
    incomingLayer.alt = nextAlt;

    try {
      if (typeof incomingLayer.decode === 'function') {
        await incomingLayer.decode();
      }
    } catch {
      // Proceed cleanly if decode rejects on cached or aborted image
    }

    if (gen !== state.swapGeneration) return;

    outAnim?.cancel();
    inAnim?.cancel();

    incomingLayer.setAttribute('aria-hidden', 'false');
    currentLayer.setAttribute('aria-hidden', 'true');
    state.activeLayer = incomingLayer;

    if (reducedMotion || typeof incomingLayer.animate !== 'function') {
      incomingLayer.style.opacity = '1';
      incomingLayer.style.transform = 'translate3d(0, 0, 0) scale(1)';
      currentLayer.style.opacity = '0';
      currentLayer.style.transform = 'translate3d(0, 0, 0) scale(1)';
      return;
    }

    outAnim = currentLayer.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        { opacity: 0, transform: 'translate3d(-28px, 0, 0) scale(0.985)' },
      ],
      { duration: 340, easing: EASE_OUT_EXPO, fill: 'both' }
    );

    inAnim = incomingLayer.animate(
      [
        { opacity: 0, transform: 'translate3d(32px, 0, 0) scale(0.985)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
      ],
      { duration: 380, easing: EASE_OUT_EXPO, fill: 'both' }
    );
  };

  const render = (isInitial = false, announceSpec = false) => {
    const match = resolveDispatch(state.vehicle, state.weight, lang);
    const vehicleChanged = match.vehicle !== state.renderedVehicle;
    state.renderedVehicle = match.vehicle;

    vehicleButtons.forEach((btn) => {
      const active = btn.dataset.fleetVehicle === match.vehicle;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.dataset.active = active ? 'true' : 'false';
      btn.classList.toggle('bg-axa-bordeaux', active);
      btn.classList.toggle('text-axa-cream', active);
      btn.classList.toggle('bg-axa-white', !active);
      btn.classList.toggle('text-axa-ink', !active);
    });

    if (slider) {
      slider.value = String(match.weight);
      slider.setAttribute('aria-valuetext', match.weightLabel);
      const pct = ((match.weight - MIN_WEIGHT) / (MAX_WEIGHT - MIN_WEIGHT)) * 100;
      slider.style.setProperty('--slider-pct', `${pct.toFixed(2)}%`);
    }

    if (weightReadout) weightReadout.textContent = match.weightLabel;

    if (dispatchBadge && match.badge !== state.renderedBadge) {
      state.renderedBadge = match.badge;
      dispatchBadge.textContent = match.badge;
      if (!isInitial && !reducedMotion && typeof dispatchBadge.animate === 'function') {
        badgeAnim?.cancel();
        badgeAnim = dispatchBadge.animate(
          [
            { opacity: 0.4, transform: 'translate3d(0, 6px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: 200, easing: EASE_OUT_EXPO, fill: 'both' }
        );
      }
    }

    if (vehicleChanged) {
      swapVehicleImage(match.imageSrc, match.imageAlt, isInitial);
      positionDot(!isInitial);
      updateSpecStrip({ animatePhrase: !isInitial, announce: announceSpec });
    }
  };

  const onVehicleClick = (event) => {
    const nextVehicle = event.currentTarget.dataset.fleetVehicle;
    if (!nextVehicle || nextVehicle === state.vehicle) return;
    state.vehicle = nextVehicle;
    render(false, true);
  };

  const onSliderInput = (event) => {
    const nextWeight = Number.parseInt(event.currentTarget.value, 10);
    if (Number.isNaN(nextWeight) || nextWeight === state.weight) return;
    state.weight = clampWeight(nextWeight);
    render(false, false);
  };

  const onStepClick = (event) => {
    const idx = Number.parseInt(event.currentTarget.dataset.fleetStep, 10);
    if (Number.isNaN(idx) || idx < 0 || idx > 2) return;
    state.stepIdx = idx;
    positionDot(false);
    updateSpecStrip({ animatePhrase: true, announce: true });
    restartProgressBar();
    startCycleTimer();
  };

  const onStageEnter = () => {
    state.hoveredOrFocused = true;
    clearCycleTimer();
    syncStepButtons();
  };

  const onStageLeave = (event) => {
    if (stageGroup && event.type === 'focusout' && stageGroup.contains(event.relatedTarget)) {
      return;
    }
    state.hoveredOrFocused = false;
    syncStepButtons();
    startCycleTimer();
  };

  const onBridgeClick = () => {
    const match = resolveDispatch(state.vehicle, state.weight, lang);
    const contactsSection = document.getElementById('contatti') || document.getElementById('contacts');
    const quoteForm = document.getElementById('quote-form');
    const serviceSelect = document.getElementById('field-service');
    const weightInput = document.getElementById('adv-weight');

    if (serviceSelect instanceof HTMLSelectElement) {
      serviceSelect.value = match.serviceValue;
      serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    if (weightInput instanceof HTMLInputElement) {
      weightInput.value = String(match.weight);
      weightInput.dispatchEvent(new Event('input', { bubbles: true }));
      weightInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    if (quoteForm) {
      quoteForm.dispatchEvent(new CustomEvent('axa:open-advanced', { detail: { focus: false } }));
    }

    const isDesktop = window.innerWidth >= DESKTOP_BREAKPOINT;
    const scrollTarget = isDesktop ? contactsSection || quoteForm : quoteForm || contactsSection;
    if (scrollTarget) {
      if (lenis) {
        lenis.scrollTo(scrollTarget, { offset: isDesktop ? -64 : -16 });
      } else {
        scrollTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }

    const cueTargets = [serviceSelect, weightInput].filter((el) => el instanceof HTMLElement);
    if (cueTargets.length > 0) {
      window.clearTimeout(cueTimer);
      cueTargets.forEach((el) => el.classList.add('quote-bridge-cue'));
      cueTimer = window.setTimeout(() => {
        cueTargets.forEach((el) => el.classList.remove('quote-bridge-cue'));
      }, 1600);
    }

    if (serviceSelect instanceof HTMLElement) {
      serviceSelect.focus({ preventScroll: true });
    }
  };

  const resizeObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          measureStage();
          positionDot(false);
        })
      : null;

  const intersectionObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          ([entry]) => {
            state.inView = entry.isIntersecting;
            syncStepButtons();
            if (state.inView) {
              startCycleTimer();
            } else {
              clearCycleTimer();
            }
          },
          { threshold: 0.15 }
        )
      : null;

  if (stageCanvas) resizeObserver?.observe(stageCanvas);
  intersectionObserver?.observe(section);

  vehicleButtons.forEach((btn) => btn.addEventListener('click', onVehicleClick));
  slider?.addEventListener('input', onSliderInput);
  stepButtons.forEach((btn) => btn.addEventListener('click', onStepClick));
  stageGroup?.addEventListener('mouseenter', onStageEnter);
  stageGroup?.addEventListener('mouseleave', onStageLeave);
  stageGroup?.addEventListener('focusin', onStageEnter);
  stageGroup?.addEventListener('focusout', onStageLeave);
  bridgeBtn?.addEventListener('click', onBridgeClick);

  measureStage();
  render(true, false);
  startCycleTimer();

  return {
    dispose() {
      clearCycleTimer();
      window.clearTimeout(cueTimer);
      dotAnim?.cancel();
      phraseAnim?.cancel();
      badgeAnim?.cancel();
      outAnim?.cancel();
      inAnim?.cancel();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      vehicleButtons.forEach((btn) => btn.removeEventListener('click', onVehicleClick));
      slider?.removeEventListener('input', onSliderInput);
      stepButtons.forEach((btn) => btn.removeEventListener('click', onStepClick));
      stageGroup?.removeEventListener('mouseenter', onStageEnter);
      stageGroup?.removeEventListener('mouseleave', onStageLeave);
      stageGroup?.removeEventListener('focusin', onStageEnter);
      stageGroup?.removeEventListener('focusout', onStageLeave);
      bridgeBtn?.removeEventListener('click', onBridgeClick);
    },
  };
}
