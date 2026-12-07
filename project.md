# Project Overview — AXA Trasporti & Logistica

## Purpose
Bilingual (Italian root `/`, English `/en/`) scroll-driven website for **AXA Trasporti & Logistica**, built with **Three.js (WebGL)**, **Lenis**, **Motion One**, and **Tailwind CSS v3** on **Vite**.

## Key Deliverables
1. **Dual 9:16 / 16:9 WebGL Sequence Engine (`src/js/main.js`, `src/js/webgl-sequence.js`)**
   - `380vh` sticky WebGL stage driven by Lenis + exponential damping in one unified `requestAnimationFrame` loop.
   - Dual disk-verified `FRAME_CONFIG` (`desktop`: `149` 16:9 `.webp` frames in `public/frames/desktop/`; `mobile`: `149` 9:16 `.jpg` frames in `public/frames/mobile/` with automatic fallback to `desktop` if unavailable).
   - Media-queried Frame 1 preload + idle-yielded sequential (`concurrency = 1`) loading with Data Saver / reduced-motion guards, dynamic scrub priority, crisp `Math.round(exactFrame)` sampling, and clean portrait/landscape swap on resize/orientation change.
2. **Mobile-First 3-Beat Choreography (`src/js/animations.js`)**
   - Beat 1 (`0.00–0.22`): Upper-middle facade mobile (`top-[35%]` above bay doorway, `0.0` dark scrims, `#6B1426`/`#1E1B1C` polarity) / left concrete wall desktop over `uScrimLeft` (`0.75`), plus `1px` hairline `#scroll-cue` (`SCORRI` / `SCROLL`) fading out at `progress > 0.02`.
   - Beat 2 (`0.28–0.56`): White cargo wall editorial canvas (`0.0` dark scrims, `#6B1426` H2 + `#1E1B1C` spec line).
   - Beat 3 (`0.64–0.95`, dissolve `0.92–0.98`): Lower-third/lower-left foreground over `uScrimBottom` (`0.80` mobile / `0.78` desktop), keeping the cruising truck profile clear above the copy.
3. **Scroll-Driven Transit Rail (`#tempi` / `#transit`, `src/js/transit-rail.js`)**
   - Placed between `#story-track` and `#flotta` / `#fleet` on `#FAF8F8` (`bg-axa-alt`) with `1px` hairlines (`rgba(30, 27, 28, 0.12)`), covering the four operational tiers (`A/A`, `12–24H`, `48H`, `350 MQ`) and `[data-bridge="fleet"]` bridge link scrolling via Lenis to `#flotta` / `#fleet`.
   - Mobile (`< 1024px`): Non-sticky vertical flow with GPU `scaleY` Bordeaux gutter hairline activating four `6px` square nodes.
   - Desktop (`>= 1024px`): `260vh` top-aligned (`items-start`) sticky 12-column stage synchronized to the unified Lenis + rAF loop with enlarged masked tier readout (`clamp(4.25rem, 6.5vw, 5.75rem)`), interactive `10×10px` `scaleX` rail nodes (`<button>` with `aria-current="step"` and `A/A`, `24H`, `48H`, `350` monospace micro-labels), and static 2×2 reduced-motion fallback.
4. **Fleet & Payload Selector (`#flotta` / `#fleet`, `src/js/fleet.js` — 2D Only)**
   - Placed between `#tempi` / `#transit` and `#faq` on `#FFFFFF` with a `1px` top hairline. Pairs a unified 4-vehicle selector (`standard`, `refrigerato`, `centinato`, `motrice`) with non-mutating global `100–3500 kg` slider state, thumb-only `:focus-visible` styling, a fixed-height `#FAF8F8` architectural dispatch readout block (`3px` Bordeaux left bar, `20px/24px` Montserrat ExtraBold estimate with change-only `200ms` GPU micro-transition), double-buffered transparent `16:9` WebPs (`public/assets/fleet/*.webp` via Vite `BASE_URL`) grounded on a `1px` tire hairline, a single `#F7E396`/`#6B1426` dot synced to a `3.8s` cycling spec strip with 3 clickable progress bars, and the `#contatti` / `#contacts` quote-form bridge.
