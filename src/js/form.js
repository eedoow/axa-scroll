import { animate } from 'motion';

const EASE_OUT = [0.23, 1, 0.32, 1];
const TOAST_DURATION_MS = 4500;

export function initQuoteForm({ reducedMotion = false } = {}) {
  const form = document.getElementById('quote-form');
  if (!form) return;

  const advancedToggle = document.getElementById('advanced-toggle');
  const advancedOverlay = document.getElementById('advanced-overlay');
  const advancedApply = document.getElementById('advanced-apply');
  const advancedCountBadge = document.getElementById('advanced-count');
  const submitBtn = document.getElementById('quote-submit');
  const toast = document.getElementById('form-toast');
  const toastClose = document.getElementById('toast-close');
  const toastProgress = document.getElementById('toast-progress');

  let overlayOpen = false;
  let toastTimer = 0;
  let toastStartedAt = 0;
  let toastRemaining = TOAST_DURATION_MS;
  let toastPaused = false;

  const lang = document.documentElement.lang === 'en' ? 'en' : 'it';
  const messages =
    lang === 'en'
      ? {
          required: 'Please fill in this required field.',
          email: 'Enter a valid email address.',
          phone: 'Enter a valid phone number.',
          gdpr: 'Consent is required to process your quote request.',
          sending: 'Sending...',
          submit: submitBtn?.textContent?.trim() || 'Request a Quote',
        }
      : {
          required: 'Compila questo campo obbligatorio.',
          email: 'Inserisci un indirizzo email valido.',
          phone: 'Inserisci un numero di telefono valido.',
          gdpr: 'Acconsenti al trattamento dei dati per inviare la richiesta.',
          sending: 'Invio in corso...',
          submit: submitBtn?.textContent?.trim() || 'Invia Richiesta',
        };

  const countAdvancedFilled = () => {
    if (!advancedOverlay) return 0;
    let count = 0;
    advancedOverlay.querySelectorAll('input').forEach((input) => {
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
      advancedCountBadge.textContent = `(${count})`;
      advancedCountBadge.classList.remove('hidden');
    } else {
      advancedCountBadge.textContent = '';
      advancedCountBadge.classList.add('hidden');
    }
  };

  const setOverlayOpen = (open) => {
    if (!advancedOverlay || !advancedToggle) return;
    overlayOpen = open;
    advancedToggle.setAttribute('aria-expanded', open ? 'true' : 'false');

    if (open) {
      advancedOverlay.classList.remove('hidden');
      advancedOverlay.setAttribute('aria-hidden', 'false');
      if (!reducedMotion) {
        animate(
          advancedOverlay,
          { opacity: [0, 1], transform: ['translateY(6px)', 'translateY(0px)'] },
          { duration: 0.18, ease: EASE_OUT }
        );
      } else {
        advancedOverlay.style.opacity = '1';
        advancedOverlay.style.transform = 'none';
      }
      const firstField = advancedOverlay.querySelector('input, button');
      firstField?.focus();
    } else {
      updateAdvancedBadge();
      advancedOverlay.setAttribute('aria-hidden', 'true');
      if (reducedMotion) {
        advancedOverlay.classList.add('hidden');
        advancedToggle.focus();
      } else {
        animate(
          advancedOverlay,
          { opacity: [1, 0], transform: ['translateY(0px)', 'translateY(6px)'] },
          { duration: 0.14, ease: EASE_OUT }
        ).finished.then(() => {
          if (!overlayOpen) {
            advancedOverlay.classList.add('hidden');
          }
        });
        advancedToggle.focus();
      }
    }
  };

  advancedToggle?.addEventListener('click', () => setOverlayOpen(true));
  advancedApply?.addEventListener('click', () => setOverlayOpen(false));

  advancedOverlay?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlayOpen) {
      event.preventDefault();
      setOverlayOpen(false);
    }
  });

  advancedOverlay?.querySelectorAll('input').forEach((input) => {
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
    const val = field.type === 'checkbox' ? field.checked : field.value.trim();

    if (name === 'name' || name === 'pickup' || name === 'delivery' || name === 'service') {
      return val ? '' : messages.required;
    }
    if (name === 'email') {
      if (!val) return messages.required;
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? '' : messages.email;
    }
    if (name === 'phone') {
      if (!val) return messages.required;
      const digits = val.replace(/\D/g, '');
      return digits.length >= 6 ? '' : messages.phone;
    }
    if (name === 'gdpr') {
      return val ? '' : messages.gdpr;
    }
    return '';
  };

  const requiredNames = ['name', 'email', 'phone', 'pickup', 'delivery', 'service', 'gdpr'];
  const requiredFields = requiredNames
    .map((n) => form.elements.namedItem(n))
    .filter((el) => el instanceof HTMLElement);

  requiredFields.forEach((field) => {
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

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const honeypot = form.elements.namedItem('website');
    if (honeypot && honeypot.value.trim() !== '') {
      return;
    }

    let firstInvalid = null;
    for (const field of requiredFields) {
      const err = validateField(field);
      setFieldError(field, err);
      if (err && !firstInvalid) {
        firstInvalid = field;
      }
    }

    if (firstInvalid) {
      if (overlayOpen) setOverlayOpen(false);
      firstInvalid.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = messages.sending;
    }

    try {
      // Async submission hook ready for backend endpoint wiring
      await new Promise((resolve) => window.setTimeout(resolve, 260));
      form.reset();
      requiredFields.forEach((field) => setFieldError(field, ''));
      updateAdvancedBadge();
      if (overlayOpen) setOverlayOpen(false);
      showToast();
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = messages.submit;
      }
    }
  });
}
