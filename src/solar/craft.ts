import * as THREE from 'three';
import { PlaneId, TrailPreset } from './premium';
import { LiveryPreset } from './types';

export interface HovercraftRig {
  root: THREE.Group;
  body: THREE.Group;
  shadowPlane: THREE.Mesh;
  engineLight: THREE.PointLight;
  applyLivery: (livery: LiveryPreset) => void;
  applyTrail: (trail: TrailPreset) => void;
  setPlane: (planeId: PlaneId) => void;
  updateVisuals: (
    time: number,
    steerInput: number,
    isBoosting: boolean,
    altitude: number,
    invulnTimer: number
  ) => void;
}

interface CraftMaterials {
  primaryMat: THREE.MeshStandardMaterial;
  secondaryMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  nozzleMat: THREE.MeshStandardMaterial;
  canopyMat: THREE.MeshPhysicalMaterial;
  flameMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
  hoverGlowMat: THREE.MeshBasicMaterial;
}

interface BuiltChassis {
  group: THREE.Group;
  leftFlaps: THREE.Object3D[];
  rightFlaps: THREE.Object3D[];
  flames: THREE.Mesh[];
  haloRing?: THREE.Object3D;
  outerHaloRing?: THREE.Object3D;
}

function disposeGroupGeometries(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
}

function addThrusterPair(
  group: THREE.Group,
  mats: CraftMaterials,
  positions: Array<[number, number, number]>,
  scale = 1
): THREE.Mesh[] {
  const nozzlePoints = [
    new THREE.Vector2(0.28 * scale, 0),
    new THREE.Vector2(0.32 * scale, 0.35 * scale),
    new THREE.Vector2(0.24 * scale, 0.62 * scale),
    new THREE.Vector2(0.2 * scale, 0.62 * scale),
  ];
  const nozzleGeo = new THREE.LatheGeometry(nozzlePoints, 16);
  nozzleGeo.rotateX(Math.PI / 2);

  const collarGeo = new THREE.TorusGeometry(0.3 * scale, 0.035 * scale, 10, 16);
  const coreGeo = new THREE.CircleGeometry(0.19 * scale, 14);
  const flameGeo = new THREE.ConeGeometry(0.21 * scale, 1.85 * scale, 12, 1, true);
  flameGeo.rotateX(Math.PI / 2);
  flameGeo.translate(0, 0, 0.92 * scale);

  const flames: THREE.Mesh[] = [];
  for (const [nx, ny, nz] of positions) {
    const nozzle = new THREE.Mesh(nozzleGeo, mats.nozzleMat);
    nozzle.position.set(nx, ny, nz);
    group.add(nozzle);

    const collar = new THREE.Mesh(collarGeo, mats.trimMat);
    collar.position.set(nx, ny, nz + 0.27 * scale);
    group.add(collar);

    const core = new THREE.Mesh(coreGeo, mats.coreMat);
    core.position.set(nx, ny, nz + 0.53 * scale);
    group.add(core);

    const flame = new THREE.Mesh(flameGeo, mats.flameMat);
    flame.position.set(nx, ny, nz + 0.5 * scale);
    group.add(flame);
    flames.push(flame);
  }
  return flames;
}

function buildStrikerChassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // 1. Primary sculpted wedge fuselage
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 2.75);
  hullShape.lineTo(0.72, 0.9);
  hullShape.lineTo(0.88, -1.7);
  hullShape.lineTo(0.45, -2.15);
  hullShape.lineTo(-0.45, -2.15);
  hullShape.lineTo(-0.88, -1.7);
  hullShape.lineTo(-0.72, 0.9);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.09,
    bevelSegments: 3,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hullMesh = new THREE.Mesh(hullGeo, mats.primaryMat);
  hullMesh.position.y = 0.05;
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  group.add(hullMesh);

  // 2. Matte carbon keel + dorsal spine
  const keelMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 3.6), mats.secondaryMat);
  keelMesh.position.set(0, -0.02, 0.15);
  group.add(keelMesh);

  const spineMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 2.1), mats.trimMat);
  spineMesh.position.set(0, 0.51, -1.42);
  group.add(spineMesh);

  // 3. Twin side air-intake pods
  const intakeGeo = new THREE.BoxGeometry(0.46, 0.36, 2.15);
  const ventGeo = new THREE.BoxGeometry(0.36, 0.24, 0.08);
  const stripGeo = new THREE.BoxGeometry(0.08, 0.09, 1.95);
  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(intakeGeo, mats.primaryMat);
    pod.position.set(side * 0.96, 0.22, -0.1);
    pod.rotation.y = side * -0.06;
    pod.castShadow = true;
    group.add(pod);

    const vent = new THREE.Mesh(ventGeo, mats.secondaryMat);
    vent.position.set(side * 0.99, 0.22, -1.16);
    vent.rotation.y = side * -0.06;
    group.add(vent);

    const accentStrip = new THREE.Mesh(stripGeo, mats.trimMat);
    accentStrip.position.set(side * 1.18, 0.27, -0.1);
    accentStrip.rotation.y = side * -0.06;
    group.add(accentStrip);
  });

  // 4. Swept main gull-wings
  [-1, 1].forEach((side) => {
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.55);
    wingShape.lineTo(1.55, -0.65);
    wingShape.lineTo(1.5, -1.25);
    wingShape.lineTo(0, -1.05);
    wingShape.closePath();

    const geo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    if (side < 0) {
      geo.scale(-1, 1, 1);
      geo.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geo, mats.primaryMat);
    mesh.position.set(side * 0.92, 0.22, 0.55);
    mesh.rotation.z = side * -0.09;
    mesh.castShadow = true;
    group.add(mesh);
  });

  // 5. Wingtip vertical stabilizers + forward canards
  const finGeo = new THREE.BoxGeometry(0.07, 0.48, 0.95);
  const finTrimGeo = new THREE.BoxGeometry(0.085, 0.1, 0.85);
  const canardGeo = new THREE.BoxGeometry(0.55, 0.06, 0.36);
  [-1, 1].forEach((side) => {
    const fin = new THREE.Mesh(finGeo, mats.secondaryMat);
    fin.position.set(side * 2.42, 0.26, 1.42);
    fin.rotation.z = side * -0.26;
    fin.rotation.x = 0.2;
    fin.castShadow = true;
    group.add(fin);

    const finTrim = new THREE.Mesh(finTrimGeo, mats.trimMat);
    finTrim.position.set(side * 2.47, 0.46, 1.46);
    finTrim.rotation.z = side * -0.26;
    finTrim.rotation.x = 0.2;
    group.add(finTrim);

    const canard = new THREE.Mesh(canardGeo, mats.trimMat);
    canard.position.set(side * 0.62, 0.16, -1.68);
    canard.rotation.y = side * -0.35;
    canard.rotation.z = side * 0.08;
    group.add(canard);
  });

  // 6. Canopy + arch
  const canopyGeo = new THREE.SphereGeometry(0.54, 22, 14);
  canopyGeo.scale(0.88, 0.56, 2.15);
  const canopyMesh = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopyMesh.position.set(0, 0.52, -0.05);
  canopyMesh.castShadow = true;
  group.add(canopyMesh);

  const archMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.04, 10, 18, Math.PI),
    mats.secondaryMat
  );
  archMesh.position.set(0, 0.5, 0.45);
  archMesh.rotation.x = -0.35;
  group.add(archMesh);

  // 7. Articulated flaps
  const flapGeo = new THREE.BoxGeometry(0.62, 0.06, 0.38);
  flapGeo.translate(0, 0, 0.18);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-1.35, 0.26, 1.32);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(1.35, 0.26, 1.32);
  group.add(rightFlap);

  const flames = addThrusterPair(group, mats, [
    [-0.46, 0.24, 1.75],
    [0.46, 0.24, 1.75],
  ]);

  return { group, leftFlaps: [leftFlap], rightFlaps: [rightFlap], flames };
}

function buildValkyrieDeltaChassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // Wide stealth delta-wing body (F-22 / B-2 inspired faceted profile)
  const deltaShape = new THREE.Shape();
  deltaShape.moveTo(0, 3.25);
  deltaShape.lineTo(0.65, 1.55);
  deltaShape.lineTo(2.95, -1.25);
  deltaShape.lineTo(2.65, -1.85);
  deltaShape.lineTo(1.15, -1.55);
  deltaShape.lineTo(0.8, -2.05);
  deltaShape.lineTo(-0.8, -2.05);
  deltaShape.lineTo(-1.15, -1.55);
  deltaShape.lineTo(-2.65, -1.85);
  deltaShape.lineTo(-2.95, -1.25);
  deltaShape.lineTo(-0.65, 1.55);
  deltaShape.closePath();

  const deltaGeo = new THREE.ExtrudeGeometry(deltaShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  deltaGeo.rotateX(-Math.PI / 2);
  const wingHull = new THREE.Mesh(deltaGeo, mats.primaryMat);
  wingHull.position.y = 0.08;
  wingHull.castShadow = true;
  wingHull.receiveShadow = true;
  group.add(wingHull);

  // Raised central stealth ridge
  const spineGeo = new THREE.ConeGeometry(0.68, 4.6, 4);
  spineGeo.rotateX(-Math.PI / 2);
  spineGeo.rotateZ(Math.PI / 4);
  spineGeo.scale(1.15, 0.42, 1);
  const spine = new THREE.Mesh(spineGeo, mats.secondaryMat);
  spine.position.set(0, 0.36, -0.3);
  spine.castShadow = true;
  group.add(spine);

  // Razor leading-edge trim strips
  [-1, 1].forEach((side) => {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 3.4), mats.trimMat);
    edge.position.set(side * 1.72, 0.24, -0.05);
    edge.rotation.y = side * 0.67;
    group.add(edge);

    // Canted twin V-tails
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(0.85, 0);
    tailShape.lineTo(0.45, 0.95);
    tailShape.lineTo(-0.18, 0.92);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.06,
      bevelEnabled: false,
    });
    tailGeo.rotateY(Math.PI / 2);
    const tail = new THREE.Mesh(tailGeo, mats.secondaryMat);
    tail.position.set(side * 0.92, 0.28, 1.52);
    tail.rotation.z = side * -0.46;
    tail.castShadow = true;
    group.add(tail);

    const tipStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.68), mats.trimMat);
    tipStripe.position.set(side * 1.32, 1.05, 1.24);
    tipStripe.rotation.z = side * -0.46;
    group.add(tipStripe);
  });

  // Low-profile fighter bubble canopy
  const canopyGeo = new THREE.SphereGeometry(0.48, 22, 14);
  canopyGeo.scale(0.82, 0.48, 2.65);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopy.position.set(0, 0.46, -0.45);
  canopy.castShadow = true;
  group.add(canopy);

  // Elevon flaps along delta trailing edge
  const flapGeo = new THREE.BoxGeometry(1.05, 0.06, 0.34);
  flapGeo.translate(0, 0, 0.16);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-1.75, 0.2, 1.56);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(1.75, 0.2, 1.56);
  group.add(rightFlap);

  const flames = addThrusterPair(
    group,
    mats,
    [
      [-0.42, 0.22, 1.65],
      [0.42, 0.22, 1.65],
    ],
    1.05
  );

  return { group, leftFlaps: [leftFlap], rightFlaps: [rightFlap], flames };
}

