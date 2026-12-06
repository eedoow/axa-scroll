# Architecture — AXA Trasporti & Logistica

## 1. Tech Stack & Multi-Page Build
- **Bundler:** Vite (`vite.config.js`) with multi-page static entry points:
  - `/` -> `index.html` (`<html lang="it">`, primary Italian reference)
  - `/en/` -> `en/index.html` (`<html lang="en">`, English mirror)
- **Chunk Splitting:** `rollupOptions.output.manualChunks` isolates `three` into a dedicated `three-vendor` chunk so the core UI, Lenis, and Motion One choreography parse independently.
- **Styling:** Tailwind CSS v3 (`tailwind.config.js`) + `src/css/main.css` + PostCSS (`postcss.config.js`).
- **Smooth Scroll & Unified Loop (`src/js/main.js`):** `lenis` (`lerp: 0.085`, `smoothWheel: true`, `wheelMultiplier: 0.9`, `touchMultiplier: 1.15`) runs inside one unified `requestAnimationFrame` loop driving delta-time-independent WebGL damping, chapter choreography, scroll-cue dismissal, header progress/contrast, and post-Hero desktop CTA visibility.
- **Animation:** Motion One (`motion`) for mobile drawer item stagger (`animate`, `stagger`).
- **3D / Sequence Engine:** Three.js (`three`) WebGL fullscreen shader stage (`src/js/webgl-sequence.js`).

## 2. Directory Structure
```text
/
├── index.html                  # Italian root entry (/)
├── en/
│   └── index.html              # English entry (/en/)
├── vite.config.js              # Multi-page + three-vendor chunk config
├── tailwind.config.js          # Brand color, font, and sharp radius tokens
├── postcss.config.js
├── public/
│   ├── assets/                 # Copied brand logos/favicon from /docs/assets
│   └── frames/
│       ├── desktop/            # 149 16:9 WebP frames (frame_001.webp .. frame_149.webp)
│       └── mobile/             # 149 9:16 JPEG frames (frame_001.jpg .. frame_149.jpg)
├── src/
│   ├── css/
│   │   └── main.css            # Fixed/transparent header contrast, scroll cue, desktop CTA, scroll lock, 2-line morph
│   └── js/
│       ├── main.js             # Unified Lenis + WebGL + chapter + nav rAF orchestrator
│       ├── webgl-sequence.js   # Dual mobile/desktop sequence engine, uScrimBottom, ResizeObserver & 3-wave decoder
│       ├── animations.js       # 3-beat scroll-synced chapter timeline & #scroll-cue dismissal
│       ├── navigation.js       # Post-Hero desktop CTA gating, adaptive mobile header, hard scroll lock, 2-line drawer
│       └── form.js             # Quote validation, zero-shift advanced overlay, success toast
├── docs/
│   ├── brand-book.md           # Authoritative brand & token specification
│   └── assets/                 # Untouched original brand assets
├── architecture.md             # Technical architecture & recent change log
└── project.md                  # Project scope, frame pipeline & operational notes
```

## 3. Dual Frame Pipeline & 3-Beat Choreography (`src/js/webgl-sequence.js` & `src/js/animations.js`)
- **Dual Per-Source `FRAME_CONFIG`:**
  - `desktop`: `frames/desktop/`, `frame_001.webp`–`frame_149.webp` (`padLength: 3`, `totalFrames: 149`, `?v=20261206-d1`).
  - `mobile`: `frames/mobile/`, `frame_001.jpg`–`frame_149.jpg` (`padLength: 3`, `totalFrames: 149`, `?v=20261206-m1`), selected when `window.innerWidth < 768 || window.innerHeight > window.innerWidth` with safe automatic fallback to `desktop` if frame 1 fails.
  - Orientation/resize changes crossing portrait/landscape swap active source buffers cleanly, decode the active progress frame first, update `uImageResolution` from `naturalWidth`/`naturalHeight`, and render without flicker.
