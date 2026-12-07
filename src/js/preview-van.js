import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createStandardBoxVan35t, disposeGroup } from './van-3d-model.js';

const CAMERA_PRESETS = {
  '1': { position: [6.2, 2.5, 6.2], target: [0, 1.35, 0] },
  '2': { position: [0, 1.4, 8.2], target: [0, 1.4, 0] },
  '3': { position: [-6.0, 2.4, 5.8], target: [0, 1.35, 0] },
  r: { position: [6.2, 2.5, 6.2], target: [0, 1.35, 0] },
};

function initPreview() {
  const canvas = document.getElementById('van-preview');
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfaf8f8);

  const width = Math.max(1, canvas.clientWidth || window.innerWidth);
  const height = Math.max(1, canvas.clientHeight || window.innerHeight);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(6.2, 2.5, 6.2);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.target.set(0, 1.35, 0);
  controls.minDistance = 2.5;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.5;
  controls.update();

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
  dirLight.position.set(6, 10, 7);
  scene.add(dirLight);

  // Y = 0 hairline grid for tire contact inspection
  const grid = new THREE.GridHelper(14, 28, 0x6b1426, 0x1e1b1c);
  grid.position.y = 0;
  if (Array.isArray(grid.material)) {
    grid.material.forEach((mat, idx) => {
      mat.transparent = true;
      mat.opacity = idx === 0 ? 0.3 : 0.14;
    });
  } else if (grid.material) {
    grid.material.transparent = true;
    grid.material.opacity = 0.16;
  }
  scene.add(grid);

  const van = createStandardBoxVan35t();
  scene.add(van);

  let rafId = 0;
  let disposed = false;
  let contextLost = false;

  const setViewportSize = () => {
    if (disposed || contextLost) return;
    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  };

  const applyPreset = (key) => {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;
    camera.position.set(...preset.position);
    controls.target.set(...preset.target);
    controls.update();
  };

  const onKeyDown = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key in CAMERA_PRESETS) {
      event.preventDefault();
      applyPreset(key);
    }
  };

  const onContextLost = (event) => {
    event.preventDefault();
    contextLost = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onContextRestored = () => {
    contextLost = false;
    setViewportSize();
    if (!rafId && !disposed) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('resize', setViewportSize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('beforeunload', dispose);
    window.removeEventListener('pagehide', dispose);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);

    controls.dispose();
    disposeGroup(van);
    disposeGroup(grid);
    renderer.dispose();
  };

  const tick = () => {
    if (disposed || contextLost) return;
    controls.update();
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  };

  setViewportSize();
  window.addEventListener('resize', setViewportSize, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('beforeunload', dispose, { once: true });
  window.addEventListener('pagehide', dispose, { once: true });
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  rafId = window.requestAnimationFrame(tick);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPreview, { once: true });
} else {
  initPreview();
}
