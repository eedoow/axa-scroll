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
│   ├── assets/                 # Copied brand logos/favicon from /docs/assets and fleet renders (assets/fleet/*.webp)
│   └── frames/
│       ├── desktop/            # 149 16:9 WebP frames (frame_001.webp .. frame_149.webp)
│       └── mobile/             # 149 9:16 JPEG frames (frame_001.jpg .. frame_149.jpg)
├── src/
│   ├── css/
│   │   └── main.css            # Fixed/transparent header contrast, scroll cue, desktop CTA, scroll lock, 2-line morph
│   └── js/
│       ├── main.js             # Unified Lenis + WebGL + chapter + transit rail + nav rAF orchestrator
│       ├── webgl-sequence.js   # Dual mobile/desktop sequence engine, Frame 1 preload & sequential decoder
│       ├── animations.js       # 3-beat scroll-synced chapter timeline & #scroll-cue dismissal
│       ├── transit-rail.js     # Scroll-Driven Transit Rail (#tempi / #transit) with cached layout reads
│       ├── fleet.js            # Interactive Fleet & Payload selector (#flotta / #fleet) & quote-form bridge
│       ├── company.js          # Operational Manifesto (#azienda / #company), SVG scroll scrub & Europe/Rome live hours
│       ├── faq.js              # Editorial 4-item FAQ accordion & data-faq-state ("idle"/"open") controller
│       ├── contact.js          # Solid-Bordeaux #contatti/#contacts quote form, ON/OFF switch, validation & sheet motion
│       ├── navigation.js       # Post-Hero desktop CTA gating, adaptive mobile header, hard scroll lock, 2-line drawer
│       ├── form.js             # Legacy quote module (superseded by contact.js)
│       ├── van-3d-model.js     # Dev-only procedural 3.5t box van model + disposeGroup()
│       └── preview-van.js      # Dev-only OrbitControls sandbox viewer for preview-van.html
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
  - Orientation/resize changes crossing portrait/landscape cancel pending requests cleanly via a generation counter + `AbortController`, paint Frame 1 of the new source first, then resume strictly sequential loading starting from the active scroll frame.
- **Frame 1 Priority & Strictly Sequential Loader:**
  - Media-queried `<link rel="preload" as="image" fetchpriority="high">` in `index.html` and `en/index.html` preloads only Frame 1 for the active viewport (`mobile/frame_001.jpg?v=20261206-m1` or `desktop/frame_001.webp?v=20261206-d1`).
  - Frame 1 decodes via `fetchPriority: 'high'` and renders immediately to `texA`; `requestIdleCallback` (`150ms` `setTimeout` fallback) yields before entering a single-in-flight (`concurrency = 1`) sequential loop across Frames 2–149.
  - Stops cleanly after Frame 1 on `prefers-reduced-motion: reduce` or `navigator.connection?.saveData === true`.
  - Fast scrolling prioritizes the current `targetIndex` in the single sequential slot while holding the nearest cached frame to avoid blank flashes.
- **Mobile-First Stage & Directional Scrims:**
  - `#story-track` (`380vh`) houses the sticky stage (`top-0 h-[100dvh]` mobile; `lg:top-[var(--header-height)] lg:h-[calc(100dvh-var(--header-height))]` desktop).
  - Beat 1 (`0.00–0.22`, exit `0.18–0.24`):
    - Mobile (`< 1024px`): Upper-middle bright warehouse facade (`top-[35%]`, inner `-translate-y-1/2 px-6`) above the doorway lintel with all dark WebGL scrims at `0.0` and light-surface polarity (`#6B1426` H1, `#1E1B1C` subtitle, `#6B1426`/`#F7E396` CTA hover `#9E3B50`).
    - Desktop (`>= 1024px`): Lower-middle left concrete column (`lg:left-12 lg:max-w-[390px] xl:max-w-md`) over `uScrimLeft` (`~0.75` left `~48%`) with white H1/subtitle and `#F7E396`/`#1E1B1C` CTA.
  - Industrial Scroll Cue (`#scroll-cue`): `36px` `1px` vertical track + sliding `#F7E396` segment (`1.8s cubic-bezier(0.16, 1, 0.3, 1)`) + `SCORRI`/`SCROLL`; bottom-center on mobile, bottom-right on desktop; fades permanently when `progress > 0.02`.
  - Beat 2 (`0.28–0.56`): Centered left-aligned inside white cargo wall; all dark scrims (`uScrim`, `uScrimLeft`, `uScrimTop`, `uScrimBottom`) animated to `0.0`; `#6B1426` H2 + `#1E1B1C` spec line.
  - Beat 3 (`0.64–0.95`): Lower-third/lower-left foreground (`bottom-10`) over `uScrimBottom` (`~0.80` lower `~42%` mobile; `~0.78` lower `~36%` desktop), keeping the truck silhouette unobstructed; soft S-curved bottom dissolve (`0.88–0.99`) confined to the lower `40%` (`vUv.y >= 0.60`) into `#FAF8F8` (`#tempi` / `#transit`) with exact sRGB-to-linear matching and no top seam border.
