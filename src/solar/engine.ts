import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SolarAudioEngine } from './audio';
import { buildHovercraft, HovercraftRig } from './craft';
import {
  computeLoadoutBonuses,
  HudThemeId,
  LoadoutBonuses,
  PlaneId,
  TOPOGRAPHY_PRESETS,
  TopographyId,
  TRAIL_PRESETS,
  TrailId,
} from './premium';
import { getUtcDateKey, HULL_DAMAGED_THRESHOLD } from './economy';
import {
  createContactShadowTexture,
  createDesertFloorTexture,
  createRampChevronTexture,
  createSandstoneTexture,
  createSkyTexture,
  createTrackTexture,
} from './textures';
import {
  BIOME_ORDER,
  BIOME_PRESETS,
  BiomeId,
  BlitzMedal,
  CalloutEvent,
  CameraMode,
  CraftUpgrades,
  GAME_MODE_SPECS,
  GameMode,
  GameState,
  getBlitzMedal,
  getDailySpotlightMode,
  HudState,
  LIVERY_PRESETS,
  LiveryId,
  RunReport,
  SPOTLIGHT_BONUS_MULT,
} from './types';
import {
  buildCanyonArch,
  buildMesa,
  createBarrierEntity,
  createCrusherEntity,
  createCrystalEntity,
  createDroneGateEntity,
  createPylonEntity,
  createRampEntity,
  createRingEntity,
  createShardEntity,
  createSpireEntity,
  createWorldMaterials,
  TrackEntity,
  WorldMaterials,
} from './world';

const HIGH_SCORE_KEY = 'solar_drift_high_score_v1';
const TRACK_HALF_WIDTH = 11.4;
const SECTOR_LENGTH = 1100;

// Reusable module-scope math helpers (zero GC inside render loop)
const _dummy = new THREE.Object3D();
const _targetColor = new THREE.Color();
const _camLookAt = new THREE.Vector3();

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

