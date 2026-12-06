import * as THREE from 'three';

export const FRAME_CONFIG = {
  hasMobileFrames: true,
  mobileBreakpoint: 768,
  desktop: {
    dir: 'frames/desktop/',
    prefix: 'frame_',
    suffix: '.webp',
    startIndex: 1,
    padLength: 3,
    totalFrames: 149,
    version: '20261206-d1',
  },
  mobile: {
    dir: 'frames/mobile/',
    prefix: 'frame_',
    suffix: '.jpg',
    startIndex: 1,
    padLength: 3,
    totalFrames: 149,
    version: '20261206-m1',
  },
};

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    // Flip Y in shader so HTMLImageElement uploads consistently with flipY = false
    vUv = vec2(uv.x, 1.0 - uv.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uTextureA;
  uniform float uHasTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform vec2 uPointer;
  uniform float uOverscan;
  uniform float uScrim;
  uniform float uScrimLeft;
  uniform float uScrimTop;
  uniform float uScrimBottom;
  uniform float uScrimBottomSpan;
  uniform float uHeaderScrim;
  uniform float uBottomDissolve;

  varying vec2 vUv;

  vec2 computeCoverUv(vec2 uv, vec2 screenRes, vec2 imageRes) {
    float screenAspect = screenRes.x / max(screenRes.y, 1.0);
    float imageAspect = imageRes.x / max(imageRes.y, 1.0);
    vec2 coverUv = uv;

    if (screenAspect > imageAspect) {
      coverUv.y = (uv.y - 0.5) * (imageAspect / screenAspect) + 0.5;
    } else {
      coverUv.x = (uv.x - 0.5) * (screenAspect / imageAspect) + 0.5;
    }
    return coverUv;
  }

  vec3 srgbToLinear(vec3 c) {
    vec3 low = c / 12.92;
    vec3 high = pow((c + 0.055) / 1.055, vec3(2.4));
    return mix(high, low, lessThanEqual(c, vec3(0.04045)));
  }

  void main() {
    vec3 darkLinear = srgbToLinear(vec3(30.0, 27.0, 28.0) / 255.0);
    vec3 altLinear = srgbToLinear(vec3(250.0, 248.0, 248.0) / 255.0);

    if (uHasTexture < 0.5) {
      gl_FragColor = vec4(darkLinear, 1.0);
      #include <colorspace_fragment>
      return;
    }

    vec2 centeredUv = (vUv - 0.5) * (1.0 - 2.0 * uOverscan) + 0.5;
    vec2 shiftedUv = centeredUv + uPointer * uOverscan;
    vec2 uv = clamp(computeCoverUv(shiftedUv, uResolution, uImageResolution), 0.0, 1.0);

    vec3 frameRgb = texture2D(uTextureA, uv).rgb;

    float leftMask = (1.0 - smoothstep(0.32, 0.48, vUv.x)) * uScrimLeft;
    float topMask = (1.0 - smoothstep(0.0, 0.36, vUv.y)) * uScrimTop;
    float bottomStart = 1.0 - max(uScrimBottomSpan, 0.01);
    float bottomScrimMask = smoothstep(bottomStart - 0.12, bottomStart + 0.14, vUv.y) * uScrimBottom;
    float headerMask = (1.0 - smoothstep(0.0, 0.16, vUv.y)) * uHeaderScrim;

    float darkAmount = clamp(
      max(max(uScrim, leftMask), max(max(topMask, bottomScrimMask), headerMask)),
      0.0,
      0.86
    );

    vec3 scrimmed = mix(frameRgb, darkLinear, darkAmount);
    float dissolve = clamp(uBottomDissolve, 0.0, 1.0);
    // Strictly confined to the bottom 40% (vUv.y >= 0.60) with zero wash-out above
    float fadeStart = mix(0.82, 0.60, dissolve);
    float verticalFeather = smoothstep(fadeStart, 0.985, vUv.y);
    verticalFeather = verticalFeather * verticalFeather * (3.0 - 2.0 * verticalFeather);
    float dissolveMask = verticalFeather * dissolve;
    vec3 finalRgb = mix(scrimmed, altLinear, dissolveMask);

    gl_FragColor = vec4(finalRgb, 1.0);
    #include <colorspace_fragment>
  }
`;

function smoothStep(edge0, edge1, x) {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

function resolveBaseUrl() {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function formatFrameUrl(sourceCfg, slotIndex) {
  const frameNumber = sourceCfg.startIndex + slotIndex;
  const padded = String(frameNumber).padStart(sourceCfg.padLength, '0');
  return `${resolveBaseUrl()}${sourceCfg.dir}${sourceCfg.prefix}${padded}${sourceCfg.suffix}?v=${sourceCfg.version}`;
}

function createPlaceholderTexture() {
  const pixel = new Uint8Array([30, 27, 28, 255]);
  const tex = new THREE.DataTexture(pixel, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function configureFrameTexture(tex) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function loadImageElement(url, signal, { fetchPriority } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    if (fetchPriority && 'fetchPriority' in img) {
      img.fetchPriority = fetchPriority;
    }

    let settled = false;
    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      signal?.removeEventListener('abort', onAbort);
    };

    const succeed = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(img);
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const onAbort = () => {
      img.src = '';
      fail(new DOMException('Aborted', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    img.onload = succeed;
    img.onerror = () => fail(new Error(`Failed to load image: ${url}`));
    img.src = url;

    if (typeof img.decode === 'function') {
      img
        .decode()
        .then(succeed)
        .catch(() => {
          // Wait for img.onload / img.onerror fallback if decode rejects early
        });
    }
  });
}

async function probeHttpStatus(url, signal) {
  try {
    const response = await fetch(url, { method: 'HEAD', signal, cache: 'default' });
    return response.status;
  } catch {
    return null;
  }
}

export function initWebGLSequence({
  canvasSelector = '#hero-canvas',
  reducedMotion = false,
} = {}) {
  const canvas = document.querySelector(canvasSelector);
  if (!canvas) {
    return {
      update: () => {},
      getProgress: () => 0,
      getActiveSource: () => 'desktop',
      dispose: () => {},
    };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return {
      update: () => {},
      getProgress: () => 0,
      getActiveSource: () => 'desktop',
      dispose: () => {},
    };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x1e1b1c, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new THREE.PlaneGeometry(2, 2);

  const placeholderTex = createPlaceholderTexture();
  const texA = configureFrameTexture(new THREE.Texture());

  const supportsPointerParallax =
    !reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const uniforms = {
    uTextureA: { value: placeholderTex },
    uHasTexture: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uImageResolution: { value: new THREE.Vector2(16, 9) },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uOverscan: { value: supportsPointerParallax ? 0.015 : 0.0 },
    uScrim: { value: 0.0 },
    uScrimLeft: { value: 0.0 },
    uScrimTop: { value: 0.0 },
    uScrimBottom: { value: 0.0 },
    uScrimBottomSpan: { value: 0.42 },
    uHeaderScrim: { value: 0.0 },
    uBottomDissolve: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    depthWrite: false,
    depthTest: false,
  });

  const quad = new THREE.Mesh(geometry, material);
  scene.add(quad);

  let mobileAvailable = Boolean(FRAME_CONFIG.hasMobileFrames);
  const resolveDesiredSource = () => {
    const isPortraitOrNarrow =
      window.innerWidth < FRAME_CONFIG.mobileBreakpoint || window.innerHeight > window.innerWidth;
    return mobileAvailable && isPortraitOrNarrow ? 'mobile' : 'desktop';
  };

  let activeSourceKey = resolveDesiredSource();
  let activeConfig = FRAME_CONFIG[activeSourceKey];
  let frames = new Array(Math.max(1, activeConfig.totalFrames)).fill(null);

  let disposed = false;
  let contextLost = false;
  let resizeTimer = 0;
  let abortController = new AbortController();
  let sequenceGen = 0;
  let idleKind = null;
  let idleHandle = 0;

  let smoothedProgress = 0;
  const targetPointer = new THREE.Vector2(0, 0);
  const currentPointer = new THREE.Vector2(0, 0);

  let currentIdxA = -1;
  let hasTexture = false;
  let dirty = true;
  let topZoneDark = false;

  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 8;
  probeCanvas.height = 2;
  const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
  const topDarkCache = new Map();

  const isTopZoneDark = (img, key) => {
    if (!probeCtx || !img) return false;
    if (topDarkCache.has(key)) return topDarkCache.get(key);
    try {
      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      if (!w || !h) return false;
      // Sample top 10% across left-to-center (where mobile brand lockup sits)
      probeCtx.drawImage(img, 0, 0, Math.floor(w * 0.6), Math.max(1, Math.floor(h * 0.1)), 0, 0, 8, 2);
      const data = probeCtx.getImageData(0, 0, 8, 2).data;
      let sum = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      }
      const isDark = sum / (pixels * 255) < 0.45;
      topDarkCache.set(key, isDark);
      return isDark;
    } catch {
      return false;
    }
  };

  const renderNow = () => {
    if (disposed || contextLost) return;
    renderer.render(scene, camera);
    dirty = false;
  };

  const updateCanvasSize = () => {
    if (disposed || contextLost) return;
    const width = Math.max(1, canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    uniforms.uResolution.value.set(width, height);
    dirty = true;
    renderNow();
  };

  const bindFrameImage = (img, idx) => {
    texA.image = img;
    texA.needsUpdate = true;
    uniforms.uTextureA.value = texA;
    uniforms.uImageResolution.value.set(
      img.naturalWidth || img.width || 16,
      img.naturalHeight || img.height || 9
    );
    uniforms.uHasTexture.value = 1.0;
    currentIdxA = idx;
    hasTexture = true;
    topZoneDark = isTopZoneDark(img, `${activeSourceKey}:${idx}`);
  };

  const getTargetFrameIndex = (total = activeConfig.totalFrames) => {
    const safeTotal = Math.max(1, total);
    const exactFrame = Math.min(Math.max(smoothedProgress, 0), 1) * (safeTotal - 1);
    return Math.min(safeTotal - 1, Math.max(0, Math.round(exactFrame)));
  };

  const findNearestDecodedIndex = (frameList, targetIndex) => {
    const len = frameList.length;
    for (let offset = 0; offset < len; offset += 1) {
      const lower = targetIndex - offset;
      if (lower >= 0 && frameList[lower]) return lower;
      const upper = targetIndex + offset;
      if (offset > 0 && upper < len && frameList[upper]) return upper;
    }
    return -1;
  };

  const syncFrameTexture = () => {
    if (!hasTexture) return false;

    const total = Math.max(1, activeConfig.totalFrames);
    const targetIndex = getTargetFrameIndex(total);

    if (frames[targetIndex]) {
      if (targetIndex !== currentIdxA) {
        bindFrameImage(frames[targetIndex], targetIndex);
        return true;
      }
      return false;
    }

    const nearestIndex = findNearestDecodedIndex(frames, targetIndex);
    if (nearestIndex !== -1 && nearestIndex !== currentIdxA) {
      bindFrameImage(frames[nearestIndex], nearestIndex);
      return true;
    }
    return false;
  };

  const updateScrimUniforms = (p) => {
    const isDesktop = window.innerWidth >= 1024;

    // Beat 1: 0.00-0.22 (exit 0.18-0.24)
    // Beat 2: 0.28-0.56 (all dark scrims 0.0)
    // Beat 3: 0.64-0.95 (bottom dissolve 0.86-1.00 into #FAF8F8)
    const beat1Weight = 1.0 - smoothStep(0.18, 0.26, p);
    const beat3Weight = smoothStep(0.58, 0.66, p) * (1.0 - smoothStep(0.88, 0.95, p));

    uniforms.uScrim.value = 0.0;
    uniforms.uScrimTop.value = 0.0;
    uniforms.uHeaderScrim.value = 0.0;

    if (isDesktop) {
      // Desktop Beat 1: left-side scrim ~0.75 over left ~48%; Beat 3: lower-left scrim ~0.78 over lower ~36%
      uniforms.uScrimLeft.value = 0.75 * beat1Weight;
      uniforms.uScrimBottom.value = 0.78 * beat3Weight;
      uniforms.uScrimBottomSpan.value = 0.36;
    } else {
      // Mobile Beat 1 & Beat 2: zero dark scrims (bright light-grey facade & white cargo box)
      // Mobile Beat 3: bottom-up ~0.80 over lower ~42%
      uniforms.uScrimLeft.value = 0.0;
      uniforms.uScrimBottom.value = 0.8 * beat3Weight;
      uniforms.uScrimBottomSpan.value = 0.42;
    }

    uniforms.uBottomDissolve.value = smoothStep(0.88, 0.99, p);
  };

  const update = (targetProgress, dt) => {
    if (disposed || contextLost) return;

    const clampedTarget = Math.min(Math.max(targetProgress, 0), 1);
    let changed = dirty;

    if (!reducedMotion) {
      const progressDelta = clampedTarget - smoothedProgress;
      if (Math.abs(progressDelta) < 0.0005) {
        if (smoothedProgress !== clampedTarget) {
          smoothedProgress = clampedTarget;
          changed = true;
        }
      } else {
        const alpha = 1 - Math.exp(-12 * Math.max(dt, 0));
        smoothedProgress += progressDelta * alpha;
        if (Math.abs(clampedTarget - smoothedProgress) < 0.0005) {
          smoothedProgress = clampedTarget;
        }
        changed = true;
      }

      if (supportsPointerParallax) {
        const dx = targetPointer.x - currentPointer.x;
        const dy = targetPointer.y - currentPointer.y;
        if (Math.abs(dx) < 0.0005 && Math.abs(dy) < 0.0005) {
          if (!currentPointer.equals(targetPointer)) {
            currentPointer.copy(targetPointer);
            changed = true;
          }
        } else {
          const ptrAlpha = 1 - Math.exp(-10 * Math.max(dt, 0));
          currentPointer.x += dx * ptrAlpha;
          currentPointer.y += dy * ptrAlpha;
          changed = true;
        }
        uniforms.uPointer.value.copy(currentPointer);
      }
    }

    if (changed) {
      updateScrimUniforms(smoothedProgress);
      syncFrameTexture();
      renderNow();
    } else if (syncFrameTexture()) {
      renderNow();
    }
  };

  const cancelIdleYield = () => {
    if (!idleHandle) return;
    if (idleKind === 'ric' && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleHandle);
    } else {
      window.clearTimeout(idleHandle);
    }
    idleKind = null;
    idleHandle = 0;
  };

  const waitForIdle = (gen, signal) =>
    new Promise((resolve) => {
      if (disposed || signal.aborted || gen !== sequenceGen) {
        resolve(false);
        return;
      }

      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener('abort', onAbort);
        cancelIdleYield();
        resolve(ok && !disposed && !signal.aborted && gen === sequenceGen);
      };

      const onAbort = () => finish(false);
      signal.addEventListener('abort', onAbort, { once: true });

      if (typeof window.requestIdleCallback === 'function') {
        idleKind = 'ric';
        idleHandle = window.requestIdleCallback(() => finish(true), { timeout: 300 });
      } else {
        idleKind = 'timeout';
        idleHandle = window.setTimeout(() => finish(true), 150);
      }
    });

  const loadSequence = async (sourceKey, { keepExistingUntilReady = false } = {}) => {
    sequenceGen += 1;
    const gen = sequenceGen;
    cancelIdleYield();
    abortController.abort();
    abortController = new AbortController();
    const { signal } = abortController;

    const cfg = FRAME_CONFIG[sourceKey];
    const total = Math.max(1, cfg.totalFrames);
    const nextFrames = new Array(total).fill(null);

    const firstUrl = formatFrameUrl(cfg, 0);
    let firstImg;
    try {
      firstImg = await loadImageElement(firstUrl, signal, { fetchPriority: 'high' });
    } catch (error) {
      if (error?.name === 'AbortError' || disposed || gen !== sequenceGen) return;

      if (sourceKey === 'mobile') {
        mobileAvailable = false;
        activeSourceKey = 'desktop';
        activeConfig = FRAME_CONFIG.desktop;
        loadSequence('desktop', { keepExistingUntilReady });
        return;
      }

      const status = await probeHttpStatus(firstUrl, signal);
      const statusText = status ? `HTTP ${status}` : 'network/decode error';
      console.error(`[WebGLSequence] Failed to load frame 1 (${firstUrl}): ${statusText}`);
      return;
    }

    if (disposed || signal.aborted || gen !== sequenceGen || !firstImg) return;

    nextFrames[0] = firstImg;
    activeSourceKey = sourceKey;
    activeConfig = cfg;
    frames = nextFrames;
    currentIdxA = -1;

    bindFrameImage(firstImg, 0);
    updateScrimUniforms(smoothedProgress);
    renderNow();

    const saveData = Boolean(navigator.connection?.saveData);
    if (reducedMotion || saveData || total <= 1) {
      return;
    }

    const canContinue = await waitForIdle(gen, signal);
    if (!canContinue || disposed || signal.aborted || gen !== sequenceGen) {
      return;
    }

    const attempted = new Uint8Array(total);
    attempted[0] = 1;
    let seqCursor = 1;

    while (!disposed && !signal.aborted && gen === sequenceGen) {
      const desiredIdx = getTargetFrameIndex(total);
      let nextIdx = -1;

      if (desiredIdx > 0 && desiredIdx < total && !attempted[desiredIdx]) {
        nextIdx = desiredIdx;
      } else {
        while (seqCursor < total && attempted[seqCursor]) {
          seqCursor += 1;
        }
        if (seqCursor < total) {
          nextIdx = seqCursor;
        }
      }

      if (nextIdx === -1) break;

      attempted[nextIdx] = 1;
      const url = formatFrameUrl(cfg, nextIdx);
      try {
        const img = await loadImageElement(url, signal);
        if (disposed || signal.aborted || gen !== sequenceGen) return;
        nextFrames[nextIdx] = img;
        if (nextIdx === seqCursor) {
          seqCursor += 1;
        }
        dirty = true;
      } catch (error) {
        if (error?.name === 'AbortError' || disposed || signal.aborted || gen !== sequenceGen) {
          return;
        }
        if (nextIdx === seqCursor) {
          seqCursor += 1;
        }
      }
    }
  };

  const onPointerMove = (event) => {
    if (!supportsPointerParallax || disposed) return;
    const nx = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = (event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    targetPointer.set(-nx, ny);
    dirty = true;
  };

  const onPointerLeave = () => {
    if (!supportsPointerParallax || disposed) return;
    targetPointer.set(0, 0);
    dirty = true;
  };

  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (disposed) return;
      updateCanvasSize();
      updateScrimUniforms(smoothedProgress);
      const desired = resolveDesiredSource();
      if (desired !== activeSourceKey) {
        loadSequence(desired, { keepExistingUntilReady: true });
      }
    }, 120);
  };

  const resizeObserver =
    typeof ResizeObserver === 'function' ? new ResizeObserver(() => updateCanvasSize()) : null;
  resizeObserver?.observe(canvas);

  const onContextLost = (event) => {
    event.preventDefault();
    contextLost = true;
  };

  const onContextRestored = () => {
    contextLost = false;
    currentIdxA = -1;
    dirty = true;
    updateCanvasSize();
    syncFrameTexture();
    renderNow();
  };

  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  window.addEventListener('resize', onResize, { passive: true });

  if (supportsPointerParallax) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
  }

  updateCanvasSize();
  updateScrimUniforms(0);
  loadSequence(activeSourceKey);

  return {
    update,
    getProgress: () => smoothedProgress,
    getActiveSource: () => activeSourceKey,
    isTopZoneDark: () => topZoneDark,
    dispose() {
      if (disposed) return;
      disposed = true;
      sequenceGen += 1;
      cancelIdleYield();
      abortController.abort();
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);
      if (supportsPointerParallax) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerleave', onPointerLeave);
      }
      frames = [];
      placeholderTex.dispose();
      texA.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
