import * as THREE from 'three';

export interface WorldMaterials {
  sandstone: THREE.MeshStandardMaterial;
  darkRock: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  hazardAmber: THREE.MeshStandardMaterial;
  hazardRed: THREE.MeshBasicMaterial;
  ringMetal: THREE.MeshStandardMaterial;
  ringGlow: THREE.MeshBasicMaterial;
  goldGlow: THREE.MeshBasicMaterial;
  shardGlow: THREE.MeshStandardMaterial;
  shieldGlow: THREE.MeshStandardMaterial;
  rampTop: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  crystalGlow: THREE.MeshStandardMaterial;
  magmaGlow: THREE.MeshStandardMaterial;
}

export type TrackEntityKind =
  | 'SPIRE'
  | 'CRYSTAL'
  | 'PYLON'
  | 'DRONE_GATE'
  | 'CRUSHER'
  | 'BARRIER'
  | 'RAMP'
  | 'RING'
  | 'AIR_RING'
  | 'SHARD'
  | 'SHIELD';

export interface TrackEntity {
  kind: TrackEntityKind;
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  halfWidth: number;
  height: number;
  halfDepth: number;
  patrolAmp: number;
  patrolSpeed: number;
  patrolPhase: number;
  baseX: number;
  triggered: boolean;
  nearMissed: boolean;
  spinTarget?: THREE.Object3D;
  railTarget?: THREE.Object3D;
}

export function createWorldMaterials(
  sandstoneTex: THREE.CanvasTexture,
  rampTex: THREE.CanvasTexture,
  shadowTex: THREE.CanvasTexture,
  initialRingColor: number
): WorldMaterials {
  return {
    sandstone: new THREE.MeshStandardMaterial({
      map: sandstoneTex,
      roughness: 0.9,
      metalness: 0.02,
    }),
    darkRock: new THREE.MeshStandardMaterial({
      color: 0x5c3024,
      roughness: 0.94,
      metalness: 0.04,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x2a3342,
      roughness: 0.34,
      metalness: 0.84,
    }),
    hazardAmber: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.65,
      emissive: 0x78350f,
      emissiveIntensity: 0.55,
    }),
    hazardRed: new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.82,
    }),
    ringMetal: new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.25,
      metalness: 0.82,
    }),
    ringGlow: new THREE.MeshBasicMaterial({
      color: initialRingColor,
      transparent: true,
      opacity: 0.92,
    }),
    goldGlow: new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.95,
    }),
    shardGlow: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      roughness: 0.14,
      metalness: 0.75,
    }),
    shieldGlow: new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.5,
    }),
    rampTop: new THREE.MeshStandardMaterial({
      map: rampTex,
      roughness: 0.35,
      metalness: 0.55,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.35,
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
    crystalGlow: new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.85,
      roughness: 0.16,
      metalness: 0.42,
    }),
    magmaGlow: new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 1.05,
      roughness: 0.28,
      metalness: 0.35,
    }),
  };
}

/**
 * Multi-tiered composite sandstone mesa (3-6 stacked geological strata, bottom-center pivot).
 */
export function buildMesa(
  mats: WorldMaterials,
  width: number,
  height: number,
  depth: number,
  seed: number
): THREE.Group {
  const group = new THREE.Group();
  const tiers = 3 + (seed % 2);
  let yCursor = 0;

  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const tierH = (height / tiers) * (i === 0 ? 1.2 : i === tiers - 1 ? 0.72 : 1.0);
    const rx = width * (1 - t * 0.26);
    const rz = depth * (1 - t * 0.22);
    const sides = 6 + ((seed + i) % 3);

    const geo = new THREE.CylinderGeometry(rx * 0.84, rx, tierH, sides);
    geo.scale(1, 1, rz / rx);
    const mesh = new THREE.Mesh(geo, i % 2 === 0 ? mats.sandstone : mats.darkRock);
    mesh.position.y = yCursor + tierH / 2 - 0.2;
    mesh.position.x = ((seed * (i + 1) * 17) % 10 - 5) * 0.25 * t;
    mesh.rotation.y = (seed * 0.7 + i * 0.45) % Math.PI;
    mesh.receiveShadow = true;
    group.add(mesh);

    yCursor += tierH * 0.92;
  }

  // Flat cap-rock plateau shelf
  const capGeo = new THREE.CylinderGeometry(width * 0.52, width * 0.58, height * 0.08, 7);
  capGeo.scale(1, 1, depth / width);
  const cap = new THREE.Mesh(capGeo, mats.sandstone);
  cap.position.y = yCursor + height * 0.02;
  group.add(cap);

  return group;
}