export class SolarDriftEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudState) => void;
  private onCallout: (ev: CalloutEvent) => void;
  private onRunComplete?: (report: RunReport) => void;
  public audio: SolarAudioEngine;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudAccumulator = 0;

  // Lighting & atmosphere
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private fog!: THREE.FogExp2;
  private skyMesh!: THREE.Mesh;
  private skyTextures: Record<BiomeId, THREE.CanvasTexture> = {} as Record<
    BiomeId,
    THREE.CanvasTexture
  >;
  private topoSkyTextures: Partial<Record<TopographyId, THREE.CanvasTexture>> = {};
  private furySkyTexture: THREE.CanvasTexture | null = null;
  private manualBiome = false;
  private rockMat!: THREE.MeshStandardMaterial;

  // Moving scrolling textures & scenery
  private trackTex!: THREE.CanvasTexture;
  private desertTex!: THREE.CanvasTexture;
  private desertMat!: THREE.MeshStandardMaterial;
  private worldMats!: WorldMaterials;
  private craft!: HovercraftRig;

  private mesas: THREE.Group[] = [];
  private arches: THREE.Group[] = [];
  private entities: TrackEntity[] = [];
  private nextSpawnZ = -60;
  private spawnCounter = 0;

  // Instanced ambient dust motes & speed lines
  private dustMesh!: THREE.InstancedMesh;
  private dustData: Array<{ x: number; y: number; z: number; s: number; drift: number }> = [];
  private streakMesh!: THREE.InstancedMesh;
  private streakData: Array<{ x: number; y: number; z: number; len: number }> = [];

  // Instanced burst particles (sparks on rings, near-misses, impacts)
  private burstMesh!: THREE.InstancedMesh;
  private bursts: BurstParticle[] = [];

  // Instanced flanking boulders
  private rockMesh!: THREE.InstancedMesh;
  private rockData: Array<{ x: number; z: number; sx: number; sy: number; sz: number; ry: number }> =
    [];

  // Game state
  private gameState: GameState = 'TITLE';
  private biome: BiomeId = 'GOLDEN_MESA';
  private topographyId: TopographyId = 'RED_MESA';
  private useCustomTopography = false;
  private autoBiome = true;
  private livery: LiveryId = 'ALPINE_WHITE';
  private planeId: PlaneId = 'STRIKER_MK1';
  private trailId: TrailId = 'LIVERY_DEFAULT';
  private hudThemeId: HudThemeId = 'HUD_AMBER';
  private cameraMode: CameraMode = 'CHASE';
  private bonuses: LoadoutBonuses = computeLoadoutBonuses({
    planeId: 'STRIKER_MK1',
    topographyId: 'RED_MESA',
    trailId: 'LIVERY_DEFAULT',
    hudThemeId: 'HUD_AMBER',
    upgrades: { nitro: 0, shield: 0, magnet: 0, handling: 0 },
    hasSolarPass: false,
  });

  private score = 0;
  private highScore = 0;
  private distance = 0;
  private speed = 56; // world units / sec
  private peakSpeedKmh = 0;
  private boost = 65; // 0..100
  private isBoosting = false;
  private shields = 3;
  private maxShields = 3;
  private shieldRegenTimer = 0;
  private hullIntegrity = 100;
  private impactsTaken = 0;
  private upgrades: CraftUpgrades = { nitro: 0, shield: 0, magnet: 0, handling: 0 };
  private hasSolarPass = false;
  private combo = 1;
  private maxCombo = 1;
  private comboTimer = 0; // seconds remaining
  private maxComboTime = 4.6;
  private ringsPassed = 0;
  private nearMisses = 0;
  private shardsCollected = 0;
  private creditsEarnedRun = 0;
  private reviveUsedThisRun = false;
  private freeRevivesRemaining = 0;
  private runReported = false;
  private gameMode: GameMode = 'ENDLESS';
  private timeRemaining = 90;
  private overdriveTimer = 0;
  private endReason: 'SHIELDS' | 'TIME' | null = null;
  private sector = 1;
  private feverCounter = 0;
  private milestoneTimer = 0;
  private blitzOvertimeTriggered = false;
  private sonicResonanceStreak = 0;
  private resonanceTimer = 0;
  private resonanceSparkAccum = 0;
  private blitzMedal: BlitzMedal = null;
  private blitzMedalBonus = 0;
  private calloutId = 1;

  // Craft physics
  private shipX = 0;
  private shipVx = 0;
  private shipY = 0; // altitude above road
  private shipVy = 0;
  private wasAirborne = false;
  private airTime = 0;
  private shipRoll = 0;
  private shipPitch = 0;
  private invulnTimer = 0;
  private shakeMag = 0;
  private hitFlash = 0;
  private prefersReducedMotion = false;

  // Input state
  private keys = new Set<string>();
  private pointerActive = false;
  private pointerTargetX: number | null = null;
  private pointerBoostHold = false;
  private touchBoostHold = false;

  // Resize & context handlers
  private handleResizeBound: () => void;
  private resizeObserver: ResizeObserver | null = null;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudState) => void,
    onCallout: (ev: CalloutEvent) => void,
    onRunComplete?: (report: RunReport) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onCallout = onCallout;
    this.onRunComplete = onRunComplete;
    this.audio = new SolarAudioEngine();

    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(HIGH_SCORE_KEY);
        if (saved) {
          const parsed = parseInt(saved, 10);
          if (!Number.isNaN(parsed)) this.highScore = parsed;
        }
      } catch {
        // Ignore SecurityError when third-party storage is blocked in iframes
      }
      try {
        this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch {
        this.prefersReducedMotion = false;
      }
    }

    // Software WebGL detection from renderer string (never UA)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.handleResizeBound = this.handleResize.bind(this);
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handleKeyUpBound = this.handleKeyUp.bind(this);

    try {
      this.initThree();
      this.buildScene();
      this.bindEvents();
      this.emitHud();
      this.lastTime = performance.now();
      this.startLoop();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL initialization failed';
      this.onHudUpdate({
        ...this.snapshotHud(),
        webglError: msg,
      });
    }
  }

  private initThree() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    this.container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.stopLoop();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lastTime = performance.now();
      this.startLoop();
    });

    this.scene = new THREE.Scene();
    const initialPreset = BIOME_PRESETS[this.biome];
    this.scene.background = new THREE.Color(initialPreset.fogColor);
    this.fog = new THREE.FogExp2(initialPreset.fogColor, initialPreset.fogDensity);
    this.scene.fog = this.fog;

    // Studio PMREM reflections on every device so metallic livery & canopy stay rich
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.65;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.5, 420);
    this.camera.position.set(0, 4.4, 9.6);
  }

  private buildScene() {
    const preset = BIOME_PRESETS[this.biome];
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Pre-generate sky dome textures for all 3 biomes + Volcanic Rift for Solar Fury
    BIOME_ORDER.forEach((id) => {
      this.skyTextures[id] = createSkyTexture(BIOME_PRESETS[id]);
    });
    this.furySkyTexture = createSkyTexture({
      skyTop: '#16070B',
      skyMid: '#591616',
      skyHorizon: '#F97316',
      sunColor: '#FDE047',
    });

    const skyGeo = new THREE.SphereGeometry(340, 28, 18);
    const skyMat = new THREE.MeshBasicMaterial({
      map: this.skyTextures[this.biome],
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    // Align sun straight ahead on -Z horizon
    this.skyMesh.rotation.y = Math.PI / 2;
    this.scene.add(this.skyMesh);

    // Warm / cool 3-point outdoor canyon lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      preset.hemiSkyColor,
      preset.hemiGroundColor,
      preset.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(preset.keyLightColor, preset.keyLightIntensity);
    this.keyLight.position.set(28, 36, -65);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 5;
      this.keyLight.shadow.camera.far = 180;
      const d = 32;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.03;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(preset.rimLightColor, 0.95);
    this.rimLight.position.set(-22, 16, 26);
    this.scene.add(this.rimLight);

    // Procedural textures
    this.trackTex = createTrackTexture(maxAniso);
    const sandstoneTex = createSandstoneTexture(maxAniso);
    this.desertTex = createDesertFloorTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const rampTex = createRampChevronTexture(maxAniso);

    this.worldMats = createWorldMaterials(sandstoneTex, rampTex, shadowTex, preset.ringColor);

    // Vast outer desert basin (extends past horizon fog — never an indoor box!)
    const desertGeo = new THREE.PlaneGeometry(520, 440);
    desertGeo.rotateX(-Math.PI / 2);
    this.desertMat = new THREE.MeshStandardMaterial({
      map: this.desertTex,
      color: preset.sandTint,
      roughness: 0.96,
      metalness: 0.0,
    });
    const desertFloor = new THREE.Mesh(desertGeo, this.desertMat);
    desertFloor.position.set(0, -0.08, -140);
    desertFloor.receiveShadow = true;
    this.scene.add(desertFloor);

    // Central canyon alloy runway (offset +0.08m above desert floor to avoid Z-fighting)
    const trackGeo = new THREE.PlaneGeometry(TRACK_HALF_WIDTH * 2 + 4.4, 340);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshStandardMaterial({
      map: this.trackTex,
      roughness: 0.62,
      metalness: 0.22,
    });
    const trackMesh = new THREE.Mesh(trackGeo, trackMat);
    trackMesh.position.set(0, 0, -135);
    trackMesh.receiveShadow = true;
    this.scene.add(trackMesh);

    // Towering stratified mesas bounding left & right of canyon
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const distOut = 28 + (i % 4) * 14 + Math.random() * 14;
      const w = 11 + (i % 5) * 4.5;
      const h = 16 + (i % 4) * 11 + Math.random() * 10;
      const d = 12 + (i % 3) * 5;
      const mesa = buildMesa(this.worldMats, w, h, d, i + 7);
      mesa.position.set(side * distOut, -0.08, -i * 12.5 + 15);
      this.scene.add(mesa);
      this.mesas.push(mesa);
    }

    // 3 soaring natural sandstone arches spanning across the runway
    for (let i = 0; i < 3; i++) {
      const arch = buildCanyonArch(this.worldMats);
      arch.position.set(0, -0.08, -65 - i * 105);
      this.scene.add(arch);
      this.arches.push(arch);
    }

    // Instanced flanking desert boulders (80 rocks along track shoulders)
    const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
    this.rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.rockMesh = new THREE.InstancedMesh(rockGeo, this.rockMat, 80);
    this.rockMesh.frustumCulled = false;
    const rockTint = new THREE.Color();
    for (let i = 0; i < 80; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (TRACK_HALF_WIDTH + 3.2 + Math.random() * 18);
      const z = -Math.random() * 290 + 18;
      const s = 0.55 + Math.random() * 1.45;
      this.rockData.push({
        x,
        z,
        sx: s * (0.9 + Math.random() * 0.4),
        sy: s * (0.45 + Math.random() * 0.45),
        sz: s * (0.9 + Math.random() * 0.4),
        ry: Math.random() * Math.PI * 2,
      });
      rockTint.setHSL(0.05 + (Math.random() - 0.5) * 0.02, 0.46, 0.36 + Math.random() * 0.14);
      this.rockMesh.setColorAt(i, rockTint);
    }
    this.rockMesh.instanceColor!.needsUpdate = true;
    this.scene.add(this.rockMesh);

    // Instanced golden canyon dust motes (75 particles)
    const dustGeo = new THREE.OctahedronGeometry(0.11, 0);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xffedd5,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, 75);
    this.dustMesh.frustumCulled = false;
    for (let i = 0; i < 75; i++) {
      this.dustData.push({
        x: (Math.random() - 0.5) * 44,
        y: 0.4 + Math.random() * 11,
        z: -Math.random() * 120 + 10,
        s: 0.6 + Math.random() * 1.1,
        drift: Math.random() * Math.PI * 2,
      });
    }
    this.scene.add(this.dustMesh);

    // Instanced nitro speed lines around periphery (40 streaks)
    const streakGeo = new THREE.BoxGeometry(0.045, 0.045, 5.2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xfff7ed,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, 40);
    this.streakMesh.frustumCulled = false;
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 5.5 + Math.random() * 9;
      this.streakData.push({
        x: Math.cos(angle) * rad,
        y: 1.2 + Math.abs(Math.sin(angle)) * 6.5,
        z: -Math.random() * 90,
        len: 0.8 + Math.random() * 1.4,
      });
    }
    this.scene.add(this.streakMesh);

    // Instanced burst sparks (90 reusable particles)
    const burstGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const burstMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstMesh = new THREE.InstancedMesh(burstGeo, burstMat, 90);
    this.burstMesh.frustumCulled = false;
    for (let i = 0; i < 90; i++) {
      this.bursts.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.burstMesh.setMatrixAt(i, _dummy.matrix);
      this.burstMesh.setColorAt(i, _targetColor.setHex(0xfbbf24));
    }
    this.burstMesh.instanceMatrix.needsUpdate = true;
    this.burstMesh.instanceColor!.needsUpdate = true;
    this.scene.add(this.burstMesh);

    // Build player's 12-part procedural hovercraft
    this.craft = buildHovercraft(LIVERY_PRESETS[this.livery], shadowTex);
    this.scene.add(this.craft.root);

    // Populate a few scenic rings ahead for the live title backdrop
    this.seedTitleScenicRings();

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private seedTitleScenicRings() {
    this.clearEntities();
    const ring1 = createRingEntity(this.worldMats, 0, 3.1, -48, false);
    const ring2 = createRingEntity(this.worldMats, -4.5, 3.1, -112, false);
    const ring3 = createRingEntity(this.worldMats, 4.5, 3.1, -176, false);
    this.addEntity(ring1);
    this.addEntity(ring2);
    this.addEntity(ring3);
  }

  private addEntity(e: TrackEntity) {
    this.scene.add(e.group);
    this.entities.push(e);
  }

  private clearEntities() {
    for (const e of this.entities) {
      this.scene.remove(e.group);
    }
    this.entities = [];
  }

  private spawnWave(z: number) {
    this.spawnCounter += 1;
    const laneX = () => (Math.random() - 0.5) * (TRACK_HALF_WIDTH * 1.62);
    const difficulty = Math.min(1, this.distance / 3600);
    const pattern = this.spawnCounter % 7;

    // === MODE 2: CANYON BLITZ (90s) — Cobalt Salt Flats Obstacle & Stunt Course ===
    if (this.gameMode === 'SOLAR_RUSH') {
      if (this.timeRemaining <= 15 && this.spawnCounter % 2 === 0) {
        const rx = (Math.random() - 0.5) * 6.5;
        this.addEntity(createRampEntity(this.worldMats, rx, z));
        this.addEntity(createBarrierEntity(this.worldMats, rx, z - 14, 9.4));
        this.addEntity(createSpireEntity(this.worldMats, rx > 0 ? -7.4 : 7.4, z - 12));
        this.addEntity(createRingEntity(this.worldMats, rx, 6.0, z - 24, true));
        this.addEntity(createRingEntity(this.worldMats, rx, 5.2, z - 36, true));
        return;
      }
      if (pattern === 0) {
        const rx = (Math.random() - 0.5) * 7.5;
        this.addEntity(createRampEntity(this.worldMats, rx, z));
        this.addEntity(createBarrierEntity(this.worldMats, rx, z - 15, 9.8));
        this.addEntity(createSpireEntity(this.worldMats, rx > 0 ? -7.2 : 7.2, z - 14));
        this.addEntity(createRingEntity(this.worldMats, rx, 6.0, z - 24, true));
        this.addEntity(createRingEntity(this.worldMats, rx, 5.2, z - 38, true));
      } else if (pattern === 1) {
        const cx = (Math.random() - 0.5) * 6.5;
        this.addEntity(createSpireEntity(this.worldMats, cx - 4.6, z));
        this.addEntity(createSpireEntity(this.worldMats, cx + 4.6, z));
        this.addEntity(createRingEntity(this.worldMats, cx, 3.1, z - 2, false));
        this.addEntity(createPylonEntity(this.worldMats, cx, z - 16, 3.4));
        this.addEntity(createShardEntity(this.worldMats, cx, 1.4, z - 9));
      } else if (pattern === 2) {
        const wing = Math.random() > 0.5 ? -4.8 : 4.8;
        this.addEntity(createRampEntity(this.worldMats, wing, z));
        this.addEntity(createBarrierEntity(this.worldMats, 0, z - 15, 11.4));
        this.addEntity(createSpireEntity(this.worldMats, -wing * 1.2, z - 4));
        this.addEntity(createRingEntity(this.worldMats, wing * 0.65, 5.8, z - 24, true));
      } else if (pattern === 3) {
        const side = Math.random() > 0.5 ? 1 : -1;
        this.addEntity(createPylonEntity(this.worldMats, side * 3.5, z, 3.8));
        this.addEntity(createSpireEntity(this.worldMats, -side * 7.6, z - 8));
        this.addEntity(createRingEntity(this.worldMats, -side * 4.5, 3.1, z - 14, false));
        this.addEntity(createBarrierEntity(this.worldMats, side * 3.5, z - 20, 7.2));
      } else if (pattern === 4) {
        const startX = (Math.random() - 0.5) * 10;
        const endX = -startX * 0.75;
        for (let i = 0; i < 3; i++) {
          const sx = THREE.MathUtils.lerp(startX, endX, i / 2);
          this.addEntity(createShardEntity(this.worldMats, sx, 1.4, z - i * 6));
        }
        this.addEntity(createPylonEntity(this.worldMats, 0, z - 9, 4.2));
        this.addEntity(createSpireEntity(this.worldMats, startX > 0 ? -6.5 : 6.5, z - 18));
        this.addEntity(createRingEntity(this.worldMats, endX, 3.1, z - 24, false));
      } else if (pattern === 5) {
        const offset = (Math.random() - 0.5) * 4;
        this.addEntity(createSpireEntity(this.worldMats, -7.2 + offset, z));
        this.addEntity(createSpireEntity(this.worldMats, 0.4 + offset, z - 10));
        this.addEntity(createSpireEntity(this.worldMats, 7.6 - offset, z));
        this.addEntity(createBarrierEntity(this.worldMats, -2.5 + offset, z - 19, 7.6));
        this.addEntity(createRingEntity(this.worldMats, 3.6 - offset, 3.1, z - 19, false));
      } else {
        const bx = (Math.random() - 0.5) * 5;
        this.addEntity(createRampEntity(this.worldMats, bx, z));
        this.addEntity(createBarrierEntity(this.worldMats, bx, z - 14, 9.0));
        this.addEntity(createPylonEntity(this.worldMats, -bx * 0.7, z - 21, 3.0));
        this.addEntity(createRingEntity(this.worldMats, bx, 5.8, z - 23, true));
      }
      return;
    }

    // === MODE 3: SONIC SURGE (75s) — Twilight Crystal Gorge & Hover-Drone Gauntlet ===
    if (this.gameMode === 'HYPER_MACH') {
      if (pattern === 0) {
        const rx = (Math.random() - 0.5) * 6;
        this.addEntity(createRampEntity(this.worldMats, rx, z));
        this.addEntity(createDroneGateEntity(this.worldMats, 0, z - 15, 4.4, 1.65));
        this.addEntity(createCrystalEntity(this.worldMats, rx > 0 ? -7.4 : 7.4, z - 8));
        this.addEntity(createRingEntity(this.worldMats, rx, 6.0, z - 24, true));
      } else if (pattern === 1) {
        const center = (Math.random() - 0.5) * 7;
        const gap = Math.max(4.0, 5.2 - difficulty * 0.9);
        this.addEntity(createCrystalEntity(this.worldMats, center - gap, z));
        this.addEntity(createCrystalEntity(this.worldMats, center + gap, z));
        this.addEntity(createPylonEntity(this.worldMats, center, z - 14, 3.4));
        this.addEntity(createShardEntity(this.worldMats, center, 1.4, z + 4));
        this.addEntity(createShardEntity(this.worldMats, center, 1.4, z - 4));
        this.addEntity(createRingEntity(this.worldMats, center, 3.1, z - 20, false));
      } else if (pattern === 2) {
        this.addEntity(createDroneGateEntity(this.worldMats, -2.5, z, 4.2, 1.7));
        this.addEntity(createCrystalEntity(this.worldMats, 7.2, z - 6));
        this.addEntity(createDroneGateEntity(this.worldMats, 2.5, z - 18, 4.2, 1.9));
        this.addEntity(createShardEntity(this.worldMats, laneX(), 1.4, z - 10));
      } else if (pattern === 3) {
        const offset = (Math.random() - 0.5) * 3.5;
        this.addEntity(createCrystalEntity(this.worldMats, -7.2 + offset, z));
        this.addEntity(createCrystalEntity(this.worldMats, 0.2 + offset, z - 10));
        this.addEntity(createCrystalEntity(this.worldMats, 7.4 - offset, z));
        this.addEntity(createDroneGateEntity(this.worldMats, -1.5, z - 19, 3.2, 1.6));
        this.addEntity(createRingEntity(this.worldMats, 3.6 - offset, 3.1, z - 19, false));
      } else if (pattern === 4) {
        const side = Math.random() > 0.5 ? 1 : -1;
        this.addEntity(createCrystalEntity(this.worldMats, side * 6.8, z));
        this.addEntity(createDroneGateEntity(this.worldMats, -side * 1.5, z - 8, 3.6, 1.65));
        this.addEntity(createCrystalEntity(this.worldMats, side * 4.5, z - 18));
        this.addEntity(createRingEntity(this.worldMats, -side * 4.5, 3.1, z - 21, false));
      } else if (pattern === 5) {
        const rx = (Math.random() - 0.5) * 5;
        this.addEntity(createRampEntity(this.worldMats, rx, z));
        this.addEntity(createCrystalEntity(this.worldMats, rx - 5.0, z - 14));
        this.addEntity(createCrystalEntity(this.worldMats, rx + 5.0, z - 14));
        this.addEntity(createBarrierEntity(this.worldMats, rx, z - 15, 8.6));
        this.addEntity(createRingEntity(this.worldMats, rx, 6.2, z - 24, true));
      } else {
        const startX = (Math.random() - 0.5) * 9;
        const endX = -startX * 0.7;
        for (let i = 0; i < 3; i++) {
          this.addEntity(createShardEntity(this.worldMats, THREE.MathUtils.lerp(startX, endX, i / 2), 1.4, z - i * 6));
        }
        this.addEntity(createPylonEntity(this.worldMats, startX * 0.6, z - 10, 3.2));
        this.addEntity(createCrystalEntity(this.worldMats, -startX * 0.5, z - 18));
        this.addEntity(createRingEntity(this.worldMats, endX, 3.1, z - 24, false));
      }
      return;
    }

    // === MODE 4: MAGMA GAUNTLET (60s) — Dense Crusher Course, Scarce Coins & Nitro ===
    if (this.gameMode === 'APEX_OVERDRIVE') {
      if (pattern === 0) {
        this.addEntity(createCrusherEntity(this.worldMats, -5.4, z, 2.5, 0));
        this.addEntity(createCrusherEntity(this.worldMats, 5.4, z, 2.5, Math.PI));
        this.addEntity(createBarrierEntity(this.worldMats, (Math.random() - 0.5) * 4, z - 15, 7.6));
        this.addEntity(createRingEntity(this.worldMats, 0, 3.1, z - 2, false));
      } else if (pattern === 1) {
        const rx = (Math.random() - 0.5) * 5.5;
        this.addEntity(createRampEntity(this.worldMats, rx, z));
        this.addEntity(createBarrierEntity(this.worldMats, rx, z - 14, 9.6));
        this.addEntity(createCrusherEntity(this.worldMats, rx > 0 ? -6.8 : 6.8, z - 14, 2.0, 0.5));
        this.addEntity(createRingEntity(this.worldMats, rx, 6.2, z - 23, true));
      } else if (pattern === 2) {
        const side = Math.random() > 0.5 ? 1 : -1;
        this.addEntity(createCrusherEntity(this.worldMats, side * 4.8, z, 2.6, 0));
        this.addEntity(createDroneGateEntity(this.worldMats, -side * 2.2, z - 14, 3.8, 1.8));
        this.addEntity(createSpireEntity(this.worldMats, side * 7.2, z - 18));
        this.addEntity(createShardEntity(this.worldMats, -side * 4.5, 1.4, z - 6));
      } else if (pattern === 3) {
        const offset = (Math.random() - 0.5) * 4;
        this.addEntity(createCrusherEntity(this.worldMats, -5.8 + offset, z, 2.2, 0.4));
        this.addEntity(createPylonEntity(this.worldMats, 4.5, z - 12, 3.6));
        this.addEntity(createBarrierEntity(this.worldMats, -3.5, z - 21, 7.2));
        this.addEntity(createShardEntity(this.worldMats, 2.5, 1.4, z - 6));
      } else if (pattern === 4) {
        const offset = (Math.random() - 0.5) * 3.0;
        this.addEntity(createCrusherEntity(this.worldMats, -7.0 + offset, z, 1.9, 0));
        this.addEntity(createSpireEntity(this.worldMats, 0.4 + offset, z - 9));
        this.addEntity(createCrusherEntity(this.worldMats, 7.2 - offset, z, 1.9, Math.PI));
        this.addEntity(createDroneGateEntity(this.worldMats, 0, z - 19, 3.4, 1.7));
      } else if (pattern === 5) {
        this.addEntity(createCrusherEntity(this.worldMats, -6.2, z - 6, 2.0, 0));
        this.addEntity(createCrusherEntity(this.worldMats, 6.2, z - 6, 2.0, Math.PI));
        this.addEntity(createRampEntity(this.worldMats, 0, z));
        this.addEntity(createBarrierEntity(this.worldMats, 0, z - 14, 8.2));
        this.addEntity(createRingEntity(this.worldMats, 0, 5.8, z - 22, true));
      } else {
        this.addEntity(createDroneGateEntity(this.worldMats, 0, z, 4.0, 1.85));
        this.addEntity(createSpireEntity(this.worldMats, -6.5, z - 14));
        this.addEntity(createSpireEntity(this.worldMats, 6.5, z - 14));
        this.addEntity(createPylonEntity(this.worldMats, 0, z - 22, 3.2));
      }
      return;
    }

    // === MODE 1: ENDLESS DRIFT — Unlimited-Time Hazard Survival ===
    if (this.milestoneTimer > 0) {
      if (this.spawnCounter % 2 === 0) {
        const rx = (Math.random() - 0.5) * 8;
        this.addEntity(createRingEntity(this.worldMats, rx, 3.1, z, false));
        for (let i = 0; i < 3; i++) {
          this.addEntity(createShardEntity(this.worldMats, rx * (1 - i * 0.25), 1.4, z - 8 - i * 5));
        }
        this.addEntity(createSpireEntity(this.worldMats, rx > 0 ? -6.8 : 6.8, z - 10));
        this.addEntity(createPylonEntity(this.worldMats, -rx * 0.4, z - 20, 3.2));
      } else {
        const rx = (Math.random() - 0.5) * 6;
        this.addEntity(createRampEntity(this.worldMats, rx, z));
        this.addEntity(createBarrierEntity(this.worldMats, rx, z - 13, 8.6));
        this.addEntity(createSpireEntity(this.worldMats, rx > 0 ? -7.2 : 7.2, z - 13));
        this.addEntity(createRingEntity(this.worldMats, rx, 6.0, z - 22, true));
      }
      return;
    }

    if (pattern === 0) {
      const rx = (Math.random() - 0.5) * 8;
      this.addEntity(createRampEntity(this.worldMats, rx, z));
      this.addEntity(createBarrierEntity(this.worldMats, rx, z - 16, 9.2));
      this.addEntity(createSpireEntity(this.worldMats, rx > 0 ? -7.4 : 7.4, z - 14));
      this.addEntity(createRingEntity(this.worldMats, rx, 6.2, z - 24, true));
      this.addEntity(createShardEntity(this.worldMats, rx > 0 ? -4.5 : 4.5, 1.4, z - 6));
    } else if (pattern === 1 || pattern === 4) {
      const gx = (Math.random() - 0.5) * 11;
      this.addEntity(createRingEntity(this.worldMats, gx, 3.1, z, false));
      const spireSide = gx > 0 ? -1 : 1;
      this.addEntity(createSpireEntity(this.worldMats, spireSide * (4.5 + Math.random() * 3.5), z - 3));
      this.addEntity(createPylonEntity(this.worldMats, gx, z - 19, 2.4 + difficulty * 3.0));
    } else if (pattern === 2) {
      const center = (Math.random() - 0.5) * 7.5;
      const gap = Math.max(4.0, 5.4 - difficulty * 1.1);
      this.addEntity(createSpireEntity(this.worldMats, center - gap, z));
      this.addEntity(createSpireEntity(this.worldMats, center + gap, z));
      this.addEntity(createBarrierEntity(this.worldMats, -center * 0.5, z - 16, 7.6));
      this.addEntity(createShardEntity(this.worldMats, center, 1.4, z + 5));
      this.addEntity(createShardEntity(this.worldMats, center, 1.4, z - 3));
    } else if (pattern === 3) {
      const amp = 2.8 + difficulty * 3.6;
      this.addEntity(createPylonEntity(this.worldMats, -3.5, z, amp));
      this.addEntity(createPylonEntity(this.worldMats, 4.2, z - 14, amp * 0.85));
      this.addEntity(createSpireEntity(this.worldMats, laneX(), z - 22));
      this.addEntity(createShardEntity(this.worldMats, laneX(), 1.4, z - 7));
    } else if (pattern === 5) {
      const offset = (Math.random() - 0.5) * 4;
      this.addEntity(createSpireEntity(this.worldMats, -7.2 + offset, z));
      this.addEntity(createSpireEntity(this.worldMats, 0.5 + offset, z - 9));
      this.addEntity(createSpireEntity(this.worldMats, 7.6 - offset, z));
      this.addEntity(createPylonEntity(this.worldMats, -2.5 + offset, z - 18, 2.8));
      this.addEntity(createRingEntity(this.worldMats, 3.8 - offset, 3.1, z - 18, false));
    } else {
      const startX = (Math.random() - 0.5) * 10;
      const endX = -startX * 0.7;
      for (let i = 0; i < 3; i++) {
        const sx = THREE.MathUtils.lerp(startX, endX, i / 2);
        this.addEntity(createShardEntity(this.worldMats, sx, 1.4, z - i * 6.5));
      }
      this.addEntity(createBarrierEntity(this.worldMats, startX > 0 ? -5.8 : 5.8, z - 11, 7.2));
      this.addEntity(createSpireEntity(this.worldMats, endX > 0 ? -5.2 : 5.2, z - 20));
      this.addEntity(createRingEntity(this.worldMats, endX, 3.1, z - 24, false));
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, power = 14) {
    _targetColor.setHex(colorHex);
    let spawned = 0;
    for (let i = 0; i < this.bursts.length && spawned < count; i++) {
      const p = this.bursts[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        const a = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.25) * 1.1;
        const spd = power * (0.4 + Math.random() * 0.8);
        p.vx = Math.cos(a) * spd;
        p.vy = Math.abs(Math.sin(elev)) * spd + 2.5;
        p.vz = Math.sin(a) * spd * 0.7 + 8;
        p.maxLife = 0.35 + Math.random() * 0.35;
        p.life = p.maxLife;
        p.scale = 0.7 + Math.random() * 1.1;
        this.burstMesh.setColorAt(i, _targetColor);
        spawned += 1;
      }
    }
    if (this.burstMesh.instanceColor) {
      this.burstMesh.instanceColor.needsUpdate = true;
    }
  }

  private emitCallout(label: string, points: string, tone: CalloutEvent['tone']) {
    this.onCallout({
      id: this.calloutId++,
      label,
      points,
      tone,
    });
  }

  private addCombo(amount = 1) {
    const cap =
      this.gameMode === 'APEX_OVERDRIVE' || this.gameMode === 'HYPER_MACH' ? 10 : 8;
    this.combo = Math.min(cap, this.combo + amount);
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboTimer = this.maxComboTime;
  }

  // Public API for React UI
  public setGameMode(mode: GameMode) {
    this.gameMode = mode;
    this.manualBiome = false;
    this.syncSkyTexture();
    this.emitHud();
  }

  private syncSkyTexture() {
    if (!this.skyMesh) return;
    const skyMat = this.skyMesh.material as THREE.MeshBasicMaterial;
    if (this.useCustomTopography) {
      skyMat.map = this.topoSkyTextures[this.topographyId] ?? this.skyTextures[this.biome];
    } else if (!this.manualBiome && this.gameMode === 'SOLAR_RUSH') {
      skyMat.map = this.skyTextures.COBALT_NOON;
    } else if (!this.manualBiome && this.gameMode === 'HYPER_MACH') {
      skyMat.map = this.skyTextures.TWILIGHT_GORGE;
    } else if (!this.manualBiome && this.gameMode === 'APEX_OVERDRIVE' && this.furySkyTexture) {
      skyMat.map = this.furySkyTexture;
    } else {
      skyMat.map = this.skyTextures[this.biome];
    }
    skyMat.needsUpdate = true;
  }

  private refreshBonuses() {
    this.bonuses = computeLoadoutBonuses({
      planeId: this.planeId,
      topographyId: this.topographyId,
      trailId: this.trailId,
      hudThemeId: this.hudThemeId,
      upgrades: this.upgrades,
      hasSolarPass: this.hasSolarPass,
    });
    this.maxShields = this.bonuses.maxShields;
    this.maxComboTime = this.bonuses.comboHoldSec;
  }

  public startRun(options?: { mode?: GameMode; overdrive?: boolean }) {
    if (options?.mode) {
      this.gameMode = options.mode;
    }
    this.refreshBonuses();
    this.syncSkyTexture();
    const adOverdrive = Boolean(options?.overdrive);
    const launchOverdriveSec = Math.max(
      adOverdrive ? 9.0 : 0,
      this.bonuses.startOverdriveSec
    );
    const hasLaunchOverdrive = launchOverdriveSec > 0;
    this.audio.unlock();
    this.audio.setActive(true);
    this.gameState = 'PLAYING';
    this.score = 0;
    this.distance = 0;
    // All modes share the same balanced normal cruise speed!
    this.speed = 62 * this.bonuses.cruiseSpeedMult;
    this.peakSpeedKmh = Math.round(this.speed * 5.05);
    this.boost = hasLaunchOverdrive ? 100 : this.gameMode === 'APEX_OVERDRIVE' ? 45 : 75;
    this.isBoosting = hasLaunchOverdrive;
    const isDamaged = this.hullIntegrity < HULL_DAMAGED_THRESHOLD;
    this.maxShields = this.bonuses.maxShields;
    this.shields = isDamaged ? Math.max(1, this.maxShields - 1) : this.maxShields;
    this.shieldRegenTimer = 0;
    this.impactsTaken = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.ringsPassed = 0;
    this.nearMisses = 0;
    this.shardsCollected = 0;
    this.creditsEarnedRun = 0;
    this.reviveUsedThisRun = false;
    this.freeRevivesRemaining = this.bonuses.freeRevivesPerRun;
    this.runReported = false;
    this.timeRemaining = GAME_MODE_SPECS[this.gameMode].durationSec ?? 0;
    this.overdriveTimer = launchOverdriveSec;
    this.endReason = null;
    this.sector = 1;
    this.feverCounter = 0;
    this.milestoneTimer = 0;
    this.blitzOvertimeTriggered = false;
    this.sonicResonanceStreak = 0;
    this.resonanceTimer = 0;
    this.resonanceSparkAccum = 0;
    this.blitzMedal = null;
    this.blitzMedalBonus = 0;

    this.shipX = 0;
    this.shipVx = 0;
    this.shipY = 0;
    this.shipVy = 0;
    this.wasAirborne = false;
    this.airTime = 0;
    this.shipRoll = 0;
    this.shipPitch = 0;
    this.invulnTimer = launchOverdriveSec;
    this.shakeMag = 0;
    this.hitFlash = 0;
    this.pointerTargetX = null;

    if (hasLaunchOverdrive) {
      this.audio.playShieldRepair();
      this.emitCallout(
        adOverdrive ? 'OVERDRIVE LAUNCH' : 'CRAFT OVERDRIVE',
        `${Math.round(launchOverdriveSec)}s SHIELD & FULL NITRO`,
        'amber'
      );
    } else if (this.gameMode === 'SOLAR_RUSH') {
      this.emitCallout('CANYON BLITZ 90s', 'COBALT SALT FLATS · 90s SPRINT', 'cyan');
    } else if (this.gameMode === 'HYPER_MACH') {
      this.emitCallout('SONIC SURGE 75s', 'CRYSTAL GORGE · 75s GAUNTLET', 'cyan');
    } else if (this.gameMode === 'APEX_OVERDRIVE') {
      this.emitCallout('MAGMA GAUNTLET 60s', 'SCARCE COINS & NITRO · NO MERCY', 'rose');
    } else if (isDamaged) {
      this.emitCallout('HULL DAMAGED', '-1 SHIELD · -8% SPEED', 'rose');
    }

    this.clearEntities();
    this.spawnCounter = 0;
    this.nextSpawnZ = -58;
    for (let i = 0; i < 7; i++) {
      this.spawnWave(this.nextSpawnZ);
      this.nextSpawnZ -= 36;
    }

    this.emitHud();
  }

  public togglePause() {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.audio.setActive(false);
      this.emitHud();
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.audio.unlock();
      this.audio.setActive(true);
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle() {
    this.gameState = 'TITLE';
    this.audio.setActive(false);
    this.shipX = 0;
    this.shipVx = 0;
    this.shipY = 0;
    this.shipVy = 0;
    this.invulnTimer = 0;
    this.isBoosting = false;
    this.pointerTargetX = null;
    this.seedTitleScenicRings();
    this.emitHud();
  }

  public setBiome(biome: BiomeId, manual = true) {
    this.biome = biome;
    if (manual) {
      this.autoBiome = false;
      this.manualBiome = true;
      this.useCustomTopography = false;
    }
    this.syncSkyTexture();
    this.emitHud();
  }

  public setTopography(topographyId: TopographyId) {
    this.topographyId = topographyId;
    this.useCustomTopography = topographyId !== 'RED_MESA';
    const preset = TOPOGRAPHY_PRESETS[topographyId];
    if (!this.topoSkyTextures[topographyId]) {
      this.topoSkyTextures[topographyId] = createSkyTexture(preset);
    }
    this.syncSkyTexture();

    for (const arch of this.arches) {
      arch.visible = preset.archVisible;
    }
    this.refreshBonuses();
    this.emitHud();
  }

  public setLivery(livery: LiveryId) {
    this.livery = livery;
    this.craft.applyLivery(LIVERY_PRESETS[livery]);
    this.emitHud();
  }

  public setPlane(planeId: PlaneId) {
    this.planeId = planeId;
    this.craft.setPlane(planeId);
    this.refreshBonuses();
    if (this.gameState === 'TITLE') {
      this.shields =
        this.hullIntegrity < HULL_DAMAGED_THRESHOLD
          ? Math.max(1, this.maxShields - 1)
          : this.maxShields;
    }
    this.emitHud();
  }

  public setTrail(trailId: TrailId) {
    this.trailId = trailId;
    this.craft.applyTrail(TRAIL_PRESETS[trailId]);
    this.refreshBonuses();
    this.emitHud();
  }

  public setHudTheme(hudThemeId: HudThemeId) {
    this.hudThemeId = hudThemeId;
    this.refreshBonuses();
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.emitHud();
  }

  public setPlayerLoadout(
    upgrades: CraftUpgrades,
    hasSolarPass: boolean,
    highScore?: number,
    hullIntegrity?: number
  ) {
    this.upgrades = { ...upgrades };
    this.hasSolarPass = hasSolarPass;
    if (typeof hullIntegrity === 'number' && Number.isFinite(hullIntegrity)) {
      this.hullIntegrity = Math.max(0, Math.min(100, Math.round(hullIntegrity)));
    }
    this.refreshBonuses();
    if (this.gameState === 'TITLE') {
      this.shields =
        this.hullIntegrity < HULL_DAMAGED_THRESHOLD
          ? Math.max(1, this.maxShields - 1)
          : this.maxShields;
    }
    if (typeof highScore === 'number' && highScore > this.highScore) {
      this.highScore = highScore;
    }
    this.emitHud();
  }

  public setKeyboardBlocked(blocked: boolean) {
    if (blocked) {
      this.keys.clear();
      this.pointerBoostHold = false;
      this.touchBoostHold = false;
    }
    this.keyboardBlocked = blocked;
  }

  private keyboardBlocked = false;

  public reviveRun(consumeFree = false) {
    if (this.gameState !== 'GAME_OVER') return;
    if (consumeFree) {
      if (this.freeRevivesRemaining <= 0) return;
      this.freeRevivesRemaining -= 1;
    } else {
      if (this.reviveUsedThisRun) return;
      this.reviveUsedThisRun = true;
    }
    this.runReported = false;
    this.endReason = null;
    this.blitzMedal = null;
    this.blitzMedalBonus = 0;
    this.shields = Math.min(this.maxShields, Math.max(2, Math.ceil(this.maxShields * 0.5)));
    if (GAME_MODE_SPECS[this.gameMode].durationSec !== null && this.timeRemaining <= 5) {
      this.timeRemaining = 20;
    }
    this.boost = Math.max(this.boost, 85);
    this.invulnTimer = 3.0;
    this.hitFlash = 0;
    this.shipY = 0;
    this.shipVy = 0;
    this.shipVx = 0;

    // Clear nearby hazards ahead so the player gets a fair, clean relaunch
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (
        (e.kind === 'SPIRE' ||
          e.kind === 'CRYSTAL' ||
          e.kind === 'PYLON' ||
          e.kind === 'CRUSHER' ||
          e.kind === 'DRONE_GATE' ||
          e.kind === 'BARRIER') &&
        e.z > -58 &&
        e.z < 14
      ) {
        this.spawnBurst(e.x, 1.8, e.z, 0x34d399, 8, 12);
        this.scene.remove(e.group);
        this.entities.splice(i, 1);
      }
    }

    this.audio.unlock();
    this.audio.setActive(true);
    this.audio.playShieldRepair();
    this.gameState = 'PLAYING';
    this.lastTime = performance.now();
    this.emitCallout('SHIELDS REBOOTED', `+${this.shields} SHIELDS`, 'emerald');
    this.emitHud();
  }

  private isSpotlightActive(): boolean {
    return this.gameMode === getDailySpotlightMode(getUtcDateKey());
  }

  public flushRunReport(extraMultiplier = 1) {
    if (this.runReported || this.score <= 0) return;
    this.runReported = true;
    const modeSpec = GAME_MODE_SPECS[this.gameMode];
    const spotlightMult = this.isSpotlightActive() ? SPOTLIGHT_BONUS_MULT : 1.0;
    const distBonus = Math.floor(this.distance / 150);
    const totalCredits =
      Math.round(
        (this.creditsEarnedRun + distBonus * this.bonuses.creditMult) *
          modeSpec.creditMultiplier *
          spotlightMult *
          extraMultiplier
      ) + this.blitzMedalBonus;
    this.creditsEarnedRun = totalCredits;

    // Active canyon abrasion & impact wear require regular repairs to survive longer
    const perHitWear = Math.max(12, 20 - this.upgrades.shield * 2);
    const baseWear = this.distance > 80 ? 18 : 10;
    const sectorWear = Math.max(0, this.sector - 1) * 6;
    const rawDamage = baseWear + sectorWear + this.impactsTaken * perHitWear;
    const hullDamage = Math.min(
      85,
      Math.max(8, Math.round(rawDamage * this.bonuses.hullWearMult))
    );

    this.onRunComplete?.({
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      peakSpeedKmh: this.peakSpeedKmh,
      ringsPassed: this.ringsPassed,
      nearMisses: this.nearMisses,
      shardsCollected: this.shardsCollected,
      creditsEarned: totalCredits,
      hullDamage,
      impactsTaken: this.impactsTaken,
      livery: this.livery,
      gameMode: this.gameMode,
      blitzMedal: this.blitzMedal,
      blitzMedalBonus: this.blitzMedalBonus,
    });
    this.emitHud();
  }

  public setTouchBoost(active: boolean) {
    this.touchBoostHold = active;
  }

  public setPointerSteer(clientX: number, clientY?: number, rotatedLandscape = false) {
    if (this.gameState !== 'PLAYING') return;
    const rect = this.container.getBoundingClientRect();
    let norm: number;
    if (rotatedLandscape && clientY !== undefined) {
      if (rect.height <= 0) return;
      norm = ((clientY - rect.top) / rect.height) * 2 - 1; // -1..1 along rotated landscape width
    } else {
      if (rect.width <= 0) return;
      norm = ((clientX - rect.left) / rect.width) * 2 - 1; // -1..1
    }
    this.pointerTargetX = THREE.MathUtils.clamp(norm * (TRACK_HALF_WIDTH * 1.15), -TRACK_HALF_WIDTH, TRACK_HALF_WIDTH);
  }

  public setPointerDown(active: boolean, clientX?: number, clientY?: number, rotatedLandscape = false) {
    this.audio.unlock();
    this.pointerActive = active;
    this.pointerBoostHold = active;
    if (active && clientX !== undefined) {
      this.setPointerSteer(clientX, clientY, rotatedLandscape);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.keyboardBlocked) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) {
      if (tag !== 'BUTTON') {
        e.preventDefault();
      }
    }
    this.keys.add(k);

    // Clear pointer steer target whenever keyboard steer is pressed
    if (k === 'a' || k === 'd' || k === 'arrowleft' || k === 'arrowright') {
      this.pointerTargetX = null;
    }

    if ((k === 'p' || k === 'escape') && (this.gameState === 'PLAYING' || this.gameState === 'PAUSED')) {
      this.togglePause();
    } else if (k === 'c') {
      this.setCameraMode(this.cameraMode === 'CHASE' ? 'LOW_WING' : 'CHASE');
    } else if ((k === ' ' || k === 'enter') && (this.gameState === 'TITLE' || this.gameState === 'GAME_OVER')) {
      if (document.activeElement?.tagName !== 'BUTTON') {
        this.startRun();
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.key.toLowerCase());
  }

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      if (this.disposed) return;
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.step(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private stopLoop() {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.frameId = 0;
  }

  private step(dt: number) {
    this.elapsed += dt;

    // Smoothly interpolate active Topography (or signature Mode Topography / cycling Biome)
    const topo = TOPOGRAPHY_PRESETS[this.topographyId];
    const modeVisual =
      !this.useCustomTopography && !this.manualBiome
        ? this.gameMode === 'SOLAR_RUSH'
          ? {
              ...BIOME_PRESETS.COBALT_NOON,
              sandTint: 0xe6d4b3,
              mesaTint: 0xb8a58b,
              rockTint: 0x8e99a8,
              boulderTint: 0xaab4c2,
              mesaHeightScale: 0.82,
            }
          : this.gameMode === 'HYPER_MACH'
            ? {
                ...BIOME_PRESETS.TWILIGHT_GORGE,
                rimLightColor: 0xa855f7,
                sandTint: 0x6f4362,
                mesaTint: 0x70426b,
                rockTint: 0x44254a,
                boulderTint: 0x5d3566,
                mesaHeightScale: 1.38,
              }
            : this.gameMode === 'APEX_OVERDRIVE'
              ? {
                  ...BIOME_PRESETS.TWILIGHT_GORGE,
                  fogColor: 0x3d1712,
                  fogDensity: 0.0051,
                  keyLightColor: 0xff9452,
                  keyLightIntensity: 2.7,
                  hemiSkyColor: 0xea580c,
                  hemiGroundColor: 0x1c1412,
                  hemiIntensity: 0.95,
                  rimLightColor: 0xfde047,
                  sandTint: 0x382522,
                  ringColor: 0xf97316,
                  mesaTint: 0x36221e,
                  rockTint: 0x1e1615,
                  boulderTint: 0x2b1d1b,
                  mesaHeightScale: 1.65,
                }
              : null
        : null;

    const preset = this.useCustomTopography
      ? topo
      : modeVisual ?? BIOME_PRESETS[this.biome];
    const colorLerp = 1 - Math.exp(-2.6 * dt);
    _targetColor.setHex(preset.fogColor);
    this.fog.color.lerp(_targetColor, colorLerp);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetColor, colorLerp);
    }
    this.fog.density = THREE.MathUtils.damp(this.fog.density, preset.fogDensity, 2.4, dt);
    this.keyLight.color.lerp(_targetColor.setHex(preset.keyLightColor), colorLerp);
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      preset.keyLightIntensity,
      2.4,
      dt
    );
    this.hemiLight.color.lerp(_targetColor.setHex(preset.hemiSkyColor), colorLerp);
    this.hemiLight.groundColor.lerp(_targetColor.setHex(preset.hemiGroundColor), colorLerp);
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      preset.hemiIntensity,
      2.4,
      dt
    );
    this.rimLight.color.lerp(_targetColor.setHex(preset.rimLightColor), colorLerp);
    this.desertMat.color.lerp(_targetColor.setHex(preset.sandTint), colorLerp);
    this.worldMats.ringGlow.color.lerp(_targetColor.setHex(preset.ringColor), colorLerp);

    const targetMesaTint = this.useCustomTopography
      ? topo.mesaTint
      : modeVisual
        ? modeVisual.mesaTint
        : 0xffffff;
    const targetRockTint = this.useCustomTopography
      ? topo.rockTint
      : modeVisual
        ? modeVisual.rockTint
        : 0x5c3024;
    const targetBoulderTint = this.useCustomTopography
      ? topo.rockTint
      : modeVisual
        ? modeVisual.boulderTint
        : 0xd99b7c;
    this.worldMats.sandstone.color.lerp(_targetColor.setHex(targetMesaTint), colorLerp);
    this.worldMats.darkRock.color.lerp(_targetColor.setHex(targetRockTint), colorLerp);
    this.rockMat.color.lerp(_targetColor.setHex(targetBoulderTint), colorLerp);

    const targetHeightScale = this.useCustomTopography
      ? topo.mesaHeightScale
      : modeVisual
        ? modeVisual.mesaHeightScale
        : 1.0;
    for (let i = 0; i < this.mesas.length; i++) {
      this.mesas[i].scale.y = THREE.MathUtils.damp(
        this.mesas[i].scale.y,
        targetHeightScale,
        3.2,
        dt
      );
    }

    if (this.gameState === 'PAUSED') {
      return;
    }

    if (this.gameState === 'TITLE' || this.gameState === 'GAME_OVER') {
      // Scenic autopilot cruise over golden canyon
      const cruiseSpeed = this.gameState === 'TITLE' ? 28 : 10;
      this.scrollWorld(cruiseSpeed * dt);
      const targetX = this.gameState === 'TITLE' ? Math.sin(this.elapsed * 0.48) * 3.8 : this.shipX;
      this.shipX = THREE.MathUtils.damp(this.shipX, targetX, 2.5, dt);
      this.shipRoll = THREE.MathUtils.damp(
        this.shipRoll,
        this.gameState === 'TITLE' ? -Math.cos(this.elapsed * 0.48) * 0.16 : 0.12,
        4,
        dt
      );
      this.craft.root.position.set(this.shipX, 0, 0);
      this.craft.body.rotation.set(0, 0, this.shipRoll);
      this.craft.updateVisuals(this.elapsed, -this.shipRoll * 2.5, false, 0, 0);

      // Recycle scenic title rings
      for (const e of this.entities) {
        e.z += cruiseSpeed * dt;
        if (e.z > 18) e.z -= 192;
        e.group.position.z = e.z;
        if (e.spinTarget) e.spinTarget.rotation.z += dt * 0.55;
      }

      // Dramatic cinematic hero framing on title screen
      const camX = this.shipX * 0.55 + Math.sin(this.elapsed * 0.28) * 2.1;
      const camY = 3.25 + Math.sin(this.elapsed * 0.42) * 0.25;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 3.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 3.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 8.6, 3.0, dt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 3.0, dt);
      this.camera.updateProjectionMatrix();
      _camLookAt.set(this.shipX * 0.4, 1.5, -18);
      this.camera.lookAt(_camLookAt);

      this.updateAmbientParticles(dt, cruiseSpeed, false);
      this.updateBurstParticles(dt);
      return;
    }

    // === ACTIVE PLAYING STATE ===
    const wantBoost =
      this.keys.has(' ') ||
      this.keys.has('shift') ||
      this.keys.has('w') ||
      this.keys.has('arrowup') ||
      this.pointerBoostHold ||
      this.touchBoostHold;

    // Time-limited countdown across all modes except Endless Drift
    const modeDuration = GAME_MODE_SPECS[this.gameMode].durationSec;
    if (modeDuration !== null) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.gameMode === 'SOLAR_RUSH') {
        if (this.timeRemaining > 17) {
          this.blitzOvertimeTriggered = false;
        } else if (!this.blitzOvertimeTriggered && this.timeRemaining <= 15 && this.timeRemaining > 0) {
          this.blitzOvertimeTriggered = true;
          this.audio.playShieldRepair();
          this.emitCallout('FINAL 15s OVERTIME!', 'BONUS SKY RINGS ACTIVE', 'rose');
        }
      }
      if (this.timeRemaining <= 0) {
        const medalInfo =
          this.gameMode === 'SOLAR_RUSH' ? getBlitzMedal(this.score, this.distance) : null;
        this.blitzMedal = medalInfo?.medal ?? null;
        this.blitzMedalBonus = medalInfo?.bonusCredits ?? 0;
        this.endReason = 'TIME';
        this.gameState = 'GAME_OVER';
        this.audio.setActive(false);
        this.audio.playImpact(false);
        this.saveHighScore();
        const modeShort = GAME_MODE_SPECS[this.gameMode].shortLabel.toUpperCase();
        this.emitCallout(
          medalInfo ? `${medalInfo.label.toUpperCase()}!` : 'TIME UP',
          medalInfo
            ? `${modeShort} COMPLETE · +${medalInfo.bonusCredits} SC`
            : `${modeShort} COMPLETE`,
          medalInfo ? 'emerald' : 'amber'
        );
        this.emitHud();
        return;
      }
    }

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
      this.boost = 100;
    }

    if (this.milestoneTimer > 0) {
      this.milestoneTimer = Math.max(0, this.milestoneTimer - dt);
    }

    if (this.resonanceTimer > 0) {
      this.resonanceTimer = Math.max(0, this.resonanceTimer - dt);
      this.resonanceSparkAccum += dt;
      if (this.resonanceSparkAccum >= 0.14) {
        this.resonanceSparkAccum = 0;
        this.spawnBurst(this.shipX, this.shipY + 1.0, 0.2, 0xa855f7, 4, 8);
      }
    }

    // No mid-run shield regen so every impact counts and repairs matter
    this.shieldRegenTimer = 0;

    const drainRate = (this.gameMode === 'APEX_OVERDRIVE' ? 32 : 26) * this.bonuses.nitroDrainMult;
    const rechargeRate = (this.gameMode === 'APEX_OVERDRIVE' ? 3.2 : 5.2) * this.bonuses.nitroRechargeMult;
    if ((wantBoost && this.boost > 2) || this.overdriveTimer > 0) {
      this.isBoosting = true;
      if (this.overdriveTimer <= 0) {
        this.boost = Math.max(0, this.boost - dt * drainRate);
      }
    } else {
      this.isBoosting = false;
      this.boost = Math.min(100, this.boost + dt * rechargeRate);
    }

    // Normal speed progression shared identically across all 4 game modes (scaled by Craft/Upgrades)
    const startSpeed = 62;
    const maxCruise = 112;
    const baseTargetSpeed =
      Math.min(maxCruise, startSpeed + this.distance * 0.0115) * this.bonuses.cruiseSpeedMult;
    const hullSpeedMult = this.hullIntegrity < HULL_DAMAGED_THRESHOLD ? 0.92 : 1.0;
    const boostMult =
      (1.42 + this.bonuses.nitroSurgeBonus) * (this.overdriveTimer > 0 ? 1.1 : 1.0);
    const targetSpeed =
      (this.isBoosting ? baseTargetSpeed * boostMult : baseTargetSpeed) * hullSpeedMult;
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, this.isBoosting ? 5.2 : 3.2, dt);

    const speedKmh = Math.round(this.speed * 5.05);
    if (speedKmh > this.peakSpeedKmh) this.peakSpeedKmh = speedKmh;

    const dz = this.speed * dt;
    this.distance += dz * 0.65;
    const modeScoreMult = GAME_MODE_SPECS[this.gameMode].scoreMultiplier;
    this.score +=
      dz * (this.isBoosting ? 1.85 : 1.0) * this.combo * modeScoreMult * this.bonuses.scoreMult;

    // Sector milestone check & optional auto-biome cycle (Endless adds 10s Milestone Wave; no free shield)
    const nextSector = 1 + Math.floor(this.distance / SECTOR_LENGTH);
    if (nextSector > this.sector) {
      this.sector = nextSector;
      const sectorPts = Math.round(500 * this.combo * this.bonuses.scoreMult);
      const sectorCredits = Math.max(10, Math.round(10 * this.bonuses.creditMult));
      let sectorSub = `+${sectorPts} · +${sectorCredits} SC`;
      if (this.gameMode === 'ENDLESS') {
        this.milestoneTimer = 10.0;
        sectorSub = `+${sectorPts} · SHARD WAVE (10s)`;
      }
      this.score += sectorPts;
      this.creditsEarnedRun += sectorCredits;
      this.emitCallout(`SECTOR ${this.sector}`, sectorSub, 'cyan');
      this.audio.playShieldRepair();
      if (this.autoBiome && this.gameMode === 'ENDLESS' && !this.useCustomTopography) {
        const nextBiome = BIOME_ORDER[(this.sector - 1) % BIOME_ORDER.length];
        this.setBiome(nextBiome, false);
      }
    }

    // Combo decay timer
    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboTimer = 0;
      }
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 3.2);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 3.8);

    // Steering physics (keyboard or pointer/touch)
    let steerInput = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) steerInput -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) steerInput += 1;

    const handlingMult = 1 + this.bonuses.handlingBonus;
    if (this.pointerTargetX !== null && steerInput === 0) {
      const diff = this.pointerTargetX - this.shipX;
      const desiredVx = THREE.MathUtils.clamp(diff * 8.5 * handlingMult, -36 * handlingMult, 36 * handlingMult);
      this.shipVx = THREE.MathUtils.damp(this.shipVx, desiredVx, 14 * handlingMult, dt);
      steerInput = THREE.MathUtils.clamp(this.shipVx / 24, -1, 1);
    } else {
      const maxLatSpeed = (this.isBoosting ? 31 : 26) * handlingMult;
      const targetVx = steerInput * maxLatSpeed;
      this.shipVx = THREE.MathUtils.damp(
        this.shipVx,
        targetVx,
        (steerInput !== 0 ? 11.5 : 9.0) * handlingMult,
        dt
      );
    }

    this.shipX += this.shipVx * dt;
    if (this.shipX < -TRACK_HALF_WIDTH) {
      this.shipX = -TRACK_HALF_WIDTH;
      this.shipVx = Math.max(0, this.shipVx);
    } else if (this.shipX > TRACK_HALF_WIDTH) {
      this.shipX = TRACK_HALF_WIDTH;
      this.shipVx = Math.min(0, this.shipVx);
    }

    // Vertical jump / gravity physics
    if (this.shipY > 0 || this.shipVy > 0) {
      this.shipVy -= 28 * dt;
      this.shipY += this.shipVy * dt;
      this.airTime += dt;
      this.wasAirborne = true;
      if (this.shipY <= 0) {
        this.shipY = 0;
        this.shipVy = 0;
        if (this.airTime > 0.58) {
          const pts = Math.round(200 * this.combo * this.bonuses.scoreMult);
          this.score += pts;
          if (this.gameMode === 'SOLAR_RUSH') {
            this.timeRemaining = Math.min(95, this.timeRemaining + 2);
            this.emitCallout('BLITZ AIRTIME', `+${pts} · +2s`, 'cyan');
          } else {
            this.emitCallout('SMOOTH LANDING', `+${pts}`, 'amber');
          }
          this.shakeMag = Math.max(this.shakeMag, 0.22);
        }
        this.airTime = 0;
        this.wasAirborne = false;
      }
    }

    // Craft banking & pitch damping
    const targetRoll = THREE.MathUtils.clamp(-this.shipVx * 0.021, -0.52, 0.52);
    const targetPitch = THREE.MathUtils.clamp(this.shipVy * 0.025 + (this.isBoosting ? -0.04 : 0), -0.22, 0.34);
    this.shipRoll = THREE.MathUtils.damp(this.shipRoll, targetRoll, 11, dt);
    this.shipPitch = THREE.MathUtils.damp(this.shipPitch, targetPitch, 9, dt);

    this.craft.root.position.set(this.shipX, 0, 0);
    this.craft.body.rotation.set(this.shipPitch, -this.shipVx * 0.004, this.shipRoll);
    this.craft.updateVisuals(this.elapsed, steerInput, this.isBoosting, this.shipY, this.invulnTimer);

    // Update audio engine
    const speedNorm = THREE.MathUtils.clamp((this.speed - 50) / 100, 0, 1);
    this.audio.updateEngine(speedNorm, this.isBoosting, this.wasAirborne);

    // Scroll world & entities
    this.scrollWorld(dz);
    this.updateEntities(dt, dz);

    // Dense obstacle spacing across all modes so active dodging is always required
    this.nextSpawnZ += dz;
    const spacing = Math.max(25, 36 - this.distance * 0.0032);
    while (this.nextSpawnZ > -265) {
      this.nextSpawnZ -= spacing;
      this.spawnWave(this.nextSpawnZ);
    }

    // Dynamic chase camera with lateral spring lag, boost FOV punch, and micro shake
    const isLow = this.cameraMode === 'LOW_WING';
    const targetCamX = this.shipX * (isLow ? 0.84 : 0.72);
    const targetCamY = (isLow ? 2.55 : 4.25) + this.shipY * 0.52;
    const targetCamZ = isLow ? 6.9 : 9.8;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 8.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 7.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 6.0, dt);

    const shake = this.prefersReducedMotion ? 0 : this.shakeMag;
    if (shake > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake * 0.75;
    }

    const targetFov = (isLow ? 63 : 58) + (this.isBoosting ? 16 : 0) + speedNorm * 6;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5.5, dt);
    this.camera.updateProjectionMatrix();

    _camLookAt.set(this.shipX * 0.55, 1.35 + this.shipY * 0.42, -26);
    this.camera.lookAt(_camLookAt);
    this.camera.rotation.z += this.shipRoll * 0.16;

    // Particles
    this.updateAmbientParticles(dt, this.speed, this.isBoosting);
    this.updateBurstParticles(dt);

    // Save high score live
    if (Math.floor(this.score) > this.highScore) {
      this.highScore = Math.floor(this.score);
    }

    this.hudAccumulator += dt;
    if (this.hudAccumulator >= 0.065) {
      this.hudAccumulator = 0;
      this.emitHud();
    }
  }

  private scrollWorld(dz: number) {
    // Seamless UV scroll
    this.trackTex.offset.y += dz * 0.0588;
    this.desertTex.offset.y += dz * 0.072;

    for (const mesa of this.mesas) {
      mesa.position.z += dz;
      if (mesa.position.z > 35) {
        mesa.position.z -= 26 * 12.5;
      }
    }

    for (const arch of this.arches) {
      arch.position.z += dz;
      if (arch.position.z > 28) {
        arch.position.z -= 315;
      }
    }

    for (let i = 0; i < this.rockData.length; i++) {
      const r = this.rockData[i];
      r.z += dz;
      if (r.z > 24) {
        r.z -= 300;
      }
      _dummy.position.set(r.x, r.sy * 0.35 - 0.08, r.z);
      _dummy.rotation.set(0, r.ry, 0);
      _dummy.scale.set(r.sx, r.sy, r.sz);
      _dummy.updateMatrix();
      this.rockMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.rockMesh.instanceMatrix.needsUpdate = true;
  }

  private updateEntities(dt: number, dz: number) {
    const shipHalfW = 1.45;
    const shipAltCenter = this.shipY + 0.95;

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.z += dz;

      // Patrolling lateral motion for sentinel pylons
      if (e.patrolAmp > 0) {
        e.x = THREE.MathUtils.clamp(
          e.baseX + Math.sin(this.elapsed * e.patrolSpeed + e.patrolPhase) * e.patrolAmp,
          -TRACK_HALF_WIDTH + 1.4,
          TRACK_HALF_WIDTH - 1.4
        );
      }

      // Shard Magnet 3D attraction (or Sonic Surge 6s Crystal Resonance Full-Track Magnet)
      const effectiveMagnet = this.resonanceTimer > 0 ? 28 : this.bonuses.magnetRadius;
      const magnetRangeZ = this.resonanceTimer > 0 ? -32 : -20;
      if (
        !e.triggered &&
        effectiveMagnet > 0 &&
        (e.kind === 'SHARD' || e.kind === 'SHIELD') &&
        e.z > magnetRangeZ &&
        e.z < 4
      ) {
        const dx = this.shipX - e.x;
        const dist = Math.hypot(dx, e.z * 0.45);
        if (dist < effectiveMagnet) {
          const pullStrength = 10 + effectiveMagnet * 1.6;
          e.x = THREE.MathUtils.damp(e.x, this.shipX, pullStrength, dt);
          e.y = THREE.MathUtils.damp(e.y, shipAltCenter, pullStrength, dt);
        }
      }

      e.group.position.set(e.x, 0, e.z);
      if (e.railTarget) {
        e.railTarget.position.x = e.baseX - e.x;
      }

      if (e.spinTarget) {
        if (e.kind === 'SHARD' || e.kind === 'SHIELD') {
          e.spinTarget.rotation.y += dt * 2.6;
          e.spinTarget.position.y = e.y + Math.sin(this.elapsed * 4 + e.z * 0.1) * 0.25;
        } else if (e.kind === 'PYLON') {
          e.spinTarget.rotation.y += dt * 3.1;
        } else if (e.kind === 'RING' || e.kind === 'AIR_RING') {
          e.spinTarget.rotation.z += dt * 0.85;
        }
      }

      // Collision / interaction checks around player Z = 0
      const absZ = Math.abs(e.z);
      const absX = Math.abs(this.shipX - e.x);

      if (!e.triggered && absZ < e.halfDepth + 1.25) {
        if (e.kind === 'RAMP') {
          if (absX < e.halfWidth + 0.3 && this.shipY < 1.2) {
            e.triggered = true;
            this.shipVy = 15.8 * this.bonuses.jumpBoostMult;
            this.shipY = 0.6;
            this.boost = Math.min(100, this.boost + 14);
            this.audio.playJump();
            this.spawnBurst(this.shipX, 0.8, 0.5, 0x38bdf8, 12, 10);
          }
        } else if (e.kind === 'RING' || e.kind === 'AIR_RING') {
          const dy = Math.abs(shipAltCenter - e.y);
          if (absX < e.halfWidth && dy < e.height) {
            e.triggered = true;
            this.ringsPassed += 1;
            this.addCombo(1);
            const basePts = e.kind === 'AIR_RING' ? 350 : 200;
            const pts = Math.round(basePts * this.combo * this.bonuses.scoreMult);
            this.score += pts;
            const baseRingCredits =
              this.gameMode === 'APEX_OVERDRIVE'
                ? 2
                : e.kind === 'AIR_RING'
                  ? 5
                  : 3;
            const ringCredits = Math.max(
              baseRingCredits,
              Math.round(baseRingCredits * this.bonuses.creditMult)
            );
            this.creditsEarnedRun += ringCredits;
            const timeAdd =
              this.gameMode === 'SOLAR_RUSH' ? (e.kind === 'AIR_RING' ? 5 : 3) : 0;
            if (timeAdd > 0) this.timeRemaining = Math.min(95, this.timeRemaining + timeAdd);
            const ringBoost =
              this.gameMode === 'APEX_OVERDRIVE'
                ? 18
                : e.kind === 'AIR_RING'
                  ? 42
                  : 30;
            this.boost = Math.min(100, this.boost + ringBoost);
            this.speed += 11;
            this.audio.playRing(this.combo);
            this.spawnBurst(
              e.x,
              e.y,
              0,
              e.kind === 'AIR_RING' ? 0xfde047 : BIOME_PRESETS[this.biome].ringColor,
              20,
              16
            );
            this.emitCallout(
              e.kind === 'AIR_RING' ? 'SKY RING' : 'SOLAR RING',
              `+${pts} · +${ringCredits} SC${timeAdd > 0 ? ` · +${timeAdd}s` : ''}`,
              e.kind === 'AIR_RING' ? 'amber' : 'cyan'
            );
            this.triggerFuryFeverCheck();
            e.group.scale.set(1.22, 1.22, 1.22);
          }
        } else if (e.kind === 'SHARD') {
          if (absX < e.halfWidth + 0.6 && Math.abs(shipAltCenter - e.y) < 2.2) {
            e.triggered = true;
            this.shardsCollected += 1;
            const pts = Math.round(75 * this.combo * this.bonuses.scoreMult);
            this.score += pts;
            this.creditsEarnedRun += Math.max(1, Math.round(1 * this.bonuses.creditMult));
            this.boost = Math.min(100, this.boost + (this.gameMode === 'APEX_OVERDRIVE' ? 6 : 11));
            this.comboTimer = Math.max(this.comboTimer, this.maxComboTime * 0.75);
            this.audio.playShard();
            this.spawnBurst(e.x, e.y, 0, 0xfbbf24, 10, 11);
            e.group.visible = false;
          }
        } else if (e.kind === 'SHIELD') {
          e.triggered = true;
          e.group.visible = false;
        } else if (
          e.kind === 'SPIRE' ||
          e.kind === 'CRYSTAL' ||
          e.kind === 'PYLON' ||
          e.kind === 'CRUSHER' ||
          e.kind === 'BARRIER' ||
          e.kind === 'DRONE_GATE'
        ) {
          const isLowGate = e.kind === 'BARRIER' || e.kind === 'DRONE_GATE';
          const hitHeight = isLowGate ? this.shipY < 2.2 : this.shipY < e.height - 0.8;
          if (absX < e.halfWidth + shipHalfW * 0.72 && hitHeight) {
            e.triggered = true;
            if (this.invulnTimer <= 0) {
              this.handleImpact(e);
            }
          }
        }
      }

      // Aerial Overflight stunt bonus when jumping cleanly over a Barrier or Hover-Drone Gate!
      if (
        !e.triggered &&
        !e.nearMissed &&
        (e.kind === 'BARRIER' || e.kind === 'DRONE_GATE') &&
        e.z > 1.2 &&
        e.z < 6.5 &&
        this.shipY >= 2.2 &&
        absX < e.halfWidth + 1.25
      ) {
        e.nearMissed = true;
        this.addCombo(1);
        const pts = Math.round(220 * this.combo * this.bonuses.scoreMult);
        this.score += pts;
        const sc = Math.max(4, Math.round(4 * this.bonuses.creditMult));
        this.creditsEarnedRun += sc;
        const ofTime = this.gameMode === 'SOLAR_RUSH' ? 2 : 0;
        if (ofTime > 0) this.timeRemaining = Math.min(120, this.timeRemaining + ofTime);
        this.boost = Math.min(100, this.boost + 20);
        this.audio.playNearMiss();
        this.spawnBurst(this.shipX, this.shipY + 0.8, 0.4, 0x38bdf8, 14, 13);
        this.emitCallout(
          'AERIAL OVERFLIGHT',
          `+${pts} · +${sc} SC${ofTime > 0 ? ` · +${ofTime}s` : ''}`,
          'cyan'
        );
        this.triggerFuryFeverCheck();
        this.triggerSonicResonanceStep();
      }

      // Near-miss check right after passing an obstacle safely!
      if (
        !e.triggered &&
        !e.nearMissed &&
        (e.kind === 'SPIRE' ||
          e.kind === 'CRYSTAL' ||
          e.kind === 'PYLON' ||
          e.kind === 'CRUSHER' ||
          e.kind === 'DRONE_GATE') &&
        e.z > 1.4 &&
        e.z < 6.5
      ) {
        const clearance = absX - (e.halfWidth + shipHalfW * 0.72);
        if (clearance > 0 && clearance < 2.35 && this.shipY < e.height) {
          e.nearMissed = true;
          this.nearMisses += 1;
          this.addCombo(1);
          const pts = Math.round(150 * this.combo * this.bonuses.scoreMult);
          this.score += pts;
          const nmCredits = Math.max(2, Math.round(2 * this.bonuses.creditMult));
          this.creditsEarnedRun += nmCredits;
          const nmTime = this.gameMode === 'SOLAR_RUSH' ? 3 : 0;
          if (nmTime > 0) this.timeRemaining = Math.min(120, this.timeRemaining + nmTime);
          this.boost = Math.min(100, this.boost + 22);
          this.audio.playNearMiss();
          this.spawnBurst(
            this.shipX,
            1.1,
            0.5,
            e.kind === 'CRYSTAL' ? 0xc084fc : e.kind === 'CRUSHER' ? 0xf97316 : 0xf59e0b,
            10,
            11
          );
          this.emitCallout(
            'NEAR MISS',
            `+${pts} · +${nmCredits} SC${nmTime > 0 ? ` · +${nmTime}s` : ''}`,
            'amber'
          );
          this.triggerFuryFeverCheck();
          if (e.kind === 'CRYSTAL' || e.kind === 'DRONE_GATE') {
            this.triggerSonicResonanceStep();
          }
        }
      }

      // Remove behind camera
      if (e.z > 22) {
        this.scene.remove(e.group);
        this.entities.splice(i, 1);
      }
    }
  }

  private triggerSonicResonanceStep() {
    if (this.gameMode !== 'HYPER_MACH') return;
    this.sonicResonanceStreak += 1;
    if (this.sonicResonanceStreak >= 3) {
      this.sonicResonanceStreak = 0;
      this.resonanceTimer = 6.0;
      this.audio.playShieldRepair();
      this.spawnBurst(this.shipX, this.shipY + 1.2, 0, 0xa855f7, 24, 16);
      this.emitCallout('CRYSTAL RESONANCE!', '6s FULL-TRACK MAGNET AURA', 'cyan');
    }
  }

  private triggerFuryFeverCheck() {
    if (this.gameMode !== 'APEX_OVERDRIVE') return;
    this.feverCounter += 1;
    if (this.feverCounter % 6 === 0) {
      const feverPts = Math.round(250 * this.combo * this.bonuses.scoreMult);
      this.score += feverPts;
      this.audio.playNearMiss();
      this.spawnBurst(this.shipX, this.shipY + 1.4, 0, 0xf97316, 16, 14);
      this.emitCallout('GAUNTLET STREAK!', `+${feverPts} PTS`, 'amber');
    }
  }

  private handleImpact(e: TrackEntity) {
    this.shields -= 1;
    this.impactsTaken += 1;
    this.sonicResonanceStreak = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.invulnTimer = 1.65 + this.upgrades.shield * 0.25;
    this.hitFlash = 1.0;
    this.shakeMag = 0.85;
    this.speed = Math.max(46, this.speed * 0.72);
    this.spawnBurst(this.shipX, this.shipY + 1.1, -0.5, 0xfb7185, 28, 22);

    // Gentle side deflection away from obstacle center
    const pushDir = this.shipX >= e.x ? 1 : -1;
    this.shipVx = pushDir * 16;

    if (this.shields <= 0) {
      this.endReason = 'SHIELDS';
      this.audio.playImpact(true);
      this.gameState = 'GAME_OVER';
      this.audio.setActive(false);
      this.saveHighScore();
      this.emitCallout('SHIELDS DEPLETED', 'RUN ENDED', 'rose');
    } else {
      this.audio.playImpact(false);
      this.emitCallout('SHIELD IMPACT', `${this.shields} LEFT`, 'rose');
    }

    this.emitHud();
  }

  private updateAmbientParticles(dt: number, speed: number, boosting: boolean) {
    for (let i = 0; i < this.dustData.length; i++) {
      const d = this.dustData[i];
      d.z += speed * 0.58 * dt;
      d.x += Math.sin(this.elapsed * 0.9 + d.drift) * 0.9 * dt;
      if (d.z > 14) {
        d.z -= 128;
        d.x = (Math.random() - 0.5) * 46;
      }
      _dummy.position.set(d.x, d.y, d.z);
      _dummy.rotation.set(this.elapsed * 0.8, d.drift, 0);
      _dummy.scale.setScalar(d.s);
      _dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;

    const streakVisible = boosting || speed > 88;
    const streakMat = this.streakMesh.material as THREE.MeshBasicMaterial;
    streakMat.opacity = THREE.MathUtils.damp(
      streakMat.opacity,
      boosting ? 0.62 : streakVisible ? 0.24 : 0,
      7,
      dt
    );

    if (streakMat.opacity > 0.01) {
      for (let i = 0; i < this.streakData.length; i++) {
        const s = this.streakData[i];
        s.z += speed * 2.1 * dt;
        if (s.z > 14) {
          s.z -= 96;
        }
        _dummy.position.set(s.x + this.shipX * 0.5, s.y + this.shipY * 0.3, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, s.len * (boosting ? 1.6 : 0.85));
        _dummy.updateMatrix();
        this.streakMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.streakMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updateBurstParticles(dt: number) {
    let anyChanged = false;
    for (let i = 0; i < this.bursts.length; i++) {
      const p = this.bursts[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.burstMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 8, p.life * 5, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.burstMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChanged) {
      this.burstMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private saveHighScore() {
    const finalScore = Math.floor(this.score);
    if (finalScore > this.highScore) {
      this.highScore = finalScore;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // Ignore storage errors in restricted iframes
      }
    }
  }

  private snapshotHud(): HudState {
    return {
      gameState: this.gameState,
      score: Math.floor(this.score),
      highScore: this.highScore,
      distance: Math.floor(this.distance),
      speedKmh: Math.round(this.speed * 5.05),
      peakSpeedKmh: this.peakSpeedKmh,
      boost: Math.round(this.boost),
      isBoosting: this.isBoosting,
      shields: this.shields,
      maxShields: this.maxShields,
      combo: this.combo,
      maxCombo: this.maxCombo,
      comboTimer: this.combo > 1 ? Math.max(0, this.comboTimer / this.maxComboTime) : 0,
      ringsPassed: this.ringsPassed,
      nearMisses: this.nearMisses,
      shardsCollected: this.shardsCollected,
      creditsEarnedRun: this.creditsEarnedRun,
      reviveUsedThisRun: this.reviveUsedThisRun,
      freeRevivesRemaining: this.freeRevivesRemaining,
      powerRating: this.bonuses.powerRating,
      creditMult: this.bonuses.creditMult,
      gameMode: this.gameMode,
      timeRemaining: Math.ceil(this.timeRemaining),
      overdriveTimer: this.overdriveTimer,
      resonanceTimer: this.resonanceTimer,
      milestoneTimer: this.milestoneTimer,
      blitzOvertime: this.gameMode === 'SOLAR_RUSH' && this.timeRemaining <= 15 && this.timeRemaining > 0,
      spotlightBonusActive: this.isSpotlightActive(),
      blitzMedal: this.blitzMedal,
      blitzMedalBonus: this.blitzMedalBonus,
      endReason: this.endReason,
      sector: this.sector,
      biome: this.biome,
      livery: this.livery,
      cameraMode: this.cameraMode,
      autoBiome: this.autoBiome,
      webglError: null,
      hitFlash: this.hitFlash,
    };
  }

  private emitHud() {
    this.onHudUpdate(this.snapshotHud());
  }

  public dispose() {
    this.disposed = true;
    this.stopLoop();
    this.audio.dispose();

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }

    Object.values(this.skyTextures).forEach((t) => t?.dispose());
    Object.values(this.topoSkyTextures).forEach((t) => t?.dispose());
    this.furySkyTexture?.dispose();
    this.trackTex?.dispose();
    this.desertTex?.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      const canvas = this.renderer.domElement;
      if (canvas.parentElement === this.container) {
        this.container.removeChild(canvas);
      }
    }
  }
}