- **Reduced Motion:** Collapses `#story-track` to `100dvh`, disables Lenis and `#scroll-cue`, freezes frame 1 with Beat 1 scrim, and displays Beat 1 statically.

## 4. Scroll-Driven Transit Rail (`#tempi` / `#transit` & `src/js/transit-rail.js`)
- **Placement & Surface:** Inserted immediately after `#story-track` and before `#faq` on `#FAF8F8` (`bg-axa-alt`) with `1px` structural hairlines (`rgba(30, 27, 28, 0.12)`) between rows and no top seam border.
- **Mobile (`< 1024px`):** Natural vertical flow without sticky scroll-trapping; continuous `1px` vertical gutter hairline with GPU `scaleY` `#6B1426` fill activating four sharp `6px` square nodes as scroll passes each tier.
- **Desktop (`>= 1024px`):** `260vh` container with a `calc(100dvh - var(--header-height))` sticky 12-column top-aligned grid (`lg:items-start`; 5 cols left aligned to row 1 top padding: H2, descriptor, oversized `Montserrat ExtraBold` masked tier readout `clamp(4.25rem, 6.5vw, 5.75rem)` / `leading-[0.98]` with `cubic-bezier(0.16, 1, 0.3, 1)` vertical slide, and horizontal `scaleX` rail with four interactive `10×10px` sharp square `<button>` nodes inside `>= 48×48px` targets with uppercase monospace micro-labels `A/A`, `24H`, `48H`, `350`; 7 cols right: four hairline-separated operational rows locking `#6B1426` title, `#1E1B1C` body, and `2px` `#6B1426` left border when active, `40%` opacity when inactive and `100%` on hover/focus-visible).
- **Bottom Bridge & Reduced Motion:** Includes `[data-bridge="fleet"]` anchor scrolling via Lenis to `#flotta` / `#fleet`. Under `prefers-reduced-motion: reduce`, collapses desktop height to `auto`, disables pinning/scrubbing, and renders all four tiers statically at `100%` opacity in a 2×2 desktop grid / 1-column mobile stack.

## 5. Fleet & Payload Selector (`#flotta` / `#fleet` & `src/js/fleet.js` — 2D Only)
- **Placement & Surface:** Inserted between `#tempi` / `#transit` and `#faq` on Pure White (`#FFFFFF`) with a `1px` top hairline (`rgba(30, 27, 28, 0.12)`). Permanently 2D WebP only (`public/assets/fleet/standard.webp`, `refrigerato.webp`, `centinato.webp`, `motrice.webp` via `import.meta.env.BASE_URL`); Three.js remains strictly scoped to Hero `#story-track`.
- **Global Non-Mutating Weight State & Architectural Dispatch Readout:** Single global weight (`100–3500 kg`, step `100 kg`, default `1.000 kg` / `1,000 kg`, thumb-only `2px` `#6B1426` `:focus-visible` ring). Vehicle selection (`standard`, `refrigerato`, `centinato`, `motrice`) never alters slider weight, and slider changes never override the selected vehicle tab—instead updating a fixed-height `#FAF8F8` architectural readout strip (`1px` top/bottom hairlines, `3px` Bordeaux left bar, `#9E3B50` `11px` micro-label, `20px/24px` Montserrat ExtraBold `#6B1426` estimate) with an `aria-live="polite" aria-atomic="true"` wrapper and a GPU `200ms` micro-transition (`translateY 6px -> 0`, `opacity 0.4 -> 1`) firing only when the estimate string changes.
- **Double-Buffered Stage & Synced Cycling Spec Strip:** Two stacked lazy-loaded `16:9` `<img>` layers inside a frameless `1px` ground-hairline stage decode before cross-gliding (`-28px` / `340ms` out, `+32px -> 0` / `380ms` in, `cubic-bezier(0.16, 1, 0.3, 1)`). A single `14px` `#F7E396`/`#6B1426` indicator dot glides via GPU `transform` across per-vehicle `(x%, y%)` coordinates (`cab`, `body`, `axle`) in sync with an auto-cycling (`3.8s`) fixed-height spec strip and 3 clickable `1px` progress buttons (`>= 44px` tap target, paused on hover/focus/out-of-view and static on phrase 1 under `prefers-reduced-motion`).
- **Quote Form Bridge:** `[data-fleet-bridge]` scrolls via Lenis to `#contatti` / `#contacts`, pre-selects `#field-service` (`standard`, `refrigerated`, `curtainsider`, `heavy`), opens `#advanced-details-panel` via `axa:open-advanced`, populates `#adv-weight` (no upper limit) while updating `#advanced-count`, and applies a transient `1px` Cream Yellow `.quote-bridge-cue` inset border.