/**
 * Soaring natural sandstone canyon arch spanning overhead across the entire track.
 */
export function buildCanyonArch(mats: WorldMaterials): THREE.Group {
  const group = new THREE.Group();
  const span = 30;
  const archHeight = 20;

  // Left & right thick rock legs seated flush in the desert
  const legGeo = new THREE.CylinderGeometry(3.2, 5.4, archHeight, 7);
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(legGeo, mats.sandstone);
    leg.position.set(side * (span * 0.52), archHeight / 2 - 0.5, 0);
    leg.rotation.z = side * 0.14;
    group.add(leg);

    // Base talus rock mound
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 0), mats.darkRock);
    base.scale.set(1.4, 0.55, 1.3);
    base.position.set(side * (span * 0.56), 1.1, 0);
    group.add(base);
  });

  // Curved natural rock lintel bridge
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-span * 0.48, archHeight - 2.5, 0),
    new THREE.Vector3(-span * 0.22, archHeight + 3.2, 0.6),
    new THREE.Vector3(0, archHeight + 4.4, -0.4),
    new THREE.Vector3(span * 0.22, archHeight + 3.0, 0.5),
    new THREE.Vector3(span * 0.48, archHeight - 2.5, 0),
  ]);
  const bridgeGeo = new THREE.TubeGeometry(curve, 14, 2.8, 6, false);
  const bridge = new THREE.Mesh(bridgeGeo, mats.sandstone);
  bridge.scale.set(1, 0.85, 1.45);
  group.add(bridge);

  return group;
}

/**
 * Track obstacle: layered jagged sandstone rock spire.
 */
export function createSpireEntity(mats: WorldMaterials, x: number, z: number): TrackEntity {
  const group = new THREE.Group();
  const height = 7.2 + Math.random() * 4.5;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.05, 1.3, 6), mats.darkRock);
  base.position.y = 0.65;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.5, height * 0.72, 6), mats.sandstone);
  shaft.position.y = 1.1 + (height * 0.72) / 2;
  shaft.rotation.y = Math.random() * Math.PI;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.72, height * 0.28, 5), mats.sandstone);
  tip.position.y = 1.1 + height * 0.72 + (height * 0.28) / 2 - 0.1;
  tip.rotation.y = Math.random() * Math.PI;
  tip.castShadow = true;
  group.add(tip);

  // Subtle side boulder
  const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mats.darkRock);
  boulder.position.set(1.1, 0.45, 0.4);
  boulder.scale.set(1, 0.7, 0.9);
  group.add(boulder);

  // Grounded contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  group.position.set(x, 0, z);
  return {
    kind: 'SPIRE',
    group,
    x,
    y: 0,
    z,
    halfWidth: 1.55,
    height,
    halfDepth: 1.45,
    patrolAmp: 0,
    patrolSpeed: 0,
    patrolPhase: 0,
    baseX: x,
    triggered: false,
    nearMissed: false,
  };
}

/**
 * Track obstacle: industrial hazard sentinel pylon (can patrol sideways in later sectors).
 */
export function createPylonEntity(
  mats: WorldMaterials,
  x: number,
  z: number,
  patrolAmp = 0
): TrackEntity {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.7, 8), mats.steel);
  plinth.position.y = 0.35;
  plinth.castShadow = true;
  group.add(plinth);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 4.4, 8), mats.steel);
  column.position.y = 2.8;
  column.castShadow = true;
  group.add(column);

  // Glowing rotating beacon ring
  const beaconGroup = new THREE.Group();
  beaconGroup.position.y = 4.6;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.13, 8, 18), mats.hazardAmber);
  ring.rotation.x = Math.PI / 2;
  beaconGroup.add(ring);

  const finGeo = new THREE.BoxGeometry(2.3, 0.22, 0.16);
  const fin = new THREE.Mesh(finGeo, mats.hazardAmber);
  beaconGroup.add(fin);
  group.add(beaconGroup);

  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), mats.hazardRed);
  crown.position.y = 5.45;
  group.add(crown);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  group.position.set(x, 0, z);
  return {
    kind: 'PYLON',
    group,
    x,
    y: 0,
    z,
    halfWidth: 1.25,
    height: 5.8,
    halfDepth: 1.2,
    patrolAmp,
    patrolSpeed: 1.35 + Math.random() * 0.7,
    patrolPhase: Math.random() * Math.PI * 2,
    baseX: x,
    triggered: false,
    nearMissed: false,
    spinTarget: beaconGroup,
  };
}