5. **Operational Manifesto (`#azienda` / `#company`, `src/js/company.js`)**
   - Placed between `#flotta` / `#fleet` and `#faq` with a seamless `#FFFFFF <-> #FAF8F8` vertical gradient (`py-24 md:py-36`) inside a `max-w-6xl` layout. Features one continuous `Inter 400` editorial paragraph paired strictly with pure-black (`#111011`) highlights in `Cormorant Garamond 400 italic` (`lining-nums` for `2025`, `Formigine (MO)`, `serietà`/`integrity`, `puntualità`/`punctuality`, `copertura integrativa sul valore dichiarato`/`declared-value supplemental coverage`, `trasloco`/`relocation`, `sgombero`/`clearance`) and `ui-monospace` (`350\u2009mq`/`350\u2009sqm`, `GPS`, `POD`), with zero underlines and zero heavy display fonts.
   - Framed by an inline eyebrow `1px` `scaleX` horizontal hairline terminating flush into a `6×6px` Bordeaux square anchor, container-aligned Formigine coordinates (`44.573° N · 10.848° E — FORMIGINE, MO`), and a live `Europe/Rome` operating hours footer strip (`items-start` `6×6px` Bordeaux square, `Mon–Fri 08:00–20:00`, `Sat 08:00–12:00`, `Via Domenico Vandelli 46, 41043 Formigine (MO)`).
6. **Gated Desktop CTA, Post-Hero Mobile Navbar & Gapless Drawer (`src/js/navigation.js`)**
   - Removed bottom-right floating CTA; desktop `#nav-desktop-cta` reveals smoothly after `#story-track` without nav shift.
   - Transparent adaptive mobile header inside `#story-track` (defaulting to `#6B1426` Bordeaux on Beat 1/2/3 bright zones, switching to `#FFFFFF` only over dark top video frames via `isTopZoneDark()`) transitioning to solid `#FFFFFF` auto-hide/reveal past `#story-track`, plus gapless `100dvh` drawer with hard scroll lock.
7. **Editorial FAQ, Solid-Bordeaux Quote & Legal Footer (`src/js/faq.js`, `src/js/contact.js`)**
   - Asymmetric 12-column `#faq` (sticky desktop header + 4-item hairline accordion synced to `FAQPage` JSON-LD across `/` and `/en/`) using `grid-template-rows: 0fr -> 1fr`, single-open state, `:focus-visible`-only `#6B1426` focus ring, Bordeaux top-hairline `scaleX` sweep, `2px` `"+"` to `"−"` bar morph, and a state-synced sculptural `"?"`/`"!"` typographic SVG pair (`data-faq-state="idle"|"open"`) inside the mobile header / desktop left column.
   - Flat solid `#6B1426` layered-sheet `#contatti` / `#contacts` section transitioning into a `#3E0B16` hairline-joined Footer.
   - Single-DOM 12-column editorial layout (mobile: Contacts -> Quote Form -> Map; desktop: 5-col left unboxed Contacts + `260px` lazy-loaded Google Maps `<iframe>`, 7-col right unboxed underline-only Quote Form) with tactile `role="switch"` inline `0fr -> 1fr` Advanced Details strictly above GDPR/Submit, `#flotta` bridge pre-fill (`standard`, `refrigerated`, `curtainsider`, `heavy`), and strict input sanitization/validation.

## Legal & Contact Data Status
All placeholder attributes and pending comments have been removed; verified AXA Trasporti S.R.L. legal, fiscal (P.IVA `04186910362`, SDI `SUBM70N`, REA `MO-450410`), PEC, email, phone, address, and operating hours are live across both `/` and `/en/`.