## 6. Operational Manifesto (`#azienda` / `#company` & `src/js/company.js`)
- **Placement & Surface:** Inserted immediately after `#flotta` / `#fleet` and before `#faq` using a seamless vertical gradient (`linear-gradient(180deg, #FFFFFF 0%, #FAF8F8 16%, #FAF8F8 84%, #FFFFFF 100%)`) with `py-24 md:py-36` negative space and zero top/bottom seam borders.
- **Strict 2-Font Highlight System:** Understated `11px` uppercase monospace `<h2>` (`+0.18em` tracking, `#1E1B1C/[0.62]`) above one continuous `max-w-6xl` paragraph (`Inter 400`, `16px`/`22px`, `leading-[2.05]`/`[2.15]`, `#1E1B1C/[0.68]`). All 10 highlighted spans render in pure ink black (`#111011`) with zero underlines using strictly two font families: non-blocking `Cormorant Garamond 400 italic` (`lining-nums` for `2025`, `Formigine (MO)`, `serietà`/`integrity`, `puntualità`/`punctuality`, `copertura integrativa sul valore dichiarato`/`declared-value supplemental coverage`, `trasloco`/`relocation`, `sgombero`/`clearance`) and `ui-monospace` (`350\u2009mq`/`350\u2009sqm` with `0.72em` unit, `GPS`, `POD`).
- **Editorial Header Rule & Margin Anchoring:** Single `1px` horizontal hairline (`#1E1B1C` @ `16%`) on the eyebrow row scrubbing `scaleX(0 -> 1)` into a flush `6×6px` Bordeaux (`#6B1426`) square anchor at the right edge of the `max-w-6xl` container. Rotated Formigine coordinates (`44.573° N · 10.848° E — FORMIGINE, MO`) anchor along the outer left edge of the text container on desktop and tuck directly under the eyebrow on mobile.
- **Scroll Reveal & Europe/Rome Live Hours:** Unified Lenis + rAF loop drives rule `scaleX`, anchor opacity, paragraph opacity (`0.45 -> 1`), and staggered token entrances (`opacity 0.25 -> 1`, `translateY 8px -> 0`), with static `prefers-reduced-motion` fallback. Evaluates `Europe/Rome` weekday/time via `Intl.DateTimeFormat` (`hourCycle: 'h23'`) against Mon–Fri `08:00–20:00` and Sat `08:00–12:00`, locking the `6×6px` Bordeaux square to line 1 (`items-start`, `margin-top: 5px`) beside `Via Domenico Vandelli 46, 41043 Formigine (MO)`.