function buildNeedleX9Chassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // Ultra-elongated Mach formula fuselage
  const needleShape = new THREE.Shape();
  needleShape.moveTo(0, 3.85);
  needleShape.lineTo(0.36, 1.8);
  needleShape.lineTo(0.68, -0.2);
  needleShape.lineTo(0.76, -1.95);
  needleShape.lineTo(-0.76, -1.95);
  needleShape.lineTo(-0.68, -0.2);
  needleShape.lineTo(-0.36, 1.8);
  needleShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(needleShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, mats.primaryMat);
  hull.position.y = 0.08;
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Nose needle probe & center pinstripe
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.07, 1.1, 8), mats.trimMat);
  probe.rotation.x = Math.PI / 2;
  probe.position.set(0, 0.24, -4.15);
  group.add(probe);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 3.1), mats.trimMat);
  stripe.position.set(0, 0.49, -1.85);
  group.add(stripe);

  // Forward-swept hyper wings (X-29 style!)
  [-1, 1].forEach((side) => {
    const fWing = new THREE.Shape();
    fWing.moveTo(0, -0.35);
    fWing.lineTo(1.95, 1.1);
    fWing.lineTo(2.15, 0.65);
    fWing.lineTo(0, -1.25);
    fWing.closePath();

    const geo = new THREE.ExtrudeGeometry(fWing, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    if (side < 0) {
      geo.scale(-1, 1, 1);
      geo.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geo, mats.primaryMat);
    mesh.position.set(side * 0.66, 0.2, 0.55);
    mesh.castShadow = true;
    group.add(mesh);

    // Wingtip lance pods
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.65, 10), mats.secondaryMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * 2.68, 0.22, -0.35);
    group.add(pod);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 10), mats.trimMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.set(side * 2.68, 0.22, -1.35);
    group.add(tip);

    // Sleek front aero blades
    const canard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.28), mats.trimMat);
    canard.position.set(side * 0.58, 0.18, -2.25);
    canard.rotation.y = side * -0.25;
    group.add(canard);
  });

  // Tall single dorsal shark fin
  const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 1.45), mats.secondaryMat);
  dorsal.position.set(0, 0.68, 1.15);
  dorsal.rotation.x = -0.22;
  dorsal.castShadow = true;
  group.add(dorsal);

  const dorsalTrim = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, 1.25), mats.trimMat);
  dorsalTrim.position.set(0, 0.98, 1.2);
  dorsalTrim.rotation.x = -0.22;
  group.add(dorsalTrim);

  // Narrow racing cockpit canopy
  const canopyGeo = new THREE.SphereGeometry(0.4, 20, 12);
  canopyGeo.scale(0.85, 0.55, 2.7);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopy.position.set(0, 0.48, -0.25);
  group.add(canopy);

  const flapGeo = new THREE.BoxGeometry(0.7, 0.05, 0.34);
  flapGeo.translate(0, 0, 0.16);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-1.35, 0.22, 1.12);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(1.35, 0.22, 1.12);
  group.add(rightFlap);

  // Triple rear turbine nacelles!
  const flames = addThrusterPair(
    group,
    mats,
    [
      [-0.56, 0.2, 1.58],
      [0, 0.32, 1.72],
      [0.56, 0.2, 1.58],
    ],
    0.85
  );

  return { group, leftFlaps: [leftFlap], rightFlaps: [rightFlap], flames };
}

function buildTitanGunshipChassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // Heavy twin-fuselage catamaran interceptor (P-38 / heavy drop-racer vibe)
  [-1, 1].forEach((side) => {
    const boomShape = new THREE.Shape();
    boomShape.moveTo(0, 2.85);
    boomShape.lineTo(0.46, 1.3);
    boomShape.lineTo(0.52, -1.95);
    boomShape.lineTo(-0.52, -1.95);
    boomShape.lineTo(-0.46, 1.3);
    boomShape.closePath();

    const boomGeo = new THREE.ExtrudeGeometry(boomShape, {
      depth: 0.46,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    boomGeo.rotateX(-Math.PI / 2);
    const boom = new THREE.Mesh(boomGeo, mats.primaryMat);
    boom.position.set(side * 1.38, 0.04, 0.1);
    boom.castShadow = true;
    boom.receiveShadow = true;
    group.add(boom);

    // Armored bumper & intake grill
    const grill = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.12), mats.secondaryMat);
    grill.position.set(side * 1.38, 0.26, -2.5);
    group.add(grill);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 3.8), mats.trimMat);
    rail.position.set(side * 1.38, 0.56, -0.05);
    group.add(rail);

    // Heavy twin vertical tail fins
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 1.25), mats.secondaryMat);
    fin.position.set(side * 1.48, 0.72, 1.4);
    fin.rotation.z = side * -0.1;
    fin.castShadow = true;
    group.add(fin);

    // Stub outer armor winglets
    const stub = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 1.55), mats.primaryMat);
    stub.position.set(side * 2.25, 0.24, 0.65);
    stub.rotation.z = side * -0.14;
    stub.castShadow = true;
    group.add(stub);
  });

  // Armored center wing-bridge connecting the two booms
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 2.35), mats.secondaryMat);
  bridge.position.set(0, 0.26, 0.35);
  bridge.castShadow = true;
  group.add(bridge);

  const rearSpoiler = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.1, 0.45), mats.trimMat);
  rearSpoiler.position.set(0, 0.98, 1.62);
  group.add(rearSpoiler);

  // Elevated armored command cockpit pod
  const pod = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 2.55), mats.primaryMat);
  pod.position.set(0, 0.46, 0.05);
  pod.castShadow = true;
  group.add(pod);

  const canopyGeo = new THREE.SphereGeometry(0.56, 20, 14);
  canopyGeo.scale(0.95, 0.52, 1.85);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopy.position.set(0, 0.74, -0.12);
  group.add(canopy);

  const flapGeo = new THREE.BoxGeometry(0.75, 0.07, 0.38);
  flapGeo.translate(0, 0, 0.18);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-2.22, 0.24, 1.38);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(2.22, 0.24, 1.38);
  group.add(rightFlap);

  // Quad rear thrusters!
  const flames = addThrusterPair(
    group,
    mats,
    [
      [-1.58, 0.24, 1.72],
      [-1.16, 0.24, 1.72],
      [1.16, 0.24, 1.72],
      [1.58, 0.24, 1.72],
    ],
    0.72
  );

  return { group, leftFlaps: [leftFlap], rightFlaps: [rightFlap], flames };
}

function buildSeraphSolarChassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // Sleek tapered core dart fuselage
  const coreGeo = new THREE.CylinderGeometry(0.18, 0.62, 5.2, 8);
  coreGeo.rotateX(Math.PI / 2);
  coreGeo.scale(1.25, 0.58, 1);
  const core = new THREE.Mesh(coreGeo, mats.primaryMat);
  core.position.set(0, 0.3, -0.2);
  core.castShadow = true;
  group.add(core);

  // Split twin golden nose blades
  [-1, 1].forEach((side) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 2.75), mats.primaryMat);
    blade.position.set(side * 0.62, 0.22, -1.65);
    blade.rotation.y = side * -0.11;
    blade.castShadow = true;
    group.add(blade);

    const bladeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 2.65), mats.trimMat);
    bladeTrim.position.set(side * 0.74, 0.22, -1.65);
    bladeTrim.rotation.y = side * -0.11;
    group.add(bladeTrim);

    // Sculpted inner struts reaching out to orbital ring
    const strut = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.42), mats.secondaryMat);
    strut.position.set(side * 1.25, 0.3, 0.45);
    strut.rotation.y = side * -0.2;
    group.add(strut);

    // Swept feather winglets outside the halo
    const feather = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.55), mats.trimMat);
    feather.position.set(side * 2.55, 0.36, 0.88);
    feather.rotation.z = side * 0.24;
    feather.rotation.y = side * -0.35;
    feather.castShadow = true;
    group.add(feather);
  });

  // Outer static sleek aero ring framing the rear hull
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.12, 12, 36), mats.primaryMat);
  outerRing.position.set(0, 0.34, 0.68);
  outerRing.rotation.x = Math.PI / 2 - 0.12;
  outerRing.scale.set(1.08, 0.78, 1);
  outerRing.castShadow = true;
  group.add(outerRing);

  // Rotating glowing inner gyro-stabilizer halo (animated in updateVisuals!)
  const haloRing = new THREE.Group();
  haloRing.position.set(0, 0.34, 0.68);
  haloRing.rotation.x = Math.PI / 2 - 0.12;
  const innerTorus = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.055, 10, 32), mats.trimMat);
  haloRing.add(innerTorus);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mats.flameMat);
    node.position.set(Math.cos(a) * 1.76, Math.sin(a) * 1.76, 0);
    haloRing.add(node);
  }
  group.add(haloRing);

  // Jewelled panoramic canopy
  const canopyGeo = new THREE.SphereGeometry(0.48, 22, 14);
  canopyGeo.scale(0.86, 0.56, 2.35);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopy.position.set(0, 0.56, -0.35);
  group.add(canopy);

  const flapGeo = new THREE.BoxGeometry(0.75, 0.06, 0.32);
  flapGeo.translate(0, 0, 0.16);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-1.25, 0.34, 1.55);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(1.25, 0.34, 1.55);
  group.add(rightFlap);

  const flames = addThrusterPair(
    group,
    mats,
    [
      [-0.44, 0.3, 1.82],
      [0.44, 0.3, 1.82],
    ],
    1.12
  );

  return { group, leftFlaps: [leftFlap], rightFlaps: [rightFlap], flames, haloRing };
}

function buildScorpionStingChassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // Sharp angular central fuselage
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(0, 2.55);
  bodyShape.lineTo(0.58, 1.2);
  bodyShape.lineTo(0.76, -1.65);
  bodyShape.lineTo(0.42, -2.1);
  bodyShape.lineTo(-0.42, -2.1);
  bodyShape.lineTo(-0.76, -1.65);
  bodyShape.lineTo(-0.58, 1.2);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  bodyGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(bodyGeo, mats.primaryMat);
  hull.position.y = 0.08;
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Forward pincer blades + mid swept viper wings + twin upturned sting tails
  [-1, 1].forEach((side) => {
    const pincer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 2.45), mats.primaryMat);
    pincer.position.set(side * 0.96, 0.2, -1.75);
    pincer.rotation.y = side * 0.14;
    pincer.castShadow = true;
    group.add(pincer);

    const pincerTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 6), mats.trimMat);
    pincerTip.rotation.x = -Math.PI / 2;
    pincerTip.rotation.z = side * -0.14;
    pincerTip.position.set(side * 0.78, 0.2, -3.22);
    group.add(pincerTip);

    // Inner swept wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.7);
    wingShape.lineTo(1.85, -0.2);
    wingShape.lineTo(1.75, -0.85);
    wingShape.lineTo(0, -1.0);
    wingShape.closePath();
    const wGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    wGeo.rotateX(-Math.PI / 2);
    if (side < 0) {
      wGeo.scale(-1, 1, 1);
      wGeo.computeVertexNormals();
    }
    const wing = new THREE.Mesh(wGeo, mats.primaryMat);
    wing.position.set(side * 0.74, 0.22, 0.35);
    wing.rotation.z = side * 0.08;
    wing.castShadow = true;
    group.add(wing);

    const wingEdge = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.12), mats.trimMat);
    wingEdge.position.set(side * 1.62, 0.3, -0.02);
    wingEdge.rotation.y = side * -0.42;
    group.add(wingEdge);

    // Upturned twin sting tails curving forward overhead
    const tailBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.42), mats.secondaryMat);
    tailBase.position.set(side * 0.82, 0.68, 1.58);
    tailBase.rotation.x = -0.35;
    tailBase.rotation.z = side * -0.15;
    tailBase.castShadow = true;
    group.add(tailBase);

    const tailUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.95), mats.trimMat);
    tailUpper.position.set(side * 0.9, 1.08, 1.3);
    tailUpper.rotation.x = 0.28;
    group.add(tailUpper);
  });

  // Armored canopy
  const canopyGeo = new THREE.SphereGeometry(0.46, 20, 14);
  canopyGeo.scale(0.86, 0.54, 2.25);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopy.position.set(0, 0.52, -0.15);
  group.add(canopy);

  const flapGeo = new THREE.BoxGeometry(0.75, 0.06, 0.34);
  flapGeo.translate(0, 0, 0.16);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-1.55, 0.28, 1.08);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(1.55, 0.28, 1.08);
  group.add(rightFlap);

  const flames = addThrusterPair(
    group,
    mats,
    [
      [-0.44, 0.24, 1.72],
      [0.44, 0.24, 1.72],
    ],
    1.04
  );

  return { group, leftFlaps: [leftFlap], rightFlaps: [rightFlap], flames };
}

function buildPhantomMantaChassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // Organic curved flying-wing manta ray silhouette
  const mantaShape = new THREE.Shape();
  mantaShape.moveTo(0, 2.7);
  mantaShape.bezierCurveTo(1.2, 2.2, 2.75, 0.95, 3.35, -0.75);
  mantaShape.bezierCurveTo(2.95, -1.45, 2.1, -1.65, 1.35, -1.25);
  mantaShape.bezierCurveTo(0.85, -1.75, 0.5, -2.15, 0, -2.05);
  mantaShape.bezierCurveTo(-0.5, -2.15, -0.85, -1.75, -1.35, -1.25);
  mantaShape.bezierCurveTo(-2.1, -1.65, -2.95, -1.45, -3.35, -0.75);
  mantaShape.bezierCurveTo(-2.75, 0.95, -1.2, 2.2, 0, 2.7);

  const mantaGeo = new THREE.ExtrudeGeometry(mantaShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  mantaGeo.rotateX(-Math.PI / 2);
  const wing = new THREE.Mesh(mantaGeo, mats.primaryMat);
  wing.position.y = 0.14;
  wing.castShadow = true;
  wing.receiveShadow = true;
  group.add(wing);

  // Sleek sculpted ventral diffuser belly
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.92, 3.3, 12), mats.secondaryMat);
  belly.rotation.x = Math.PI / 2;
  belly.scale.set(1.6, 0.28, 1);
  belly.position.set(0, 0.12, 0.15);
  group.add(belly);

  // Glowing dual energy trim ribs & upturned wingtip fins
  [-1, 1].forEach((side) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 2.35), mats.trimMat);
    rib.position.set(side * 1.45, 0.4, 0.1);
    rib.rotation.y = side * 0.42;
    group.add(rib);

    const tipFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 1.15), mats.secondaryMat);
    tipFin.position.set(side * 3.18, 0.46, 0.85);
    tipFin.rotation.z = side * -0.42;
    tipFin.rotation.y = side * -0.18;
    tipFin.castShadow = true;
    group.add(tipFin);

    const tipGlow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.05), mats.flameMat);
    tipGlow.position.set(side * 3.3, 0.68, 0.88);
    tipGlow.rotation.z = side * -0.42;
    tipGlow.rotation.y = side * -0.18;
    group.add(tipGlow);
  });

  // Wide panoramic manta canopy
  const canopyGeo = new THREE.SphereGeometry(0.62, 24, 16);
  canopyGeo.scale(1.15, 0.46, 2.15);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopy.position.set(0, 0.52, -0.35);
  canopy.castShadow = true;
  group.add(canopy);

  const flapGeo = new THREE.BoxGeometry(0.98, 0.06, 0.34);
  flapGeo.translate(0, 0, 0.16);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-2.05, 0.24, 1.25);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(2.05, 0.24, 1.25);
  group.add(rightFlap);

  const flames = addThrusterPair(
    group,
    mats,
    [
      [-0.68, 0.24, 1.62],
      [0, 0.28, 1.8],
      [0.68, 0.24, 1.62],
    ],
    0.88
  );

  return { group, leftFlaps: [leftFlap], rightFlaps: [rightFlap], flames };
}

