# Project Overview — AXA Trasporti & Logistica

## Purpose
Bilingual (Italian root `/`, English `/en/`) scroll-driven website for **AXA Trasporti & Logistica**, built with **Three.js (WebGL)**, **Lenis**, **Motion One**, and **Tailwind CSS v3** on **Vite**.

## Key Deliverables
1. **Dual 9:16 / 16:9 WebGL Sequence Engine (`src/js/main.js`, `src/js/webgl-sequence.js`)**
   - `380vh` sticky WebGL stage driven by Lenis + exponential damping in one unified `requestAnimationFrame` loop.
   - Dual disk-verified `FRAME_CONFIG` (`desktop`: `149` 16:9 `.webp` frames in `public/frames/desktop/`; `mobile`: `149` 9:16 `.jpg` frames in `public/frames/mobile/` with automatic fallback to `desktop` if unavailable).
   - 3-wave async decoding, crisp single-texture `Math.round(exactFrame)` sampling, and clean portrait/landscape swap on resize/orientation change.
2. **Mobile-First 3-Beat Choreography (`src/js/animations.js`)**
   - Beat 1 (`0.00–0.22`): Upper-middle facade mobile (`top-[35%]` above bay doorway, `0.0` dark scrims, `#6B1426`/`#1E1B1C` polarity) / left concrete wall desktop over `uScrimLeft` (`0.75`), plus `1px` hairline `#scroll-cue` (`SCORRI` / `SCROLL`) fading out at `progress > 0.02`.
   - Beat 2 (`0.28–0.56`): White cargo wall editorial canvas (`0.0` dark scrims, `#6B1426` H2 + `#1E1B1C` spec line).
   - Beat 3 (`0.64–0.95`, dissolve `0.92–0.98`): Lower-third/lower-left foreground over `uScrimBottom` (`0.80` mobile / `0.78` desktop), keeping the cruising truck profile clear above the copy.
3. **Gated Desktop CTA, Post-Hero Mobile Navbar & Gapless Drawer (`src/js/navigation.js`)**
   - Removed bottom-right floating CTA; desktop `#nav-desktop-cta` reveals smoothly after `#story-track` without nav shift.
   - Transparent adaptive mobile header inside `#story-track` (defaulting to `#6B1426` Bordeaux on Beat 1/2/3 bright zones, switching to `#FFFFFF` only over dark top video frames via `isTopZoneDark()`) transitioning to solid `#FFFFFF` auto-hide/reveal past `#story-track`, plus gapless `100dvh` drawer with hard scroll lock.
4. **FAQ, Quote Form & Footer**
   - Single-column `<details>` FAQ (`#faq`), two-tone Bordeaux/White quote form (`#contatti` / `#contacts`) with zero-shift Advanced Details overlay and success-only toast, and `#6B1426` footer.

## Placeholder Data Audit
All pending client contact and legal strings are annotated with `data-placeholder="true"` and `<!-- TODO: DATA_PENDING -->` for quick replacement before production launch.
