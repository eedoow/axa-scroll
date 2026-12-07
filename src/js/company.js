const OPEN_WEEKDAYS = new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
const ROME_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Rome',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const STATUS_COPY = {
  it: {
    open: 'OPERATIVI ORA · LUN–VEN 08:00–20:00 · SAB 08:00–12:00',
    closed: 'CHIUSO ORA · RIAPERTURA LUN–SAB ALLE 08:00',
  },
  en: {
    open: 'OPERATIONAL NOW · MON–FRI 08:00–20:00 · SAT 08:00–12:00',
    closed: 'CURRENTLY CLOSED · REOPENS MON–SAT AT 08:00',
  },
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function easeOutCubic(t) {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

export function evaluateOperationalStatus(date = new Date()) {
  const parts = ROME_TIME_FORMATTER.formatToParts(date);
  let weekday = '';
  let hour = 0;
  let minute = 0;

  for (const part of parts) {
    if (part.type === 'weekday') weekday = part.value;
    else if (part.type === 'hour') hour = Number.parseInt(part.value, 10);
    else if (part.type === 'minute') minute = Number.parseInt(part.value, 10);
  }

  const minutesOfDay = hour * 60 + minute;

  if (OPEN_WEEKDAYS.has(weekday)) {
    return minutesOfDay >= 480 && minutesOfDay < 1200;
  }
  if (weekday === 'Sat') {
    return minutesOfDay >= 480 && minutesOfDay < 720;
  }
  return false;
}

export function initCompany({ reducedMotion = false } = {}) {
  const section = document.getElementById('azienda') || document.getElementById('company');
  if (!section) {
    return { measure: () => {}, update: () => {}, dispose: () => {} };
  }

  const lang = document.documentElement.lang === 'en' ? 'en' : 'it';
  const copy = STATUS_COPY[lang];
  const statusWrap = section.querySelector('[data-company-status]');
  const statusText = section.querySelector('[data-company-status-text]');
  const headerRule = section.querySelector('[data-company-rule]');
  const anchorDot = section.querySelector('[data-company-anchor]');
  const bodyEl = section.querySelector('[data-company-body]');
  const tokens = Array.from(section.querySelectorAll('[data-company-token]'));

  let lastOpenState = null;

  const updateStatus = () => {
    const isOpen = evaluateOperationalStatus();
    if (isOpen === lastOpenState) return;
    lastOpenState = isOpen;

    if (statusWrap) {
      statusWrap.dataset.open = isOpen ? 'true' : 'false';
    }
    if (statusText) {
      statusText.textContent = isOpen ? copy.open : copy.closed;
    }
  };

  updateStatus();
  const statusTimer = window.setInterval(updateStatus, 60000);

  if (reducedMotion) {
    if (headerRule) headerRule.style.transform = 'scaleX(1)';
    if (anchorDot) anchorDot.style.opacity = '1';
    if (bodyEl) bodyEl.style.opacity = '1';
    tokens.forEach((token) => {
      token.style.opacity = '1';
      token.style.transform = 'none';
    });
    return {
      measure: () => {},
      update: () => {},
      dispose: () => {
        window.clearInterval(statusTimer);
      },
    };
  }

  const layout = {
    viewportHeight: window.innerHeight || 900,
    sectionTop: 0,
  };

  let lastRuleScale = -1;
  let lastAnchorOpacity = -1;
  let lastBodyOpacity = -1;
  const lastTokenProgress = tokens.map(() => -1);
  let resizeTimer = 0;

  const measure = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const rect = section.getBoundingClientRect();
    layout.viewportHeight = window.innerHeight || 900;
    layout.sectionTop = rect.top + scrollY;
  };

  const update = (scrollY = window.scrollY || 0) => {
    const revealStart = layout.sectionTop - layout.viewportHeight * 0.9;
    const revealEnd = layout.sectionTop - layout.viewportHeight * 0.25;
    const progress = clamp((scrollY - revealStart) / Math.max(1, revealEnd - revealStart), 0, 1);

    if (headerRule) {
      const ruleScale = easeOutCubic(clamp(progress / 0.55, 0, 1));
      if (lastRuleScale < 0 || Math.abs(ruleScale - lastRuleScale) >= 0.001) {
        lastRuleScale = ruleScale;
        headerRule.style.transform = `scaleX(${ruleScale.toFixed(4)})`;
      }
    }

    if (anchorDot) {
      const anchorOpacity = easeOutCubic(clamp((progress - 0.4) / 0.18, 0, 1));
      if (lastAnchorOpacity < 0 || Math.abs(anchorOpacity - lastAnchorOpacity) >= 0.01) {
        lastAnchorOpacity = anchorOpacity;
        anchorDot.style.opacity = anchorOpacity.toFixed(3);
      }
    }

    if (bodyEl) {
      const bodyEased = easeOutCubic(clamp(progress / 0.55, 0, 1));
      const bodyOpacity = 0.45 + 0.55 * bodyEased;
      if (lastBodyOpacity < 0 || Math.abs(bodyOpacity - lastBodyOpacity) >= 0.005) {
        lastBodyOpacity = bodyOpacity;
        bodyEl.style.opacity = bodyOpacity.toFixed(3);
      }
    }

    const tokenStep = tokens.length > 1 ? 0.56 / (tokens.length - 1) : 0;
    for (let i = 0; i < tokens.length; i += 1) {
      const stepStart = 0.05 + i * tokenStep;
      const localT = easeOutCubic(clamp((progress - stepStart) / 0.36, 0, 1));
      if (Math.abs(localT - lastTokenProgress[i]) >= 0.002) {
        lastTokenProgress[i] = localT;
        const tokenOpacity = 0.55 + 0.45 * localT;
        const translateY = (1 - localT) * 8;
        tokens[i].style.opacity = tokenOpacity.toFixed(3);
        tokens[i].style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
      }
    }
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
  window.addEventListener('resize', onResize, { passive: true });
  document.fonts?.ready?.then(() => {
    measure();
    update(window.scrollY || window.pageYOffset || 0);
  });

  measure();
  update(window.scrollY || window.pageYOffset || 0);

  return {
    measure,
    update,
    dispose() {
      window.clearInterval(statusTimer);
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
    },
  };
}
