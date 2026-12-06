import { scroll } from 'motion';

function smoothStep(edge0, edge1, x) {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

export function initChapters({ reducedMotion = false } = {}) {
  const track = document.getElementById('story-track');
  const chapters = Array.from(document.querySelectorAll('[data-chapter]'));
  if (!track || chapters.length === 0) return () => {};

  const ranges = {
    '1': { start: 0.0, holdStart: 0.0, holdEnd: 0.13, end: 0.18, first: true },
    '2': { start: 0.26, holdStart: 0.31, holdEnd: 0.41, end: 0.46, first: false },
    '3': { start: 0.54, holdStart: 0.57, holdEnd: 0.64, end: 0.68, first: false },
    '4': { start: 0.76, holdStart: 0.80, holdEnd: 0.90, end: 0.95, first: false },
  };

  if (reducedMotion) {
    chapters.forEach((el) => {
      const isFirst = el.dataset.chapter === '1';
      el.style.opacity = isFirst ? '1' : '0';
      el.style.transform = 'translate3d(0, 0, 0)';
      el.setAttribute('aria-hidden', isFirst ? 'false' : 'true');
    });
    return () => {};
  }

  const updateChapters = (progress) => {
    for (const el of chapters) {
      const cfg = ranges[el.dataset.chapter];
      if (!cfg) continue;

      let opacity = 0;
      let offsetY = 0;

      if (cfg.first && progress <= cfg.holdEnd) {
        opacity = 1;
        offsetY = 0;
      } else if (progress >= cfg.start && progress <= cfg.end) {
        if (progress < cfg.holdStart) {
          const t = smoothStep(cfg.start, cfg.holdStart, progress);
          opacity = t;
          offsetY = (1 - t) * 14;
        } else if (progress <= cfg.holdEnd) {
          opacity = 1;
          offsetY = 0;
        } else {
          const t = smoothStep(cfg.holdEnd, cfg.end, progress);
          opacity = 1 - t;
          offsetY = -t * 14;
        }
      }

      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;

      const active = opacity > 0.12;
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
    }
  };

  updateChapters(0);

  return scroll(
    (progress) => {
      updateChapters(progress);
    },
    {
      target: track,
      offset: ['start start', 'end end'],
    }
  );
}
