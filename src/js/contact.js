import { animate } from 'motion';

const DESKTOP_BREAKPOINT = 1024;
const EASE_OUT = [0.23, 1, 0.32, 1];
const TOAST_DURATION_MS = 4500;

const COPY = {
  it: {
    required: 'Compila questo campo obbligatorio.',
    email: 'Inserisci un indirizzo email valido.',
    phone: 'Inserisci un numero di telefono valido.',
    positiveNumber: 'Inserisci un valore numerico maggiore di zero.',
    gdpr: 'Acconsenti al trattamento dei dati per inviare la richiesta.',
    sending: 'Invio in corso...',
    submit: 'INVIA RICHIESTA PREVENTIVO',
    statusInvalid: 'Controlla i campi evidenziati prima di inviare.',
    statusTurnstile: 'Completa la verifica di sicurezza prima di inviare.',
    statusError: 'Invio non riuscito. Riprova tra qualche istante o contattaci telefonicamente.',
    statusSending: 'Invio richiesta preventivo in corso.',
    statusSent: 'Richiesta preventivo inviata con successo.',
    filledCount: (n) => (n === 1 ? '1 compilato' : `${n} compilati`),
  },
  en: {
    required: 'Please fill in this required field.',
    email: 'Enter a valid email address.',
    phone: 'Enter a valid phone number.',
    positiveNumber: 'Enter a numeric value greater than zero.',
    gdpr: 'Consent is required to process your quote request.',
    sending: 'Sending...',
    submit: 'SEND QUOTE REQUEST',
    statusInvalid: 'Please check the highlighted fields before submitting.',
    statusTurnstile: 'Please complete the security check before submitting.',
    statusError: 'Submission failed. Please try again shortly or reach us by phone.',
    statusSending: 'Sending quote request.',
    statusSent: 'Quote request sent successfully.',
    filledCount: (n) => `${n} filled`,
  },
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function easeOutCubic(t) {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function sanitizeText(raw, maxLen, preserveNewlines = false) {
  const controlPattern = preserveNewlines
    ? /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;
  return String(raw || '')
    .replace(controlPattern, '')
    .trim()
    .slice(0, maxLen);
}

export function initContact({ reducedMotion = false } = {}) {
  const section = document.getElementById('contatti') || document.getElementById('contacts');
  if (!section) {
    return { measure: () => {}, update: () => {}, dispose: () => {} };
  }

  const lang = document.documentElement.lang === 'en' ? 'en' : 'it';
  const copy = COPY[lang];

  const sheet = section.querySelector('[data-contacts-sheet]');
  const form = document.getElementById('quote-form');
  const advancedToggle = document.getElementById('advanced-toggle');
  const advancedAccordion = document.getElementById('advanced-details-panel');
  const advancedCountBadge = document.getElementById('advanced-count');
  const formStatus = document.getElementById('form-status');
  const submitBtn = document.getElementById('quote-submit');
  const toast = document.getElementById('form-toast');
  const toastClose = document.getElementById('toast-close');
  const toastProgress = document.getElementById('toast-progress');

  let panelOpen = false;
  let toastTimer = 0;
  let toastStartedAt = 0;
  let toastRemaining = TOAST_DURATION_MS;
  let toastPaused = false;
  let resizeTimer = 0;
  let lastSheetY = -1;

  const layout = {
    viewportHeight: window.innerHeight || 900,
    sectionTop: 0,
  };

  const measure = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const rect = section.getBoundingClientRect();
    layout.viewportHeight = window.innerHeight || 900;
    layout.sectionTop = rect.top + scrollY;
  };

  const update = (scrollY = window.scrollY || 0) => {
    if (!sheet) return;
    if (reducedMotion || window.innerWidth < DESKTOP_BREAKPOINT) {
      if (lastSheetY !== 0) {
        lastSheetY = 0;
        sheet.style.transform = '';
      }
      return;
    }

    const revealStart = layout.sectionTop - layout.viewportHeight * 0.96;
    const revealEnd = layout.sectionTop - layout.viewportHeight * 0.56;
    const progress = clamp((scrollY - revealStart) / Math.max(1, revealEnd - revealStart), 0, 1);
    const offsetY = (1 - easeOutCubic(progress)) * 18;

    if (lastSheetY < 0 || Math.abs(offsetY - lastSheetY) >= 0.05) {
      lastSheetY = offsetY;
      sheet.style.transform =
        offsetY <= 0.05 ? 'translate3d(0, 0, 0)' : `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
    }
  };

  const countAdvancedFilled = () => {
    if (!advancedAccordion) return 0;
    let count = 0;
    advancedAccordion.querySelectorAll('input').forEach((input) => {
      if (input.type === 'checkbox') {
        if (input.checked) count += 1;
      } else if (input.value.trim() !== '') {
        count += 1;
      }
    });
    return count;
  };

  const updateAdvancedBadge = () => {
    if (!advancedCountBadge) return;
    const count = countAdvancedFilled();
    if (count > 0) {
      advancedCountBadge.textContent = copy.filledCount(count);
      advancedCountBadge.classList.remove('hidden');
    } else {
      advancedCountBadge.textContent = '';
      advancedCountBadge.classList.add('hidden');
    }
  };

  const setAdvancedOpen = (open, { focusField = false } = {}) => {
    if (!advancedAccordion || !advancedToggle) return;
    panelOpen = Boolean(open);
    advancedToggle.setAttribute('aria-checked', panelOpen ? 'true' : 'false');
    advancedAccordion.dataset.open = panelOpen ? 'true' : 'false';
    advancedAccordion.setAttribute('aria-hidden', panelOpen ? 'false' : 'true');

    if (panelOpen) {
      advancedAccordion.removeAttribute('inert');
      if (focusField) {
        const firstField = advancedAccordion.querySelector('input');
        firstField?.focus({ preventScroll: true });
      }
    } else {
      advancedAccordion.setAttribute('inert', '');
      updateAdvancedBadge();
    }
  };

  if (advancedAccordion) {
    advancedAccordion.setAttribute('inert', '');
    advancedAccordion.setAttribute('aria-hidden', 'true');
  }

  const onToggleClick = () => {
    setAdvancedOpen(!panelOpen, { focusField: !panelOpen });
  };

  const onAdvancedKeydown = (event) => {
    if (event.key === 'Escape' && panelOpen) {
      event.preventDefault();
      setAdvancedOpen(false, { focusField: false });
      advancedToggle?.focus();
    }
  };

  advancedToggle?.addEventListener('click', onToggleClick);
  advancedAccordion?.addEventListener('keydown', onAdvancedKeydown);
  advancedAccordion?.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', updateAdvancedBadge);
    input.addEventListener('change', updateAdvancedBadge);
  });

  const setFieldError = (field, message) => {
    const errorEl = document.getElementById(`${field.id}-error`);
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      if (errorEl) errorEl.textContent = message;
    } else {
      field.removeAttribute('aria-invalid');
      if (errorEl) errorEl.textContent = '';
    }
  };

  const validateField = (field) => {
    const name = field.name;
    if (name === 'gdpr') {
      return field.checked ? '' : copy.gdpr;
    }
    const val = sanitizeText(field.value, name === 'notes' ? 1000 : 160, name === 'notes');
    if (name === 'name' || name === 'pickup' || name === 'delivery') {
      return val.length >= 2 ? '' : copy.required;
    }
    if (name === 'email') {
      if (!val) return copy.required;
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) ? '' : copy.email;
    }
    if (name === 'phone') {
      if (!val) return copy.required;
      const digits = val.replace(/\D/g, '');
      return digits.length >= 6 && digits.length <= 18 ? '' : copy.phone;
    }
    if (name === 'weight' || name === 'pallets') {
      if (val === '') return '';
      const num = Number(val);
      return Number.isFinite(num) && num >= 1 ? '' : copy.positiveNumber;
    }
    return '';
  };

  const validatedNames = ['name', 'email', 'phone', 'pickup', 'delivery', 'gdpr', 'weight', 'pallets'];
  const validatedFields = form
    ? validatedNames.map((n) => form.elements.namedItem(n)).filter((el) => el instanceof HTMLElement)
    : [];

  validatedFields.forEach((field) => {
    const eventName = field.tagName === 'SELECT' || field.type === 'checkbox' ? 'change' : 'input';
    field.addEventListener(eventName, () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        setFieldError(field, validateField(field));
      }
    });
  });

  const hideToast = () => {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toastTimer = 0;
    if (reducedMotion) {
      toast.classList.add('hidden');
      toast.setAttribute('aria-hidden', 'true');
    } else {
      animate(
        toast,
        { opacity: [1, 0], transform: ['translateY(0px)', 'translateY(12px)'] },
        { duration: 0.18, ease: EASE_OUT }
      ).finished.then(() => {
        toast.classList.add('hidden');
        toast.setAttribute('aria-hidden', 'true');
      });
    }
  };

  const startToastCountdown = (ms) => {
    window.clearTimeout(toastTimer);
    toastRemaining = ms;
    toastStartedAt = performance.now();
    toastTimer = window.setTimeout(hideToast, toastRemaining);
  };

  const showToast = () => {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toastPaused = false;
    toast.classList.remove('hidden');
    toast.setAttribute('aria-hidden', 'false');

    if (toastProgress) {
      toastProgress.classList.remove('toast-progress-bar');
      void toastProgress.offsetWidth;
      toastProgress.classList.add('toast-progress-bar');
    }

    if (!reducedMotion) {
      animate(
        toast,
        { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0px)'] },
        { duration: 0.24, ease: EASE_OUT }
      );
    } else {
      toast.style.opacity = '1';
      toast.style.transform = 'none';
    }

    startToastCountdown(TOAST_DURATION_MS);
  };

  const pauseToast = () => {
    if (!toastTimer || toastPaused) return;
    toastPaused = true;
    const elapsed = performance.now() - toastStartedAt;
    toastRemaining = Math.max(0, toastRemaining - elapsed);
    window.clearTimeout(toastTimer);
    toastTimer = 0;
  };

  const resumeToast = () => {
    if (!toastPaused || toast?.classList.contains('hidden')) return;
    toastPaused = false;
    startToastCountdown(toastRemaining);
  };

  toast?.addEventListener('mouseenter', pauseToast);
  toast?.addEventListener('mouseleave', resumeToast);
  toast?.addEventListener('focusin', pauseToast);
  toast?.addEventListener('focusout', resumeToast);
  toastClose?.addEventListener('click', hideToast);

  const onFormSubmit = async (event) => {
    event.preventDefault();
    if (!form) return;

    const honeypot = form.elements.namedItem('website');
    if (honeypot && honeypot.value.trim() !== '') {
      return;
    }

    let firstInvalid = null;
    for (const field of validatedFields) {
      const err = validateField(field);
      setFieldError(field, err);
      if (err && !firstInvalid) {
        firstInvalid = field;
      }
    }

    if (firstInvalid) {
      if ((firstInvalid.name === 'weight' || firstInvalid.name === 'pallets') && !panelOpen) {
        setAdvancedOpen(true, { focusField: false });
      }
      if (formStatus) formStatus.textContent = copy.statusInvalid;
      firstInvalid.focus();
      return;
    }

    const turnstileInput = form.elements.namedItem('cf-turnstile-response');
    const turnstileToken = sanitizeText(
      turnstileInput?.value || window.turnstile?.getResponse?.() || '',
      4096
    );
    if (!turnstileToken) {
      if (formStatus) formStatus.textContent = copy.statusTurnstile;
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = copy.sending;
    }
    if (formStatus) formStatus.textContent = copy.statusSending;

    try {
      const sanitizedPayload = {
        lang,
        website: sanitizeText(honeypot?.value, 200),
        'cf-turnstile-response': turnstileToken,
        name: sanitizeText(form.elements.namedItem('name')?.value, 120),
        email: sanitizeText(form.elements.namedItem('email')?.value, 160),
        phone: sanitizeText(form.elements.namedItem('phone')?.value, 32),
        pickup: sanitizeText(form.elements.namedItem('pickup')?.value, 120),
        delivery: sanitizeText(form.elements.namedItem('delivery')?.value, 120),
        date: sanitizeText(form.elements.namedItem('date')?.value, 32),
        notes: sanitizeText(form.elements.namedItem('notes')?.value, 1000, true),
        weight: sanitizeText(form.elements.namedItem('weight')?.value, 16),
        pallets: sanitizeText(form.elements.namedItem('pallets')?.value, 16),
        dimensions: sanitizeText(form.elements.namedItem('dimensions')?.value, 80),
        equip_tail_lift: Boolean(form.elements.namedItem('equip_tail_lift')?.checked),
        equip_ztl: Boolean(form.elements.namedItem('equip_ztl')?.checked),
        equip_declared_value: Boolean(form.elements.namedItem('equip_declared_value')?.checked),
        equip_refrigerated: Boolean(form.elements.namedItem('equip_refrigerated')?.checked),
        equip_fragile: Boolean(form.elements.namedItem('equip_fragile')?.checked),
        gdpr: Boolean(form.elements.namedItem('gdpr')?.checked),
      };

      const response = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedPayload),
      });

      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (!response.ok || !result?.ok) {
        window.turnstile?.reset?.();
        if (formStatus) {
          formStatus.textContent = copy.statusError;
        }
        return;
      }

      form.reset();
      window.turnstile?.reset?.();
      validatedFields.forEach((field) => setFieldError(field, ''));
      updateAdvancedBadge();
      if (panelOpen) setAdvancedOpen(false, { focusField: false });
      if (formStatus) formStatus.textContent = copy.statusSent;
      showToast();
    } catch {
      window.turnstile?.reset?.();
      if (formStatus) formStatus.textContent = copy.statusError;
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = copy.submit;
      }
    }
  };

  form?.addEventListener('submit', onFormSubmit);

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
  measure();
  update(window.scrollY || window.pageYOffset || 0);

  return {
    measure,
    update,
    dispose() {
      window.clearTimeout(toastTimer);
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      advancedToggle?.removeEventListener('click', onToggleClick);
      advancedAccordion?.removeEventListener('keydown', onAdvancedKeydown);
      form?.removeEventListener('submit', onFormSubmit);
      toast?.removeEventListener('mouseenter', pauseToast);
      toast?.removeEventListener('mouseleave', resumeToast);
      toast?.removeEventListener('focusin', pauseToast);
      toast?.removeEventListener('focusout', resumeToast);
      toastClose?.removeEventListener('click', hideToast);
    },
  };
}