## 7. Editorial FAQ (`#faq` & `src/js/faq.js`)
- **Verified 4-Item Set & Layout:** Pure White (`#FFFFFF`) section (`py-20 md:py-32`) with a 12-column desktop split (`lg:col-span-4 lg:sticky lg:top-28` H2 + concise graphite descriptor + sculptural `"?"`/`"!"` pair; `lg:col-span-8` 4 hairline-separated rows matching `FAQPage` JSON-LD across `/` and `/en/`) covering payloads/`> 1,300 kg`, cargo bay dimensions (zero invented metrics), statutory + supplemental insurance, and `350 sqm` Formigine warehousing/deferred delivery.
- **Single-Open Accordion (`src/js/faq.js`):** `<button type="button" aria-expanded aria-controls>` inside `<h3>` (`>= 48px` tap target, `:focus-visible`-only `#6B1426` outline with zero click/tap focus box) toggling single-open `grid-template-rows: 0fr -> 1fr` expansion (`320ms cubic-bezier(0.16, 1, 0.3, 1)`), balanced vertical answer spacing (`pt-1 pb-7 md:pt-2 md:pb-8`), Bordeaux top-border `scaleX` sweep, `2px` `"+"` to `"−"` bar morph, and `prefers-reduced-motion` static fallback.
- **State-Synced Sculptural "?" / "!" Pair:** Removed scattered edge margin SVGs and scroll-linked parallax/dashoffset logic. Placed a responsive `aria-hidden` typographic `"?"` (Cormorant Garamond Italic silhouette) and `"!"` (Montserrat ExtraBold silhouette) SVG pair directly inside `.faq-header-col` (`44px` mobile header row beside H2; `144px` desktop sticky column beneath subtitle), cross-fading active solid `#6B1426` + `#F7E396` dot vs recessed `2px` `#1E1B1C/26` outline (`scale(0.92) translateY(4px)`) via GPU `opacity`/`transform` driven by `#faq[data-faq-state="idle"|"open"]`.

## 8. Solid-Bordeaux Contacts, Underline Form & Legal Footer (`#contatti` / `#contacts` & `src/js/contact.js`)
- **Layered-Sheet Transitions:** `#contatti` / `#contacts` wraps a flat, solid `#6B1426` architectural sheet (`rounded-t-[16px] md:rounded-t-[24px]`, `0 -20px 48px -16px rgba(30,27,28,0.22)` upward shadow, `1px` top rim highlight; zero background grid or card-in-card boxes) over `#FFFFFF` (`#faq`), rising `translateY(18px -> 0)` on desktop inside the unified Lenis + rAF loop (static under `prefers-reduced-motion`) and meeting the `#3E0B16` Footer across a single `1px` hairline (`rgba(255,255,255,0.14)`).
- **Single-DOM Responsive Ordering & Underline Inputs:** DOM order (`Direct Contacts` -> `Quote Form` -> `Lazy Map`) renders Contacts-first (`CONTATTI` / `CONTACTS`) above the form (`Richiedi un preventivo` / `Request a quote`) on mobile (`< 1024px`) and maps via CSS Grid (`lg:grid-cols-12 lg:grid-rows-[auto_1fr]`) on desktop (`>= 1024px`) to place H2 (`CONTATTI` / `CONTACTS`), unboxed hairline-separated Direct Contacts, and the `260px` lazy-loaded Google Maps `<iframe>` (`loading="lazy"`) in the left 5 columns alongside the unboxed 7-column form (`Richiedi un preventivo` / `Request a quote` heading) on the right. All inputs/select/textarea use underline-only `1.5px` white bottom borders (`#F7E396` focus bar, `16px` font-size, `>= 48px` tap height, `color-scheme: dark`).
- **Inline ON/OFF Switch & Validation:** `<button role="switch" aria-checked="false" aria-controls="advanced-details-panel">` sits directly above GDPR consent and the `#F7E396` Submit CTA, expanding `#advanced-details-panel` inline via `grid-template-rows: 0fr -> 1fr` (`260ms`, instant under `prefers-reduced-motion`) without layout conflicts; `src/js/contact.js` sanitizes inputs, validates required fields + positive numeric load fields (no weight cap) with `aria-describedby` + `aria-live="polite"`, and integrates with `#flotta` bridge.
- **Legal Footer:** Populated verified AXA Trasporti S.R.L. details (`Via Domenico Vandelli 46, 41043 Formigine (MO)`, P.IVA `04186910362`, SDI `SUBM70N`, REA `MO-450410`, PEC `axatrasportisrl@pec.it`, `axatrasporti@gmail.com`, `366 2576625 · 333 4722220`, WhatsApp `+39 333 1154035`) with all placeholders removed.

