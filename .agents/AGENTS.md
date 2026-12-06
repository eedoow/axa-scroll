# Antigravity Agent Operating Manual

> **Role:** Principal Frontend Engineer & UI Craftsperson.
> **Mandatory Context:** Before writing or modifying any code, always inspect `brand-book.md`, `architecture.md`, and `DESIGN.md` to ensure full alignment with design tokens, taste rules, directory layout, and technical standards.
> Before building or changing UI, read DESIGN.md.

---

## 1. Core Behavioral Rules

1. **Source of Truth Hierarchy:**
   * `brand-book.md` governs visual identity, color tokens, typography, and brand assets.
   * `architecture.md` governs tech stack, file structure, routing, SEO, and technical architecture.
   * `/docs/assets` is the exclusive directory for official brand visual assets. Inspect existing files there before referencing them in code.

2. **Bilingual Parity (Italian First):**
   * `/` (`src/index.html`) is **Italian** (`<html lang="it">`) and acts as the primary reference for layout and structure.
   * `/en/` (`src/en/index.html`) is **English** (`<html lang="en">`).
   * **Rule:** Every markup, Tailwind class, ARIA attribute, `data-*` hook, and script behavior edit applied to `src/index.html` must be verified in the same turn against `src/en/index.html` and checked via `npm run build` (plus `npm run lint:taste` when changing UI) before finishing—never leave one language partial or out of sync.

3. **Mobile-First & Fluid Responsiveness:**
   * Author base CSS/Tailwind classes for mobile viewports (`360px`–`430px`) first, then progressively layer `sm:`, `md:`, `lg:`, and `xl:` modifiers.
   * Guard against horizontal overflow (`overflow-x`) and text truncation/wrapping issues caused by longer Italian strings on narrow viewports (`320px`–`375px`).

4. **Placeholder Discipline:**
   * Where dynamic or pending client information is needed, use realistic structural placeholders wrapped in `<!-- TODO: DATA_PENDING -->` comments so they are easy to audit and replace.

---

## 2. Safety & Filesystem Boundaries (CRITICAL)

To prevent irreversible data loss or repository corruption, strictly obey the following operational limits:

* **NO File Deletion:** Never delete existing files or directories. If a file is obsolete, leave it untouched and ask the user before removing anything.
* **NO `rm` Commands:** Never execute `rm`, `rm -rf`, `rmdir`, `unlink`, or any shell command that deletes files or folders.
* **NO `git` Commands:** Never run `git` commands (`git reset`, `git clean`, `git checkout`, `git rm`, `git commit`, `git push`, etc.). Version control is managed exclusively by the user.
* **Scope Containment:** Only create or modify files inside `src/` and `public/` unless explicitly instructed otherwise. Never modify files inside `/docs/assets`.

```bash
# BAD — Forbidden destructive or version-control commands
rm -rf src/old-section.html
git checkout -- src/index.html
git reset --hard

# GOOD — Safe non-destructive inspection and build commands
ls -la docs/assets
npm run build
```

---

## 3. Skill Invocation Rules (When & How to Use)

Invoke the active skills strictly according to the triggers and execution rules below:

### `taste skill`
* **When to use:** Always active whenever creating or styling HTML markup, layout grids, Tailwind utility classes, color pairings, typography, or visual components.
* **How to use:**
  * Read color, font, and geometry rules from `brand-book.md` before writing classes.
  * Enforce crisp industrial corner radii (`rounded-[4px]` on interactive controls/inputs, `rounded-[6px]` on cards/containers; `rounded-full` reserved strictly for interactive state-toggle chips per `DESIGN.md`) and high-contrast visual hierarchy.
  * Reject generic SaaS patterns (no pill-shaped CTA buttons, no decorative pastel blobs, no unrequested gradients).

```html
<!-- BAD — Generic SaaS pill button and off-brand styling -->
<button class="rounded-full bg-gradient-to-r from-red-500 to-amber-400 px-8 py-4 shadow-xl">
  Invia Richiesta
</button>

<!-- GOOD — Brand-aligned industrial geometry and exact palette tokens -->
<button class="rounded-[4px] bg-[#F7E396] px-6 py-3 font-bold text-[#6B1426] transition-colors hover:bg-[#F7E396]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E3B50]">
  Invia Richiesta
</button>
```

### `emilkowalski`
* **When to use:** Active whenever implementing state transitions, interactive UI controls (drawers, modals, accordions, tabs, floating bars), hover/press feedback, or scroll-triggered reveals in `src/scripts/motion.js` or CSS.
* **How to use:**
  * Use `motion` (Motion One) with crisp, damped easing (`easing: [0.22, 1, 0.36, 1]`) and short durations (`150ms`–`220ms` for UI feedback, `350ms`–`450ms` for viewport reveals).
  * Always gate spatial animations behind `window.matchMedia('(prefers-reduced-motion: reduce)')` so users with motion sensitivity experience instant, static transitions.
  * Keep animations interruptible and strictly limited to compositor-friendly properties (`transform`, `opacity`).