function buildApexValhallaChassis(mats: CraftMaterials): BuiltChassis {
  const group = new THREE.Group();

  // Sovereign elongated dart hull
  const dartShape = new THREE.Shape();
  dartShape.moveTo(0, 3.65);
  dartShape.lineTo(0.55, 1.9);
  dartShape.lineTo(0.95, 0.1);
  dartShape.lineTo(0.85, -2.15);
  dartShape.lineTo(-0.85, -2.15);
  dartShape.lineTo(-0.95, 0.1);
  dartShape.lineTo(-0.55, 1.9);
  dartShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(dartShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, mats.primaryMat);
  hull.position.y = 0.12;
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Crowned dorsal wing (tri-wing vertical stabilizer)
  const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 1.85), mats.primaryMat);
  dorsal.position.set(0, 0.96, 1.05);
  dorsal.rotation.x = -0.26;
  dorsal.castShadow = true;
  group.add(dorsal);

  const dorsalTrim = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 1.75), mats.trimMat);
  dorsalTrim.position.set(0, 1.44, 1.15);
  dorsalTrim.rotation.x = -0.26;
  group.add(dorsalTrim);

  // Swept royal tri-wing side blades + forward lance prongs
  [-1, 1].forEach((side) => {
    const lance = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 2.95), mats.trimMat);
    lance.position.set(side * 0.78, 0.28, -1.75);
    lance.rotation.y = side * -0.09;
    lance.castShadow = true;
    group.add(lance);

    const upperWing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.82), mats.primaryMat);
    upperWing.position.set(side * 1.98, 0.56, 0.55);
    upperWing.rotation.z = side * 0.24;
    upperWing.rotation.y = side * -0.28;
    upperWing.castShadow = true;
    group.add(upperWing);

    const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.72), mats.secondaryMat);
    lowerWing.position.set(side * 1.86, 0.16, 0.65);
    lowerWing.rotation.z = side * -0.16;
    lowerWing.rotation.y = side * -0.25;
    lowerWing.castShadow = true;
    group.add(lowerWing);

    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.15, 12), mats.secondaryMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(side * 1.42, 0.32, 0.92);
    group.add(nacelle);
  });

  // Inner counter-rotating plasma ring
  const haloRing = new THREE.Group();
  haloRing.position.set(0, 0.42, 0.85);
  haloRing.rotation.x = Math.PI / 2 - 0.1;
  haloRing.add(new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.055, 10, 32), mats.trimMat));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.flameMat);
    gem.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
    haloRing.add(gem);
  }
  group.add(haloRing);

  // Outer counter-rotating sovereign energy ring
  const outerHaloRing = new THREE.Group();
  outerHaloRing.position.set(0, 0.42, 0.85);
  outerHaloRing.rotation.x = Math.PI / 2 + 0.18;
  outerHaloRing.add(new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.065, 10, 40), mats.flameMat));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const node = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), mats.trimMat);
    node.position.set(Math.cos(a) * 2.22, Math.sin(a) * 2.22, 0);
    node.rotation.z = a;
    outerHaloRing.add(node);
  }
  group.add(outerHaloRing);

  // Jewelled flagship canopy
  const canopyGeo = new THREE.SphereGeometry(0.52, 24, 16);
  canopyGeo.scale(0.88, 0.56, 2.55);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopy.position.set(0, 0.62, -0.45);
  group.add(canopy);

  const flapGeo = new THREE.BoxGeometry(0.85, 0.06, 0.34);
  flapGeo.translate(0, 0, 0.16);
  const leftFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  leftFlap.position.set(-2.05, 0.52, 1.12);
  group.add(leftFlap);

  const rightFlap = new THREE.Mesh(flapGeo, mats.trimMat);
  rightFlap.position.set(2.05, 0.52, 1.12);
  group.add(rightFlap);

  // Quad rear plasma thruster nacelles
  const flames = addThrusterPair(
    group,
    mats,
    [
      [-1.42, 0.32, 1.75],
      [-0.48, 0.3, 1.92],
      [0.48, 0.3, 1.92],
      [1.42, 0.32, 1.75],
    ],
    0.84
  );

  return {
    group,
    leftFlaps: [leftFlap],
    rightFlaps: [rightFlap],
    flames,
    haloRing,
    outerHaloRing,
  };
}

function createChassisForPlane(planeId: PlaneId, mats: CraftMaterials): BuiltChassis {
  switch (planeId) {
    case 'VALKYRIE_DELTA':
      return buildValkyrieDeltaChassis(mats);
    case 'SCORPION_STING':
      return buildScorpionStingChassis(mats);
    case 'NEEDLE_X9':
      return buildNeedleX9Chassis(mats);
    case 'TITAN_GUNSHIP':
      return buildTitanGunshipChassis(mats);
    case 'PHANTOM_MANTA':
      return buildPhantomMantaChassis(mats);
    case 'SERAPH_SOLAR':
      return buildSeraphSolarChassis(mats);
    case 'APEX_VALHALLA':
      return buildApexValhallaChassis(mats);
    case 'STRIKER_MK1':
    default:
      return buildStrikerChassis(mats);
  }
}

