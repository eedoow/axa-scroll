export function initFaq() {
  const section = document.getElementById('faq');
  if (!section) {
    return { dispose: () => {} };
  }

  const list = section.querySelector('[data-faq-list]');
  const items = Array.from(section.querySelectorAll('[data-faq-item]'));

  const syncSectionState = () => {
    const hasOpen = items.some((entry) => entry.dataset.open === 'true');
    section.dataset.faqState = hasOpen ? 'open' : 'idle';
  };

  const setItemOpen = (item, open) => {
    const trigger = item.querySelector('[data-faq-trigger]');
    const panel = item.querySelector('[data-faq-panel]');
    item.dataset.open = open ? 'true' : 'false';
    if (trigger) {
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (panel) {
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
  };

  const onListClick = (event) => {
    const trigger = event.target.closest('[data-faq-trigger]');
    if (!trigger || !section.contains(trigger)) return;
    const item = trigger.closest('[data-faq-item]');
    if (!item) return;

    const isCurrentlyOpen = trigger.getAttribute('aria-expanded') === 'true';
    items.forEach((entry) => {
      if (entry === item) {
        setItemOpen(entry, !isCurrentlyOpen);
      } else if (entry.dataset.open === 'true') {
        setItemOpen(entry, false);
      }
    });

    syncSectionState();
  };

  syncSectionState();
  list?.addEventListener('click', onListClick);

  return {
    dispose() {
      list?.removeEventListener('click', onListClick);
    },
  };
}