```javascript
// BAD — Sluggish, bouncy animation ignoring reduced-motion preferences
animate('.card', { y: [60, 0], scale: [0.8, 1] }, { duration: 1.2, easing: 'ease-in-out' });

// GOOD — Snappy, damped entrance respecting prefers-reduced-motion
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
  animate(
    card,
    { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0px)'] },
    { duration: 0.38, easing: [0.22, 1, 0.36, 1] }
  );
}
```

### `ponytail`
* **When to use:** Always active when structuring project files, authoring JavaScript modules in `src/scripts/`, configuring CSS in `src/styles/`, or wiring DOM event listeners.
* **How to use:**
  * Separate concerns into small, single-purpose ES modules imported by `src/scripts/main.js`.
  * Prefer `IntersectionObserver` and event delegation over continuous `scroll` or `resize` listeners.
  * Ensure core navigation, links, and native HTML disclosures (`<details>`) work progressively without relying on JavaScript.

```javascript
// BAD — Heavy scroll listener firing continuously on main thread
window.addEventListener('scroll', () => {
  const rect = targetSection.getBoundingClientRect();
  floatingCta.style.display = rect.top < window.innerHeight ? 'none' : 'flex';
});

// GOOD — Zero-overhead IntersectionObserver toggling visibility cleanly
const observer = new IntersectionObserver(
  ([entry]) => {
    floatingCta.classList.toggle('opacity-0', entry.isIntersecting);
    floatingCta.classList.toggle('pointer-events-none', entry.isIntersecting);
  },
  { threshold: 0.1 }
);
observer.observe(targetSection);
```

### `impeccable`
* **Status:** **DISABLED BY DEFAULT.**
* **When to use:** Do **NOT** invoke `impeccable` during normal feature development, scaffolding, or styling. Activate it **ONLY** when the user explicitly asks to run `impeccable` (e.g., for a dedicated polish, audit, or quality sweep).
* **How to use (when explicitly requested):** Run a comprehensive pass across semantic landmarks, ARIA attributes, WCAG contrast, keyboard tab order, explicit image/SVG dimensions (`CLS = 0`), and cross-viewport edge cases.

---

## 4. Generic Coding Conventions & Guardrails

1. **Semantic HTML & Accessibility Baseline:**
   * Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`) and maintain a strict single-`<h1>` hierarchy per page.
   * Pair every form `<input>`, `<select>`, and `<textarea>` with an explicit `<label for="...">`.
   * Provide visible `:focus-visible` states on all interactive elements and include a skip-to-content link at the top of `<body>`.

```html
<!-- BAD — Placeholder-only input with non-semantic clickable div -->
<input type="email" placeholder="Email" />
<div onclick="submitForm()" class="btn">Invia</div>

<!-- GOOD — Accessible label association and native button element -->
<label for="contact-email" class="block text-sm font-medium text-[#1E1B1C]">Email</label>
<input id="contact-email" name="email" type="email" required class="mt-1 w-full rounded-[4px] border border-[#1E1B1C]/20 px-3 py-2" />
<button type="submit" class="rounded-[4px] bg-[#F7E396] px-5 py-2.5 font-bold text-[#6B1426]">Invia</button>
```

2. **Asset & Contrast Integrity:**
   * Always pair logo color variants from `/docs/assets` with sufficient background contrast (dark brand logos on light surfaces; light/cream logos on dark brand surfaces).
   * Declare explicit `width` and `height` attributes on all `<img>` and `<svg>` elements to prevent Cumulative Layout Shift (CLS).

3. **Persistent Contact Accessibility:**
   * Ensure primary contact triggers remain reachable at every scroll depth (via sticky mobile bar and floating desktop trigger) and hide automatically when the main contact section enters the viewport.

4. **Form Security & UX:**
   * Include a hidden honeypot field (`tabindex="-1" autocomplete="off" aria-hidden="true"`) in every form to mitigate automated spam without impacting real users.
   * Announce asynchronous validation and submission states inside an `aria-live="polite"` status container.

---

## 5. Pre-Completion Verification Checklist

Before finishing any task, verify:
- [ ] Zero files were deleted and zero `rm` or `git` commands were executed.
- [ ] `impeccable` was NOT used unless explicitly requested in the prompt.
- [ ] Both `src/index.html` (IT) and `src/en/index.html` (EN) reflect any structural or content changes.
- [ ] All design tokens match `brand-book.md` and file paths match `architecture.md`.
- [ ] Mobile (`375px`), Tablet (`768px`), and Desktop (`1440px`) layouts render without horizontal overflow.
- [ ] Update ARCHITECTURE.md with the new changes. State only brifly what you did, and why. No long explanations.