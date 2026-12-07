import * as THREE from 'three';

/**
 * Costruisce un furgone standard cassonato 3,5t stilizzato (orientato lungo +X).
 * Unita in metri: lunghezza ~6.0m, larghezza ~2.1m, altezza ~2.86m.
 */
export function createStandardBoxVan35t() {
  const van = new THREE.Group();
  van.name = 'AXA_Standard_BoxVan_35t';

  // Materiali allineati al Brand Book AXA
  const matBordeaux = new THREE.MeshStandardMaterial({
    color: 0x6b1426,
    roughness: 0.42,
    metalness: 0.18,
  });

  const matBoxWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.05,
  });

  const matAluminum = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.35,
    metalness: 0.65,
  });

  const matAnthracite = new THREE.MeshStandardMaterial({
    color: 0x1e1b1c,
    roughness: 0.75,
    metalness: 0.15,
  });

  const matGlass = new THREE.MeshStandardMaterial({
    color: 0x141213,
    roughness: 0.12,
    metalness: 0.8,
  });

  const matRim = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.35,
    metalness: 0.75,
  });

  const matMarkerYellow = new THREE.MeshStandardMaterial({
    color: 0xf7e396,
    emissive: 0xf7e396,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const matHeadlight = new THREE.MeshStandardMaterial({
    color: 0xfaf8f8,
    emissive: 0xffffff,
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });

  const matTaillight = new THREE.MeshStandardMaterial({
    color: 0x9e3b50,
    emissive: 0x9e3b50,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  const edgeLineMat = new THREE.LineBasicMaterial({
    color: 0x1e1b1c,
    transparent: true,
    opacity: 0.22,
  });

  const addEdges = (mesh, threshold = 24) => {
    const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
    const lines = new THREE.LineSegments(edges, edgeLineMat);
    mesh.add(lines);
  };

  // 1. TELAIO (Chassis)
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.16, 1.3),
    matAnthracite
  );
  chassis.position.set(-0.05, 0.66, 0);
  van.add(chassis);

  // 2. CASSONE STANDARD (4.10m x 2.12m x 2.10m)
  const boxGroup = new THREE.Group();
  boxGroup.name = 'CargoBox';

  const boxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.1, 2.12, 2.1),
    matBoxWhite
  );
  boxMesh.position.set(-0.85, 1.8, 0);
  addEdges(boxMesh, 20);
  boxGroup.add(boxMesh);

  // Profili perimetrali in alluminio (tetto e base del cassone)
  const topTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.14, 0.07, 2.14),
    matAluminum
  );
  topTrim.position.set(-0.85, 2.86, 0);
  boxGroup.add(topTrim);

  const bottomTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.14, 0.08, 2.14),
    matAluminum
  );
  bottomTrim.position.set(-0.85, 0.76, 0);
  boxGroup.add(bottomTrim);

  // Luci di ingombro laterali (Giallo Crema #F7E396)
  [-2.45, -0.85, 0.75].forEach((xPos) => {
    [-1.075, 1.075].forEach((zPos) => {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.035, 0.02),
        matMarkerYellow
      );
      marker.position.set(xPos, 0.76, zPos);
      boxGroup.add(marker);
    });
  });

  // Barra paraincastro posteriore e fanali
  const rearBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 2.04),
    matAnthracite
  );
  rearBar.position.set(-2.86, 0.5, 0);
  boxGroup.add(rearBar);

  [-0.78, 0.78].forEach((zPos) => {
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, 0.34),
      matTaillight
    );
    tail.position.set(-2.9, 0.62, zPos);
    boxGroup.add(tail);
  });

  // Barre paraciclisti laterali tra gli assi
  [-0.98, 0.98].forEach((zPos) => {
    const underrun = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.1, 0.05),
      matAluminum
    );
    underrun.position.set(-0.08, 0.48, zPos);
    boxGroup.add(underrun);
  });

  van.add(boxGroup);

  // 3. CABINA EUROPEA (Profilo estruso in Bordeaux #6B1426)
  // Parete posteriore a x = 1.24 (con bevel 0.04 -> x = 1.20) a filo zero-gap con il cassone (1.20)
  const cabGroup = new THREE.Group();
  cabGroup.name = 'Cab';

  const cabShape = new THREE.Shape();
  cabShape.moveTo(1.24, 0.54);
  cabShape.lineTo(1.24, 2.26);
  cabShape.lineTo(1.96, 2.26);
  cabShape.lineTo(2.08, 2.2);
  cabShape.lineTo(2.58, 1.52);
  cabShape.lineTo(2.96, 1.32);
  cabShape.lineTo(3.02, 0.92);
  cabShape.lineTo(2.98, 0.54);
  cabShape.closePath();

  const cabWidth = 1.9;
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: cabWidth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  cabGeo.translate(0, 0, -cabWidth / 2);

  const cabMesh = new THREE.Mesh(cabGeo, matBordeaux);
  addEdges(cabMesh, 35);
  cabGroup.add(cabMesh);

  // Parabrezza inclinato allineato alla pendenza reale della cabina (atan2(0.50, 0.68))
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.8, 1.72),
    matGlass
  );
  windshield.position.set(2.355, 1.88, 0);
  windshield.rotation.z = Math.atan2(0.5, 0.68);
  cabGroup.add(windshield);

  // Finestrini laterali sagomati
  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(1.44, 1.48);
  sideWinShape.lineTo(1.44, 2.12);
  sideWinShape.lineTo(1.98, 2.12);
  sideWinShape.lineTo(2.44, 1.48);
  sideWinShape.closePath();

  const sideWinGeo = new THREE.ExtrudeGeometry(sideWinShape, {
    depth: 0.024,
    bevelEnabled: false,
  });

  [-1.002, 0.978].forEach((zPos) => {
    const win = new THREE.Mesh(sideWinGeo, matGlass);
    win.position.z = zPos;
    cabGroup.add(win);
  });

  // Paraurti anteriore, griglia e fari
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 2.02),
    matAnthracite
  );
  frontBumper.position.set(2.95, 0.64, 0);
  cabGroup.add(frontBumper);

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.3, 1.18),
    matAnthracite
  );
  grille.position.set(3.02, 1.04, 0);
  cabGroup.add(grille);

  [-0.75, 0.75].forEach((zPos) => {
    const headlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.16, 0.28),
      matHeadlight
    );
    headlight.position.set(3.0, 1.08, zPos);
    cabGroup.add(headlight);
  });

  // Specchietti retrovisori
  [-1.1, 1.1].forEach((zPos) => {
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.28, 0.12),
      matAnthracite
    );
    mirror.position.set(2.38, 1.62, zPos);
    cabGroup.add(mirror);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.04, 0.18),
      matAnthracite
    );
    arm.position.set(2.38, 1.56, zPos * 0.92);
    cabGroup.add(arm);
  });

  van.add(cabGroup);

  // 4. RUOTE E PASSARUOTA (Asse posteriore e anteriore)
  const wheelGroup = new THREE.Group();
  wheelGroup.name = 'Wheels';

  const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 24);
  tireGeo.rotateX(Math.PI / 2);

  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.25, 16);
  rimGeo.rotateX(Math.PI / 2);

  const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12);
  hubGeo.rotateX(Math.PI / 2);

  const wheelPositions = [
    [-1.55, 0.38, 0.92],
    [-1.55, 0.38, -0.92],
    [2.18, 0.38, 0.92],
    [2.18, 0.38, -0.92],
  ];

  wheelPositions.forEach(([x, y, z]) => {
    const wheel = new THREE.Group();
    wheel.position.set(x, y, z);
    wheel.add(new THREE.Mesh(tireGeo, matAnthracite));
    wheel.add(new THREE.Mesh(rimGeo, matRim));
    wheel.add(new THREE.Mesh(hubGeo, matAnthracite));
    wheelGroup.add(wheel);
  });

  van.add(wheelGroup);

  // Centra il baricentro su X e poggia le ruote a Y = 0
  van.position.set(-0.07, 0, 0);

  return van;
}

/**
 * Libera tutte le geometrie, i materiali e le eventuali texture di un gruppo Three.js.
 */
export function disposeGroup(group) {
  if (!group) return;
  const geometries = new Set();
  const materials = new Set();

  group.traverse((obj) => {
    if (obj.geometry) {
      geometries.add(obj.geometry);
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((mat) => materials.add(mat));
      } else {
        materials.add(obj.material);
      }
    }
  });

  geometries.forEach((geo) => geo.dispose());
  materials.forEach((mat) => {
    for (const key of Object.keys(mat)) {
      const value = mat[key];
      if (value && typeof value.dispose === 'function' && value.isTexture) {
        value.dispose();
      }
    }
    mat.dispose();
  });
}