- **3-Wave Asynchronous Decoding:** Frame 1 eager decode -> strided every-4th-frame pass (concurrency `4`) -> background backfill (concurrency `4`); fast scrubbing holds the last decoded frame on `texA`.
- **Mobile-First Stage & Directional Scrims:**
  - `#story-track` (`380vh`) houses the sticky stage (`top-0 h-[100dvh]` mobile; `lg:top-[var(--header-height)] lg:h-[calc(100dvh-var(--header-height))]` desktop).
  - Beat 1 (`0.00–0.22`, exit `0.18–0.24`):
    - Mobile (`< 1024px`): Upper-middle bright warehouse facade (`top-[35%]`, inner `-translate-y-1/2 px-6`) above the doorway lintel with all dark WebGL scrims at `0.0` and light-surface polarity (`#6B1426` H1, `#1E1B1C` subtitle, `#6B1426`/`#F7E396` CTA hover `#9E3B50`).
    - Desktop (`>= 1024px`): Lower-middle left concrete column (`lg:left-12 lg:max-w-[390px] xl:max-w-md`) over `uScrimLeft` (`~0.75` left `~48%`) with white H1/subtitle and `#F7E396`/`#1E1B1C` CTA.
  - Industrial Scroll Cue (`#scroll-cue`): `36px` `1px` vertical track + sliding `#F7E396` segment (`1.8s cubic-bezier(0.16, 1, 0.3, 1)`) + `SCORRI`/`SCROLL`; bottom-center on mobile, bottom-right on desktop; fades permanently when `progress > 0.02`.
  - Beat 2 (`0.28–0.56`): Centered left-aligned inside white cargo wall; all dark scrims (`uScrim`, `uScrimLeft`, `uScrimTop`, `uScrimBottom`) animated to `0.0`; `#6B1426` H2 + `#1E1B1C` spec line.
  - Beat 3 (`0.64–0.95`): Lower-third/lower-left foreground (`bottom-10`) over `uScrimBottom` (`~0.80` lower `~42%` mobile; `~0.78` lower `~36%` desktop), keeping the truck silhouette unobstructed; bottom dissolve into `#FFFFFF` `#faq` (`0.92–0.98`).
- **Reduced Motion:** Collapses `#story-track` to `100dvh`, disables Lenis and `#scroll-cue`, freezes frame 1 with Beat 1 scrim, and displays Beat 1 statically.

## 4. Header, Gated Desktop CTA & Hard-Locked Mobile Drawer (`src/js/navigation.js`)
- **Floating CTA Removed:** Permanently removed `#floating-cta` and its `inView` observer.
- **Post-Hero Desktop Navbar CTA (`>= 1024px`):** `#nav-desktop-cta` stays in flex flow (`opacity-0 pointer-events-none translate-y-1.5`) inside `#story-track` and reveals with `240ms cubic-bezier(0.16, 1, 0.3, 1)` once scrolled past `#story-track`, producing zero nav link shift.
- **Mobile Navbar & Drawer (`< 1024px`):** Transparent overlay inside `#story-track` defaulting to Bordeaux `#6B1426` (`data-header-tone="light"`) on Beat 1, Beat 2, Beat 3 bright sky, `#faq`, `#contatti`, and open drawer, switching to `#FFFFFF` (`dark`) only when the sampled top video luminance is genuinely dark (`isTopZoneDark()`). Past `#story-track`, restores solid `#FFFFFF` bar with scroll-down hide / scroll-up reveal; gapless `100dvh` `#mobile-drawer` with `44×44px` `#FFFFFF` square 2-line-to-X toggle and hard DOM + Lenis + keyboard scroll lock.

## 5. Changelog
- **Initial Scaffold through Hero Reconstruction:** Established multi-page Vite + Three.js + Lenis + Motion One site, single-frame nearest sampling, fixed transparent mobile navbar, hard drawer scroll lock, and minimalist 3-beat Hero.
- **Floating CTA Removal, Dual 9:16/16:9 Pipeline & Lower-Third Scrims:** Removed `#floating-cta`, gated `#nav-desktop-cta` past `#story-track` with zero nav shift, added `#scroll-cue`, wired dual `desktop` (`.webp`) / `mobile` (`.jpg`) sources in `FRAME_CONFIG`, and shifted Beat 3 to lower-third/foreground zones with `uScrimBottom`.
- **Mobile Beat 1 Upper-Facade Placement & Bordeaux Default Navbar:** Decoupled mobile Beat 1 (`top-[35%]` upper-middle facade, `0.0` dark scrims, `#6B1426`/`#1E1B1C` polarity) from desktop Beat 1, set mobile Beat 1 navbar default to Bordeaux `#6B1426`, and synced adaptive navbar polarity via `isTopZoneDark()` luminance sampling.
- **Repository `.gitignore`:** Added `.gitignore` excluding `node_modules/`, `dist/`, `.vite/`, raw `.mp4` source video (`axa_desktop_full.mp4`), local `.agents/` skill bundles, `.taste-skill/`, env files, logs, and OS/editor artifacts.
