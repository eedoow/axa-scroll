function smoothStep(edge0, edge1, x) {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

export function initChapters({ reducedMotion = false } = {}) {
  const chapters = Array.from(document.querySelectorAll('[data-chapter]'));
  const scrollCue = document.getElementById('scroll-cue');
  if (chapters.length === 0) {
    return { update: () => {}, dispose: () => {} };
  }

  let hasDismissedCue = false;

  const syncInteractive = (el, active) => {
    el.setAttribute('aria-hidden', active ? 'false' : 'true');
    el.querySelectorAll('a, button').forEach((ctrl) => {
      ctrl.classList.toggle('pointer-events-auto', active);
      ctrl.classList.toggle('pointer-events-none', !active);
      if (active) {
        ctrl.removeAttribute('tabindex');
      } else {
        ctrl.setAttribute('tabindex', '-1');
      }
    });
  };

  if (reducedMotion) {
    chapters.forEach((el) => {
      const isFirst = el.dataset.chapter === '1';
      el.style.opacity = isFirst ? '1' : '0';
      el.style.transform = 'translate3d(0, 0, 0)';
      syncInteractive(el, isFirst);
    });
    if (scrollCue) {
      scrollCue.classList.add('opacity-0', 'pointer-events-none');
      scrollCue.setAttribute('aria-hidden', 'true');
    }
    return { update: () => {}, dispose: () => {} };
  }

  let lastProgress = -1;

  const update = (progress) => {
    const p = Math.min(Math.max(progress, 0), 1);

    if (scrollCue && !hasDismissedCue && p > 0.02) {
      hasDismissedCue = true;
      scrollCue.classList.add('opacity-0', 'pointer-events-none');
      scrollCue.setAttribute('aria-hidden', 'true');
    }

    if (Math.abs(p - lastProgress) < 0.0001 && lastProgress >= 0) {
      return;
    }
    lastProgress = p;

    for (const el of chapters) {
      const id = el.dataset.chapter;
      let opacity = 0;
      let offsetY = 0;

      if (id === '1') {
        // Beat 1 (0.00 - 0.22, exit 0.18 - 0.24): Outdoor bay
        if (p <= 0.18) {
          opacity = 1;
          offsetY = 0;
        } else if (p < 0.24) {
          const t = smoothStep(0.18, 0.24, p);
          opacity = 1 - t;
          offsetY = -t * 14;
        }
      } else if (id === '2') {
        // Beat 2 (0.28 - 0.56, enter 0.28 - 0.34, exit 0.50 - 0.56): White cargo box pass
        if (p >= 0.28 && p <= 0.56) {
          if (p < 0.34) {
            const t = smoothStep(0.28, 0.34, p);
            opacity = t;
            offsetY = (1 - t) * 14;
          } else if (p <= 0.5) {
            opacity = 1;
            offsetY = 0;
          } else {
            const t = smoothStep(0.5, 0.56, p);
            opacity = 1 - t;
            offsetY = -t * 14;
          }
        }
      } else if (id === '3') {
        // Beat 3 (0.64 - 0.95, enter 0.64 - 0.70, dissolve 0.92 - 0.98): Rural road cruise
        if (p >= 0.64 && p <= 0.95) {
          if (p < 0.7) {
            const t = smoothStep(0.64, 0.7, p);
            opacity = t;
            offsetY = (1 - t) * 12;
          } else if (p <= 0.89) {
            opacity = 1;
            offsetY = 0;
          } else {
            const t = smoothStep(0.89, 0.95, p);
            opacity = 1 - t;
            offsetY = -t * 12;
          }
        }
      }

      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
      syncInteractive(el, opacity > 0.12);
    }
  };

  // Render Chapter 1 at opacity: 1 immediately on load before any scroll event
  update(0);

  return {
    update,
    dispose: () => {},
  };
}