## 9. Header, Gated Desktop CTA & Hard-Locked Mobile Drawer (`src/js/navigation.js`)
- **Floating CTA Removed:** Permanently removed `#floating-cta` and its `inView` observer.
- **Post-Hero Desktop Navbar CTA (`>= 1024px`):** `#nav-desktop-cta` stays in flex flow (`opacity-0 pointer-events-none translate-y-1.5`) inside `#story-track` and reveals with `240ms cubic-bezier(0.16, 1, 0.3, 1)` once scrolled past `#story-track`, producing zero nav link shift.
- **Mobile Navbar & Drawer (`< 1024px`):** Transparent overlay inside `#story-track` defaulting to Bordeaux `#6B1426` (`data-header-tone="light"`) on Beat 1, Beat 2, Beat 3 bright sky, `#faq`, `#contatti`, and open drawer, switching to `#FFFFFF` (`dark`) only when the sampled top video luminance is genuinely dark (`isTopZoneDark()`). Past `#story-track`, restores solid `#FFFFFF` bar with scroll-down hide / scroll-up reveal; gapless `100dvh` `#mobile-drawer` with `44×44px` `#FFFFFF` square 2-line-to-X toggle and hard DOM + Lenis + keyboard scroll lock.

## 10. Permanent Engineering Baseline (Mandatory for All Future Features)
1. **Performance & FCP:** Zero unapproved third-party dependencies, zero render-blocking scripts/stylesheets, zero duplicate scroll listeners; all scroll-driven updates run inside the unified Lenis + `requestAnimationFrame` loop (`src/js/main.js`), animate strictly GPU-composited properties (`transform`, `opacity`, `clip-path`), batch DOM reads before writes, and cache layout measurements on debounced resize / `ResizeObserver`.
2. **Accessibility (WCAG 2.1 AA):** Semantic landmarks (`<section>`, `aria-labelledby`), native `<button type="button">` controls with `aria-current="step"` where applicable and visible `:focus-visible` outlines, >= 4.5:1 text contrast, non-trapped keyboard focus, and complete `prefers-reduced-motion` static fallbacks.
3. **Security:** Zero `innerHTML`/`outerHTML` with dynamic values (use `textContent`, `classList`, `dataset` only), zero inline event handlers (`onclick`), strict CSP-compatible scripts (no `eval` or `Function`), and regex-validated internal anchor navigation (`^#[A-Za-z][A-Za-z0-9_-]*$`).
4. **Brand & Copy Guardrails:** Zero B2B/B2C terminology, zero invented metrics/claims, zero numeric prefixes (`01/02/03`), zero cards, zero glassmorphism/blur/drop-shadow glows.

