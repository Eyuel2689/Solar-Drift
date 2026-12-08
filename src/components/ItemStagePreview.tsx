import React, { useEffect, useRef, useState } from 'react';
import { Flame, Mountain, RotateCcw, Sparkles } from 'lucide-react';
import * as THREE from 'three';
import { buildHovercraft, HovercraftRig } from '../solar/craft';
import {
  HUD_THEME_PRESETS,
  HudThemeId,
  PLANE_PRESETS,
  PlaneId,
  TOPOGRAPHY_PRESETS,
  TopographyId,
  TRAIL_PRESETS,
  TrailId,
} from '../solar/premium';
import { createContactShadowTexture, createSkyTexture } from '../solar/textures';
import { LIVERY_PRESETS, LiveryId } from '../solar/types';

export type StageMode = 'CRAFT' | 'TOPOGRAPHY' | 'HUD';

interface ItemStagePreviewProps {
  mode: StageMode;
  planeId: PlaneId;
  liveryId: LiveryId;
  trailId: TrailId;
  topographyId: TopographyId;
  hudThemeId: HudThemeId;
  title: string;
  subtitle: string;
  tierLabel: string;
  tierClass: string;
  badgeText?: string;
}

export const ItemStagePreview: React.FC<ItemStagePreviewProps> = ({
  mode,
  planeId,
  liveryId,
  trailId,
  topographyId,
  hudThemeId,
  title,
  subtitle,
  tierLabel,
  tierClass,
  badgeText,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [boostPreview, setBoostPreview] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);

  const stateRef = useRef({
    mode,
    planeId,
    liveryId,
    trailId,
    topographyId,
    boostPreview,
    autoSpin,
    yaw: 0.62,
    pitch: 0.24,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  stateRef.current.mode = mode;
  stateRef.current.planeId = planeId;
  stateRef.current.liveryId = liveryId;
  stateRef.current.trailId = trailId;
  stateRef.current.topographyId = topographyId;
  stateRef.current.boostPreview = boostPreview;
  stateRef.current.autoSpin = autoSpin;

  const sceneApiRef = useRef<{
    craft: HovercraftRig;
    applyTopography: (id: TopographyId) => void;
    setDioramaVisible: (visible: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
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

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialTopo = TOPOGRAPHY_PRESETS[stateRef.current.topographyId];
    scene.background = new THREE.Color(initialTopo.fogColor);
    const fog = new THREE.FogExp2(initialTopo.fogColor, 0.016);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 200);

    // Sky dome
    const skyCache: Partial<Record<TopographyId, THREE.CanvasTexture>> = {};
    const getSky = (id: TopographyId) => {
      if (!skyCache[id]) {
        skyCache[id] = createSkyTexture(TOPOGRAPHY_PRESETS[id]);
      }
      return skyCache[id]!;
    };
    const skyMat = new THREE.MeshBasicMaterial({
      map: getSky(stateRef.current.topographyId),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(95, 24, 14), skyMat);
    skyDome.rotation.y = Math.PI / 2;
    scene.add(skyDome);

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight(
      initialTopo.hemiSkyColor,
      initialTopo.hemiGroundColor,
      initialTopo.hemiIntensity * 1.15
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      initialTopo.keyLightColor,
      initialTopo.keyLightIntensity * 1.05
    );
    keyLight.position.set(10, 14, 12);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialTopo.rimLightColor, 1.4);
    rimLight.position.set(-12, 7, -14);
    scene.add(rimLight);

    // Pedestal group (shown in CRAFT mode)
    const pedestalGroup = new THREE.Group();
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.8,
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.5, 0.28, 40), discMat);
    disc.position.y = -0.14;
    pedestalGroup.add(disc);

    const ringGlowMat = new THREE.MeshBasicMaterial({
      color: initialTopo.ringColor,
      transparent: true,
      opacity: 0.85,
    });
    const outerGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.12, 0.055, 10, 48),
      ringGlowMat
    );
    outerGlowRing.rotation.x = Math.PI / 2;
    outerGlowRing.position.y = 0.02;
    pedestalGroup.add(outerGlowRing);

    const innerGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.03, 8, 36),
      ringGlowMat
    );
    innerGlowRing.rotation.x = Math.PI / 2;
    innerGlowRing.position.y = 0.02;
    pedestalGroup.add(innerGlowRing);
    scene.add(pedestalGroup);

    // Miniature 3D Topography Diorama (always present in background, scaled up in TOPOGRAPHY/HUD modes)
    const dioramaGroup = new THREE.Group();
    const floorMat = new THREE.MeshStandardMaterial({
      color: initialTopo.sandTint,
      roughness: 0.94,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(68, 40), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.32;
    dioramaGroup.add(floor);

    const runwayMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.58,
      metalness: 0.28,
    });
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 72), runwayMat);
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(0, -0.26, -12);
    dioramaGroup.add(runway);

    const railMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    [-2.75, 2.75].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 72), railMat);
      rail.rotation.x = -Math.PI / 2;
      rail.position.set(rx, -0.24, -12);
      dioramaGroup.add(rail);
    });

    const mesaMat = new THREE.MeshStandardMaterial({
      color: initialTopo.mesaTint,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: initialTopo.rockTint,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    });

    const mesaMeshes: Array<{ group: THREE.Group; baseH: number }> = [];
    const mesaLayouts: Array<[number, number, number, number, number]> = [
      [-10.5, -6, 3.8, 5.2, 4.2],
      [11.2, -9, 4.4, 6.4, 4.5],
      [-13.5, -18, 5.2, 8.2, 5.4],
      [12.8, -22, 4.8, 7.6, 5.0],
      [-9.4, -30, 4.2, 9.4, 4.8],
      [10.8, -34, 5.6, 10.5, 5.6],
      [-16.5, 4, 4.6, 4.8, 4.4],
      [16.0, 2, 4.8, 5.5, 4.2],
    ];
    for (const [mx, mz, mw, mh, md] of mesaLayouts) {
      const mg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(mw * 0.72, mw, mh * 0.65, 7), mesaMat);
      base.position.y = mh * 0.325;
      mg.add(base);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(mw * 0.48, mw * 0.68, mh * 0.38, 7),
        rockMat
      );
      cap.position.y = mh * 0.8;
      mg.add(cap);
      mg.position.set(mx, -0.32, mz);
      dioramaGroup.add(mg);
      mesaMeshes.push({ group: mg, baseH: 1 });
    }

    // Scenic glowing solar ring ahead on runway
    const solarRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.14, 12, 36),
      ringGlowMat
    );
    solarRing.position.set(0, 2.8, -14);
    dioramaGroup.add(solarRing);

    // Optional canyon arch spanning across runway
    const archGroup = new THREE.Group();
    const archTorus = new THREE.Mesh(
      new THREE.TorusGeometry(9.6, 1.05, 8, 22, Math.PI),
      mesaMat
    );
    archTorus.position.set(0, -0.4, -24);
    archGroup.add(archTorus);
    dioramaGroup.add(archGroup);

    // Flanking boulders
    const boulderGeo = new THREE.DodecahedronGeometry(0.65, 0);
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const b = new THREE.Mesh(boulderGeo, rockMat);
      b.position.set(side * (4.1 + (i % 4) * 1.4), -0.05, 4 - i * 2.4);
      const sc = 0.55 + (i % 3) * 0.35;
      b.scale.set(sc * 1.2, sc * 0.7, sc);
      b.rotation.set(i * 0.5, i * 1.1, 0);
      dioramaGroup.add(b);
    }
    scene.add(dioramaGroup);

    // Real 3D player hovercraft rig!
    const shadowTex = createContactShadowTexture();
    const craft = buildHovercraft(
      LIVERY_PRESETS[stateRef.current.liveryId],
      shadowTex,
      stateRef.current.planeId
    );
    craft.applyTrail(TRAIL_PRESETS[stateRef.current.trailId]);
    scene.add(craft.root);

    const applyTopography = (id: TopographyId) => {
      const p = TOPOGRAPHY_PRESETS[id];
      skyMat.map = getSky(id);
      skyMat.needsUpdate = true;
      (scene.background as THREE.Color).setHex(p.fogColor);
      fog.color.setHex(p.fogColor);
      hemiLight.color.setHex(p.hemiSkyColor);
      hemiLight.groundColor.setHex(p.hemiGroundColor);
      hemiLight.intensity = p.hemiIntensity * 1.15;
      keyLight.color.setHex(p.keyLightColor);
      keyLight.intensity = p.keyLightIntensity * 1.05;
      rimLight.color.setHex(p.rimLightColor);
      floorMat.color.setHex(p.sandTint);
      mesaMat.color.setHex(p.mesaTint);
      rockMat.color.setHex(p.rockTint);
      ringGlowMat.color.setHex(p.ringColor);
      archGroup.visible = p.archVisible;
      for (const m of mesaMeshes) {
        m.group.scale.y = p.mesaHeightScale;
      }
    };

    const setDioramaVisible = (isLandscape: boolean) => {
      pedestalGroup.visible = !isLandscape;
      runway.visible = isLandscape;
      solarRing.visible = isLandscape;
      fog.density = isLandscape ? 0.015 : 0.011;
    };

    applyTopography(stateRef.current.topographyId);
    setDioramaVisible(stateRef.current.mode !== 'CRAFT');
    sceneApiRef.current = { craft, applyTopography, setDioramaVisible };

    const handleResize = () => {
      if (!container) return;
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    const lookTarget = new THREE.Vector3();

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      const s = stateRef.current;
      if (s.mode === 'CRAFT') {
        if (s.autoSpin && !s.dragging) {
          s.yaw += dt * 0.55;
        }
        const radius = 8.4;
        const cx = Math.sin(s.yaw) * Math.cos(s.pitch) * radius;
        const cy = 1.15 + Math.sin(s.pitch) * radius;
        const cz = Math.cos(s.yaw) * Math.cos(s.pitch) * radius;
        camera.position.set(cx, cy, cz);
        lookTarget.set(0, 0.95, 0);
        camera.lookAt(lookTarget);

        craft.root.position.set(0, 0, 0);
        craft.body.rotation.set(
          Math.sin(elapsed * 1.4) * 0.03,
          0,
          Math.cos(elapsed * 1.1) * 0.04
        );
        outerGlowRing.rotation.z = elapsed * 0.35;
      } else {
        // Dramatic canyon vista camera for TOPOGRAPHY & HUD preview (still drag-orbitable!)
        const orbitAngle = s.dragging
          ? s.yaw - 0.62
          : Math.sin(elapsed * 0.35) * 0.28 + (s.yaw - 0.62) * 0.35;
        const camDist = s.mode === 'TOPOGRAPHY' ? 11.2 : 8.8;
        camera.position.set(
          Math.sin(orbitAngle) * camDist * 0.72,
          s.mode === 'TOPOGRAPHY' ? 4.4 : 3.2,
          camDist * 0.82
        );
        lookTarget.set(0, 1.6, -14);
        camera.lookAt(lookTarget);

        craft.root.position.set(Math.sin(elapsed * 0.9) * 0.85, 0, 1.2);
        craft.body.rotation.set(0, 0, -Math.cos(elapsed * 0.9) * 0.14);
        solarRing.rotation.z = elapsed * 0.8;
      }

      craft.updateVisuals(elapsed, 0, s.boostPreview, 0, 0);
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      sceneApiRef.current = null;
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      Object.values(skyCache).forEach((t) => t?.dispose());
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Reactively sync inspected plane / livery / trail / topography / mode into the live 3D stage
  useEffect(() => {
    const api = sceneApiRef.current;
    if (!api) return;
    api.craft.setPlane(planeId);
  }, [planeId]);

  useEffect(() => {
    const api = sceneApiRef.current;
    if (!api) return;
    api.craft.applyLivery(LIVERY_PRESETS[liveryId]);
  }, [liveryId]);

  useEffect(() => {
    const api = sceneApiRef.current;
    if (!api) return;
    api.craft.applyTrail(TRAIL_PRESETS[trailId]);
  }, [trailId]);

  useEffect(() => {
    const api = sceneApiRef.current;
    if (!api) return;
    api.applyTopography(topographyId);
  }, [topographyId]);

  useEffect(() => {
    const api = sceneApiRef.current;
    if (!api) return;
    api.setDioramaVisible(mode !== 'CRAFT');
  }, [mode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.yaw -= dx * 0.011;
    stateRef.current.pitch = THREE.MathUtils.clamp(
      stateRef.current.pitch + dy * 0.008,
      0.06,
      0.72
    );
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
  };

  const resetOrbit = () => {
    stateRef.current.yaw = 0.62;
    stateRef.current.pitch = 0.24;
    setAutoSpin(true);
  };

  const activeHud = HUD_THEME_PRESETS[hudThemeId];
  const activePlane = PLANE_PRESETS[planeId];
  const activeTopo = TOPOGRAPHY_PRESETS[topographyId];

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/15 bg-slate-950">
      <div
        ref={hostRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="h-52 w-full cursor-grab active:cursor-grabbing sm:h-60"
        title="Drag to rotate 3D preview"
      />

      {/* Live miniature HUD overlay when inspecting HUD Themes */}
      {mode === 'HUD' && (
        <div className="pointer-events-none absolute inset-x-3 top-11 flex items-start justify-between">
          <div className="rounded-lg bg-slate-950/75 px-2.5 py-1.5 border border-white/10">
            <div className="text-[9px] font-semibold uppercase tracking-widest text-slate-400">
              Score
            </div>
            <div className={`font-mono text-base font-black leading-none ${activeHud.scoreClass}`}>
              48,920
            </div>
            <div className={`mt-0.5 text-[10px] font-extrabold ${activeHud.comboClass}`}>
              6× DRIFT COMBO
            </div>
          </div>
          <div className="rounded-lg bg-slate-950/75 px-2.5 py-1.5 border border-white/10 text-right">
            <div className="flex items-center justify-end gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`h-2 w-4 rounded-sm ${
                    i < 3 ? activeHud.shieldActiveClass : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
            <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full w-3/4 ${
                  boostPreview ? activeHud.nitroBoostClass : activeHud.nitroBarClass
                }`}
              />
            </div>
            <div className="mt-0.5 font-mono text-[9px] text-slate-300">518 KM/H</div>
          </div>
        </div>
      )}

      {/* Top overlay bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-slate-950/85 via-slate-950/40 to-transparent px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded bg-slate-950/80 border border-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300 whitespace-nowrap shrink-0">
            {mode === 'TOPOGRAPHY' ? (
              <Mountain className="h-3 w-3" />
            ) : (
              <Sparkles className="h-3 w-3" />
            )}
            3D Stage
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${tierClass}`}>
            {tierLabel}
          </span>
          {badgeText && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300 whitespace-nowrap shrink-0">
              · {badgeText}
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setBoostPreview((b) => !b)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition whitespace-nowrap shrink-0 cursor-pointer ${
              boostPreview
                ? 'border-amber-300/70 bg-amber-400 text-slate-950'
                : 'border-white/20 bg-slate-950/80 text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Flame className="h-3 w-3" />
            {boostPreview ? 'Nitro On' : 'Test Nitro'}
          </button>
          <button
            type="button"
            onClick={resetOrbit}
            className="inline-flex items-center justify-center rounded-md border border-white/20 bg-slate-950/80 p-1 text-slate-200 hover:bg-slate-900 transition shrink-0 cursor-pointer"
            title="Reset 3D camera"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom caption strip */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="truncate text-sm font-black tracking-tight text-white">{title}</div>
          <div className="truncate text-[11px] text-slate-300">{subtitle}</div>
        </div>
        <div className="text-right text-[10px] font-medium text-slate-300 whitespace-nowrap shrink-0">
          {mode === 'TOPOGRAPHY'
            ? activeTopo.elevationLabel
            : mode === 'CRAFT'
              ? `${activePlane.codename} · Drag to spin`
              : 'Drag to orbit'}
        </div>
      </div>
    </div>
  );
};