export function buildHovercraft(
  initialLivery: LiveryPreset,
  shadowTexture: THREE.CanvasTexture,
  initialPlane: PlaneId = 'STRIKER_MK1'
): HovercraftRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Shared PBR materials with intentional roughness/metalness contrast
  const primaryMat = new THREE.MeshStandardMaterial({
    color: initialLivery.primaryColor,
    roughness: initialLivery.primaryRoughness,
    metalness: initialLivery.primaryMetalness,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: initialLivery.secondaryColor,
    roughness: 0.72,
    metalness: 0.18,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: initialLivery.trimColor,
    roughness: 0.18,
    metalness: initialLivery.trimMetalness,
  });

  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.88,
  });

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: initialLivery.canopyColor,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: initialLivery.engineColor,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
  });

  const hoverGlowMat = new THREE.MeshBasicMaterial({
    color: initialLivery.engineColor,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const mats: CraftMaterials = {
    primaryMat,
    secondaryMat,
    trimMat,
    nozzleMat,
    canopyMat,
    flameMat,
    coreMat,
    hoverGlowMat,
  };

  let currentPlaneId: PlaneId = initialPlane;
  let chassis = createChassisForPlane(initialPlane, mats);
  body.add(chassis.group);

  // Dynamic rear thruster point light
  const engineLight = new THREE.PointLight(initialLivery.engineColor, 4.5, 14, 1.8);
  engineLight.position.set(0, 0.35, 2.75);
  body.add(engineLight);

  // Grounded hover pad glow + soft radial contact shadow on road plane
  const hoverGlowGeo = new THREE.RingGeometry(0.45, 0.95, 24);
  hoverGlowGeo.rotateX(-Math.PI / 2);
  const hoverGlow = new THREE.Mesh(hoverGlowGeo, hoverGlowMat);
  hoverGlow.position.set(0, -0.06, 0.1);
  body.add(hoverGlow);

  const shadowGeo = new THREE.PlaneGeometry(6.2, 6.8);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  const liveryEngineColor = new THREE.Color(initialLivery.engineColor);
  const baseEngineColor = new THREE.Color(initialLivery.engineColor);
  const boostEngineColor = new THREE.Color(0xffbe55);
  const currentFlameColor = new THREE.Color(initialLivery.engineColor);
  let activeTrail: TrailPreset | null = null;

  const syncTrailColors = () => {
    if (activeTrail && activeTrail.baseHex !== null) {
      baseEngineColor.setHex(activeTrail.baseHex);
      boostEngineColor.setHex(activeTrail.boostHex ?? 0xffbe55);
    } else {
      baseEngineColor.copy(liveryEngineColor);
      boostEngineColor.setHex(0xffbe55);
    }
    if (!activeTrail?.rainbow) {
      hoverGlowMat.color.copy(baseEngineColor);
      engineLight.color.copy(baseEngineColor);
    }
  };

  const applyLivery = (livery: LiveryPreset) => {
    primaryMat.color.setHex(livery.primaryColor);
    primaryMat.roughness = livery.primaryRoughness;
    primaryMat.metalness = livery.primaryMetalness;
    secondaryMat.color.setHex(livery.secondaryColor);
    trimMat.color.setHex(livery.trimColor);
    trimMat.metalness = livery.trimMetalness;
    canopyMat.color.setHex(livery.canopyColor);
    liveryEngineColor.setHex(livery.engineColor);
    syncTrailColors();
  };

  const applyTrail = (trail: TrailPreset) => {
    activeTrail = trail;
    syncTrailColors();
  };

  const setPlane = (planeId: PlaneId) => {
    if (planeId === currentPlaneId) return;
    currentPlaneId = planeId;
    body.remove(chassis.group);
    disposeGroupGeometries(chassis.group);
    chassis = createChassisForPlane(planeId, mats);
    body.add(chassis.group);
  };

  const updateVisuals = (
    time: number,
    steerInput: number,
    isBoosting: boolean,
    altitude: number,
    invulnTimer: number
  ) => {
    const hoverBob = Math.sin(time * 4.2) * 0.09 + Math.cos(time * 7.1) * 0.03;
    body.position.y = 0.92 + altitude + hoverBob;

    const leftRot = steerInput < -0.1 ? Math.min(0.65, -steerInput * 0.65) : 0.04;
    const rightRot = steerInput > 0.1 ? Math.min(0.65, steerInput * 0.65) : 0.04;
    for (let i = 0; i < chassis.leftFlaps.length; i++) {
      chassis.leftFlaps[i].rotation.x = leftRot;
    }
    for (let i = 0; i < chassis.rightFlaps.length; i++) {
      chassis.rightFlaps[i].rotation.x = rightRot;
    }

    if (chassis.haloRing) {
      chassis.haloRing.rotation.z = time * (isBoosting ? 4.2 : 1.6);
    }
    if (chassis.outerHaloRing) {
      chassis.outerHaloRing.rotation.z = -time * (isBoosting ? 3.2 : 1.15);
    }

    const flicker = 0.88 + Math.sin(time * 52) * 0.12 + Math.cos(time * 37) * 0.08;
    const lenScale = (isBoosting ? 2.15 : 0.92) * flicker;
    const radScale = isBoosting ? 1.32 : 0.92;
    for (let i = 0; i < chassis.flames.length; i++) {
      chassis.flames[i].scale.set(radScale, radScale, lenScale);
    }

    if (activeTrail?.rainbow) {
      const hue = (time * (isBoosting ? 0.55 : 0.28)) % 1;
      currentFlameColor.setHSL(hue, 0.95, isBoosting ? 0.68 : 0.58);
      hoverGlowMat.color.copy(currentFlameColor);
    } else {
      currentFlameColor.lerp(isBoosting ? boostEngineColor : baseEngineColor, 0.18);
    }

    flameMat.color.copy(currentFlameColor);
    engineLight.color.copy(currentFlameColor);
    engineLight.intensity = isBoosting ? 9.5 * flicker : 4.2 * flicker;

    const heightNorm = Math.max(0, Math.min(1, altitude / 9));
    shadowPlane.position.y = 0.04;
    const sScale = 1 + heightNorm * 0.55;
    shadowPlane.scale.set(sScale, 1, sScale);
    shadowMat.opacity = Math.max(0.14, 0.62 * (1 - heightNorm * 0.72));

    hoverGlowMat.opacity = Math.max(0.1, (0.36 + Math.sin(time * 9) * 0.08) * (1 - heightNorm));

    if (invulnTimer > 0) {
      body.visible = Math.floor(invulnTimer * 18) % 2 === 0;
    } else {
      body.visible = true;
    }
  };

  return {
    root,
    body,
    shadowPlane,
    engineLight,
    applyLivery,
    applyTrail,
    setPlane,
    updateVisuals,
  };
}