## 11. Changelog
- **Initial Scaffold through Hero Reconstruction:** Established multi-page Vite + Three.js + Lenis + Motion One site, single-frame nearest sampling, fixed transparent mobile navbar, hard drawer scroll lock, and minimalist 3-beat Hero.
- **Floating CTA Removal, Dual 9:16/16:9 Pipeline & Lower-Third Scrims:** Removed `#floating-cta`, gated `#nav-desktop-cta` past `#story-track` with zero nav shift, added `#scroll-cue`, wired dual `desktop` (`.webp`) / `mobile` (`.jpg`) sources in `FRAME_CONFIG`, and shifted Beat 3 to lower-third/foreground zones with `uScrimBottom`.
- **Mobile Beat 1 Upper-Facade Placement & Bordeaux Default Navbar:** Decoupled mobile Beat 1 (`top-[35%]` upper-middle facade, `0.0` dark scrims, `#6B1426`/`#1E1B1C` polarity) from desktop Beat 1, set mobile Beat 1 navbar default to Bordeaux `#6B1426`, and synced adaptive navbar polarity via `isTopZoneDark()` luminance sampling.
- **Repository `.gitignore`:** Added `.gitignore` excluding `node_modules/`, `dist/`, `.vite/`, raw `.mp4` source video (`axa_desktop_full.mp4`), local `.agents/` skill bundles, `.taste-skill/`, env files, logs, and OS/editor artifacts.
- **Frame 1 Priority & Sequential Loader:** Added media-queried Frame 1 preload tags in `index.html` and `en/index.html` and replaced parallel 4-worker decoding in `src/js/webgl-sequence.js` with idle-yielded strictly sequential (`concurrency = 1`) loading, Data Saver guard, and dynamic scrub prioritization to maximize FCP/LCP.
- **Scroll-Driven Transit Rail (`#tempi` / `#transit`):** Added bilingual `#tempi` / `#transit` section (`src/js/transit-rail.js`, `src/css/main.css`) driven by cached layout measurements in the unified `main.js` rAF loop, top-aligned (`items-start`) desktop sticky grid with oversized `4.25rem–5.75rem` masked tier readout, `10×10px` square `<button>` rail nodes with `A/A` / `24H` / `48H` / `350` micro-labels, mobile `scaleY` gutter rail, `[data-bridge="fleet"]` bridge, static reduced-motion 2×2 fallback, and formalized permanent FCP/a11y/security baseline.
- **Dev-Only 3.5t Van Sandbox (`preview-van.html`, `src/js/van-3d-model.js`, `src/js/preview-van.js`):** Added unbundled OrbitControls inspection sandbox with brand materials, zero-gap cab/cargo alignment, `Y = 0` ground contact, keyboard presets (`1`/`2`/`3`/`R`), and `disposeGroup()` teardown without altering `vite.config.js` or `dist/`.
- **Interactive Fleet & Payload Selector (`#flotta` / `#fleet`, `src/js/fleet.js`):** Moved Fleet to permanent 2D-only architecture (removed all 3D fleet hooks), added non-mutating global weight state with honest `(vehicle, weight)` dispatch badges, double-buffered WebP cross-glide on a `1px` ground hairline, and a `3.8s` auto-cycling/interactive spec strip synced to a single `#F7E396`/`#6B1426` indicator dot.
- **Refrigerated Van Asset Fix (`public/assets/fleet/refrigerato.webp`, `src/js/fleet.js`):** Replaced the mis-exported truck graphic in `public/assets/fleet/refrigerato.webp` with the refrigerated 3.5t van render (matching `refrigerato.jfif` on a pure `#FFFFFF` ground) and aligned `VEHICLE_ANCHORS.refrigerato` so the indicator dot lands accurately on cab, insulated box, and rear axle.
- **Architectural Dispatch Readout Block (`#flotta` / `#fleet`, `src/js/fleet.js`):** Elevated the small Bordeaux dispatch pill into a fixed-height `#FAF8F8` readout strip (`1px` hairlines, `3px` Bordeaux left accent, `#9E3B50` label, `20px/24px` `#6B1426` ExtraBold result) with a `200ms` change-only GPU micro-transition so the estimator output reads as the primary calculated result with zero layout shift.
- **Operational Manifesto Refactor (`#azienda` / `#company`, `src/js/company.js`):** Refined to a strict 2-font pure-black (`#111011`) highlight system (`Cormorant Garamond 400 italic` `lining-nums` + `ui-monospace`), revised verified copy (`serietà`/`integrity`, `puntualità`/`punctuality`, `copertura integrativa sul valore dichiarato`), `max-w-6xl` layout with inline eyebrow `scaleX` horizontal rule + flush `6×6px` Bordeaux square, left-container coordinate anchoring, and `items-start` mobile status square alignment.
- **Solid-Bordeaux Unboxed Contacts & Inline Switch Refactor (`#contatti` / `#contacts`, `src/js/contact.js`):** Stripped the blueprint grid, eyebrow, redundant live-hours pill, card-in-card borders, dashed slot box, and map click facade in favor of a flat solid `#6B1426` editorial layout with underline-only inputs, tactile `role="switch"` inline `grid-template-rows: 0fr -> 1fr` Advanced Details above GDPR/Submit, Contacts -> Form -> Map mobile order (5-col left Contacts+Map / 7-col right Form on desktop), and default `loading="lazy"` Google Maps `<iframe>`.
- **Editorial `#faq` State-Synced Typographic Pair (`index.html`, `en/index.html`, `src/js/faq.js`, `src/css/main.css`):** Replaced scattered viewport-edge SVGs and scroll-linked parallax with a grid-aligned sculptural `"?"` / `"!"` SVG pair inside `.faq-header-col` driven by `data-faq-state="idle"|"open"` via GPU `opacity`/`transform` layers, restricted the `#6B1426` focus ring to `:focus-visible`, sharpened the `"+" -> "−"` bars to `2px`, and added answer top breathing room so the composition stays bold, legible, and free of edge clipping or tap-focus artifacts.