/**
 * Low sweeping energy barrier: jump over it off a ramp or weave past it!
 */
export function createBarrierEntity(
  mats: WorldMaterials,
  x: number,
  z: number,
  width = 8.4
): TrackEntity {
  const group = new THREE.Group();
  const postGeo = new THREE.BoxGeometry(0.75, 2.75, 0.85);
  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(postGeo, mats.steel);
    post.position.set(side * (width / 2), 1.375, 0);
    post.castShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.96), mats.hazardAmber);
    cap.position.set(side * (width / 2), 2.75, 0);
    group.add(cap);
  });

  // Twin glowing laser bars
  [1.15, 2.05].forEach((by) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width - 0.5, 0.28, 0.24), mats.hazardRed);
    beam.position.set(0, by, 0);
    group.add(beam);
  });

  group.position.set(x, 0, z);
  return {
    kind: 'BARRIER',
    group,
    x,
    y: 0,
    z,
    halfWidth: width / 2,
    height: 2.6,
    halfDepth: 0.7,
    patrolAmp: 0,
    patrolSpeed: 0,
    patrolPhase: 0,
    baseX: x,
    triggered: false,
    nearMissed: false,
  };
}

/**
 * Beveled metallic jump ramp with illuminated chevron surface.
 */
export function createRampEntity(mats: WorldMaterials, x: number, z: number): TrackEntity {
  const group = new THREE.Group();
  const w = 5.0;
  const h = 1.65;
  const len = 7.2;

  // Wedge side profile
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(len, 0);
  wedgeShape.lineTo(0, h);
  wedgeShape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: w,
    bevelEnabled: false,
  });
  // Orient so low edge faces +Z (incoming player) and high lip faces -Z
  wedgeGeo.translate(-len / 2, 0, -w / 2);
  wedgeGeo.rotateY(Math.PI / 2);
  const wedge = new THREE.Mesh(wedgeGeo, mats.steel);
  wedge.castShadow = true;
  wedge.receiveShadow = true;
  group.add(wedge);

  // Sloped illuminated chevron top deck
  const deckLen = Math.hypot(len, h);
  const deckAngle = Math.atan2(h, len);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.24, deckLen), mats.rampTop);
  deck.position.set(0, h / 2 + 0.04, 0);
  deck.rotation.x = -Math.PI / 2 + deckAngle;
  group.add(deck);

  // Glowing lip bar at top edge
  const lip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.22), mats.ringGlow);
  lip.position.set(0, h + 0.05, -len / 2);
  group.add(lip);

  group.position.set(x, 0, z);
  return {
    kind: 'RAMP',
    group,
    x,
    y: 0,
    z,
    halfWidth: w / 2 + 0.4,
    height: h,
    halfDepth: len / 2,
    patrolAmp: 0,
    patrolSpeed: 0,
    patrolPhase: 0,
    baseX: x,
    triggered: false,
    nearMissed: false,
  };
}

/**
 * Solar boost ring (grounded or elevated mid-air bonus gold ring).
 */
export function createRingEntity(
  mats: WorldMaterials,
  x: number,
  y: number,
  z: number,
  elevated: boolean
): TrackEntity {
  const group = new THREE.Group();
  const radius = elevated ? 3.2 : 2.95;

  const ringGroup = new THREE.Group();
  ringGroup.position.y = y;

  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.22, 10, 28),
    mats.ringMetal
  );
  ringGroup.add(outer);

  const innerGlow = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.26, 0.11, 8, 28),
    elevated ? mats.goldGlow : mats.ringGlow
  );
  ringGroup.add(innerGlow);

  // 4 sleek emitter fins pointing inward
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.35), mats.hazardAmber);
    fin.position.set(Math.cos(a) * (radius + 0.22), Math.sin(a) * (radius + 0.22), 0);
    fin.rotation.z = a - Math.PI / 2;
    ringGroup.add(fin);
  }
  group.add(ringGroup);

  // Ground anchor struts for standard track rings
  if (!elevated) {
    const strutGeo = new THREE.BoxGeometry(0.28, y - radius + 0.8, 0.32);
    [-1, 1].forEach((side) => {
      const strut = new THREE.Mesh(strutGeo, mats.steel);
      strut.position.set(side * (radius * 0.72), (y - radius + 0.8) / 2, 0);
      strut.rotation.z = side * -0.18;
      group.add(strut);
    });
  }

  group.position.set(x, 0, z);
  return {
    kind: elevated ? 'AIR_RING' : 'RING',
    group,
    x,
    y,
    z,
    halfWidth: radius + 0.45,
    height: radius + 0.45,
    halfDepth: 1.6,
    patrolAmp: 0,
    patrolSpeed: 0,
    patrolPhase: 0,
    baseX: x,
    triggered: false,
    nearMissed: false,
    spinTarget: ringGroup,
  };
}

/**
 * Spinning amber energy shard collectible.
 */
export function createShardEntity(mats: WorldMaterials, x: number, y: number, z: number): TrackEntity {
  const group = new THREE.Group();
  const spin = new THREE.Group();
  spin.position.y = y;

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), mats.shardGlow);
  gem.scale.set(0.85, 1.35, 0.85);
  spin.add(gem);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 6, 18), mats.goldGlow);
  halo.rotation.x = Math.PI / 3;
  spin.add(halo);

  group.add(spin);
  group.position.set(x, 0, z);

  return {
    kind: 'SHARD',
    group,
    x,
    y,
    z,
    halfWidth: 1.55,
    height: 1.8,
    halfDepth: 1.4,
    patrolAmp: 0,
    patrolSpeed: 0,
    patrolPhase: 0,
    baseX: x,
    triggered: false,
    nearMissed: false,
    spinTarget: spin,
  };
}

/**
 * Emerald shield repair cell collectible.
 */
export function createShieldEntity(mats: WorldMaterials, x: number, z: number): TrackEntity {
  const group = new THREE.Group();
  const spin = new THREE.Group();
  spin.position.y = 1.65;

  const barA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.32), mats.shieldGlow);
  const barB = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.32, 0.32), mats.shieldGlow);
  spin.add(barA, barB);

  const cage = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.02, 0),
    new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
    })
  );
  spin.add(cage);

  group.add(spin);
  group.position.set(x, 0, z);

  return {
    kind: 'SHIELD',
    group,
    x,
    y: 1.65,
    z,
    halfWidth: 1.65,
    height: 2.0,
    halfDepth: 1.5,
    patrolAmp: 0,
    patrolSpeed: 0,
    patrolPhase: 0,
    baseX: x,
    triggered: false,
    nearMissed: false,
    spinTarget: spin,
  };
}

/**
 * Twilight Gorge obstacle: luminous multi-faceted amethyst quartz spire cluster.
 */
export function createCrystalEntity(mats: WorldMaterials, x: number, z: number): TrackEntity {
  const group = new THREE.Group();
  const height = 7.4 + Math.random() * 3.8;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.05, 1.0, 6), mats.darkRock);
  base.position.y = 0.5;
  base.castShadow = true;
  group.add(base);

  const mainCrystal = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, height, 6),
    mats.crystalGlow
  );
  mainCrystal.position.y = 0.8 + height / 2;
  mainCrystal.rotation.y = Math.random() * Math.PI;
  mainCrystal.castShadow = true;
  group.add(mainCrystal);

  [-1, 1].forEach((side, idx) => {
    const subH = height * (0.48 + idx * 0.12);
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.62, subH, 5), mats.crystalGlow);
    shard.position.set(side * 0.92, 0.7 + subH / 2, idx === 0 ? 0.35 : -0.3);
    shard.rotation.z = side * -0.24;
    shard.rotation.x = idx === 0 ? 0.12 : -0.1;
    group.add(shard);
  });

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 5.0), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  group.position.set(x, 0, z);
  return {
    kind: 'CRYSTAL',
    group,
    x,
    y: 0,
    z,
    halfWidth: 1.5,
    height,
    halfDepth: 1.4,
    patrolAmp: 0,
    patrolSpeed: 0,
    patrolPhase: 0,
    baseX: x,
    triggered: false,
    nearMissed: false,
  };
}

/**
 * Sonic Surge obstacle: twin hover-drone pods linked by a sweeping plasma tether.
 * Weave around it laterally OR launch off a ramp to soar right over it!
 */
export function createDroneGateEntity(
  mats: WorldMaterials,
  x: number,
  z: number,
  patrolAmp = 3.6,
  patrolSpeed = 1.65
): TrackEntity {
  const group = new THREE.Group();
  const width = 5.4;

  const spinGroup = new THREE.Group();
  spinGroup.position.y = 1.45;

  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mats.steel);
    pod.position.set(side * (width / 2), 0, 0);
    pod.scale.set(1.0, 0.85, 1.3);
    pod.castShadow = true;
    spinGroup.add(pod);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 16), mats.hazardAmber);
    halo.position.set(side * (width / 2), 0, 0);
    halo.rotation.x = Math.PI / 2;
    spinGroup.add(halo);
  });

  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(width - 0.6, 0.24, 0.24), mats.hazardRed);
  beamTop.position.y = 0.35;
  const beamLow = new THREE.Mesh(new THREE.BoxGeometry(width - 0.6, 0.24, 0.24), mats.hazardRed);
  beamLow.position.y = -0.35;
  spinGroup.add(beamTop, beamLow);

  group.add(spinGroup);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width + 1.2, 2.4), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  group.position.set(x, 0, z);
  return {
    kind: 'DRONE_GATE',
    group,
    x,
    y: 0,
    z,
    halfWidth: width / 2,
    height: 2.55,
    halfDepth: 0.75,
    patrolAmp,
    patrolSpeed,
    patrolPhase: Math.random() * Math.PI * 2,
    baseX: x,
    triggered: false,
    nearMissed: false,
  };
}

/**
 * Solar Fury obstacle: massive shifting basalt & magma piston monolith.
 */
export function createCrusherEntity(
  mats: WorldMaterials,
  x: number,
  z: number,
  patrolAmp = 2.6,
  patrolPhase = 0
): TrackEntity {
  const group = new THREE.Group();
  const width = 3.6;
  const height = 7.4;

  const block = new THREE.Mesh(new THREE.BoxGeometry(width, height, 2.1), mats.darkRock);
  block.position.y = height / 2;
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  // Glowing molten magma fissure ribs
  [1.4, 3.3, 5.2].forEach((ry) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.26, 2.24), mats.magmaGlow);
    rib.position.y = ry;
    group.add(rib);
  });

  const cap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.45, 2.4), mats.steel);
  cap.position.y = height + 0.22;
  group.add(cap);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width + 1.4, 3.6), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  let railTarget: THREE.Object3D | undefined;
  if (patrolAmp > 0.1) {
    const railGroup = new THREE.Group();
    const slideSpan = patrolAmp * 2 + width;
    const railBase = new THREE.Mesh(
      new THREE.BoxGeometry(slideSpan, 0.07, 1.75),
      mats.steel
    );
    railBase.position.y = 0.035;
    railBase.receiveShadow = true;
    railGroup.add(railBase);

    const railGlow = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(1, slideSpan - 0.35), 0.11, 0.42),
      mats.magmaGlow
    );
    railGlow.position.y = 0.06;
    railGroup.add(railGlow);

    [-1, 1].forEach((side) => {
      const bumper = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.36, 1.95),
        mats.hazardAmber
      );
      bumper.position.set(side * (slideSpan / 2), 0.18, 0);
      railGroup.add(bumper);
    });

    group.add(railGroup);
    railTarget = railGroup;
  }

  group.position.set(x, 0, z);
  return {
    kind: 'CRUSHER',
    group,
    x,
    y: 0,
    z,
    halfWidth: width / 2,
    height,
    halfDepth: 1.15,
    patrolAmp,
    patrolSpeed: 1.85,
    patrolPhase,
    baseX: x,
    triggered: false,
    nearMissed: false,
    railTarget,
  };
}

