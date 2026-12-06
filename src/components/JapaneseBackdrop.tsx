"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  createStudioRenderer,
  disposeSceneResources,
  isWebGLAvailable,
  scheduleAfterDraw,
} from "@/lib/three/webgl-utils";

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface PetalSeed {
  x: number;
  y: number;
  z: number;
  speedY: number;
  driftX: number;
  rotSpeedX: number;
  rotSpeedY: number;
  phase: number;
  scale: number;
}


/** Mt. Fuji: concave lathe cone with a jagged snow cap. Unlit so fog gives atmospheric depth. */
function buildFuji(): THREE.Group {
  const g = new THREE.Group();
  const prof = [[0, 7], [0.9, 5.7], [2.3, 3.7], [4.6, 1.8], [8.2, 0.2], [13, -0.6]].map(([r, y]) => new THREE.Vector2(r, y));
  const mountain = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), new THREE.MeshBasicMaterial({ color: 0x3a4a9c }));
  const snowProf = [[0, 7.02], [0.92, 5.72], [1.5, 4.95], [1.22, 4.7], [1.95, 4.3], [1.7, 4.05], [2.45, 3.62]].map(([r, y]) => new THREE.Vector2(r, y));
  const snow = new THREE.Mesh(new THREE.LatheGeometry(snowProf, 64), new THREE.MeshBasicMaterial({ color: 0xe6ecff, side: THREE.DoubleSide }));
  snow.scale.setScalar(1.012);
  g.add(mountain, snow);
  return g;
}

/** Five-tier pagoda with flared roofs and a spire. */
function buildPagoda(): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({ color: 0xb83a26, roughness: 0.55 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x2b2f4a, roughness: 0.6 });
  let y = 0;
  [2.4, 2.1, 1.8, 1.5, 1.2].forEach((w) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.7, w * 0.62), wall);
    body.position.y = y + 0.35;
    const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.88, 0.5, 4), roof);
    r.rotation.y = Math.PI / 4;
    r.position.y = y + 0.95;
    g.add(body, r);
    y += 0.95;
  });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }));
  spire.position.y = y + 0.75;
  g.add(spire);
  return g;
}

/** Stone garden lantern (tōrō) with a warm flickering flame chamber. */
function buildStoneLantern(glow: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    g.add(m);
  };
  add(new THREE.CylinderGeometry(0.34, 0.4, 0.16, 8), stone, 0.08);
  add(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 8), stone, 0.6);
  add(new THREE.CylinderGeometry(0.34, 0.2, 0.14, 8), stone, 1.12);
  add(new THREE.BoxGeometry(0.34, 0.34, 0.34), glow, 1.36);
  add(new THREE.ConeGeometry(0.52, 0.34, 8), stone, 1.72);
  add(new THREE.SphereGeometry(0.08, 10, 8), stone, 1.95);
  return g;
}

/**
 * Builds a composite 7-part 3D vermilion Torii gate with stone base pedestals,
 * tapered lacquer columns, curved kasagi cap, nuki tie beam, and brass trim.
 */
function buildToriiGate(): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b4259,
    roughness: 0.88,
    metalness: 0.06,
  });
  const lacquerMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9432b,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
  });
  const darkRoofMat = new THREE.MeshStandardMaterial({
    color: 0x191d32,
    roughness: 0.55,
    metalness: 0.35,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6b566,
    roughness: 0.25,
    metalness: 0.9,
  });

  // 1 & 2. Stone pedestal footings (bottom-center grounded at y = 0)
  const baseGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.55, 16);
  const leftBase = new THREE.Mesh(baseGeo, stoneMat);
  leftBase.position.set(-1.35, 0.275, 0);
  const rightBase = new THREE.Mesh(baseGeo, stoneMat);
  rightBase.position.set(1.35, 0.275, 0);
  group.add(leftBase, rightBase);

  // 3 & 4. Tapered vermilion pillars (hashira)
  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.23, 3.6, 18);
  const leftPillar = new THREE.Mesh(pillarGeo, lacquerMat);
  leftPillar.position.set(-1.35, 2.32, 0);
  leftPillar.rotation.z = -0.025;
  const rightPillar = new THREE.Mesh(pillarGeo, lacquerMat);
  rightPillar.position.set(1.35, 2.32, 0);
  rightPillar.rotation.z = 0.025;
  group.add(leftPillar, rightPillar);

  // 5. Lower tie beam (nuki)
  const nukiGeo = new THREE.BoxGeometry(3.85, 0.26, 0.24);
  const nuki = new THREE.Mesh(nukiGeo, lacquerMat);
  nuki.position.set(0, 3.35, 0);
  group.add(nuki);

  // 6. Central strut (gakuzuka) with gold plaque accent
  const strutGeo = new THREE.BoxGeometry(0.32, 0.72, 0.26);
  const strut = new THREE.Mesh(strutGeo, lacquerMat);
  strut.position.set(0, 3.72, 0);
  const plaqueGeo = new THREE.BoxGeometry(0.24, 0.42, 0.3);
  const plaque = new THREE.Mesh(plaqueGeo, goldTrimMat);
  plaque.position.set(0, 3.72, 0.02);
  group.add(strut, plaque);

  // 7. Curved upper lintel (kasagi) + dark roof ridge (shimaki)
  const kasagiShape = new THREE.Shape();
  kasagiShape.moveTo(-2.35, 0.14);
  kasagiShape.quadraticCurveTo(0, -0.06, 2.35, 0.14);
  kasagiShape.lineTo(2.45, 0.44);
  kasagiShape.quadraticCurveTo(0, 0.22, -2.45, 0.44);
  kasagiShape.closePath();

  const kasagiGeo = new THREE.ExtrudeGeometry(kasagiShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  kasagiGeo.center();
  const kasagi = new THREE.Mesh(kasagiGeo, lacquerMat);
  kasagi.position.set(0, 4.18, 0);

  const roofCapGeo = new THREE.BoxGeometry(4.75, 0.13, 0.48);
  const roofCap = new THREE.Mesh(roofCapGeo, darkRoofMat);
  roofCap.position.set(0, 4.41, 0);
  group.add(kasagi, roofCap);

  return group;
}

/**
 * Builds a composite 5-part floating 3D Ensō ring sanctuary sculpture
 * symbolizing iterative binary halving in orbital harmony.
 */
function buildEnsoSculpture(): THREE.Group {
  const group = new THREE.Group();

  const ensoMat = new THREE.MeshPhysicalMaterial({
    color: 0xff6b57,
    emissive: 0x5c1810,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.9,
  });

  const goldRingMat = new THREE.MeshStandardMaterial({
    color: 0x8ab4ff,
    emissive: 0x162f60,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.92,
  });

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.55,
    roughness: 0.15,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  // Open brushstroke Ensō torus arc
  const mainArc = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.11, 20, 72, Math.PI * 1.72),
    ensoMat
  );
  mainArc.rotation.z = 0.4;
  group.add(mainArc);

  // Counter-tilted brushed metallic orbital ring
  const innerOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.035, 14, 64),
    goldRingMat
  );
  innerOrbit.rotation.set(0.65, 0.35, 0);
  group.add(innerOrbit);

  // Outer dashed-style thin ring
  const outerOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.022, 12, 72),
    goldRingMat
  );
  outerOrbit.rotation.set(-0.55, 0.45, 0);
  group.add(outerOrbit);

  // Central faceted crystal octahedron core + orbital binary satellite orbs
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
  group.add(core);

  const satGeo = new THREE.IcosahedronGeometry(0.14, 1);
  const sat1 = new THREE.Mesh(satGeo, ensoMat);
  sat1.position.set(1.52, 0, 0);
  const sat2 = new THREE.Mesh(satGeo, goldRingMat);
  sat2.position.set(-1.52, 0, 0);
  innerOrbit.add(sat1, sat2);

  group.userData.innerOrbit = innerOrbit;
  group.userData.outerOrbit = outerOrbit;
  group.userData.core = core;

  return group;
}

/**
 * Full-viewport 3D Three.js Tokyo-Night × Washi spatial backdrop:
 * - Sculpted 3D vermilion Torii gate
 * - Orbiting 3D Ensō halving sculpture
 * - Rising sun, Mt. Fuji, five-tier pagoda, stone lanterns, and drifting 3D sakura petals
 * - Mouse parallax + scroll depth camera glide + dark/light theme sync
 */
export function JapaneseBackdrop() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!isWebGLAvailable()) return;

    const scene = new THREE.Scene();
    const getIsDark = () =>
      document.documentElement.getAttribute("data-theme") !== "light";

    const darkBg = new THREE.Color(0x070a19);
    const lightBg = new THREE.Color(0xf6f1e9);
    const initialDark = getIsDark();
    scene.background = (initialDark ? darkBg : lightBg).clone();
    scene.fog = new THREE.FogExp2(initialDark ? 0x070a19 : 0xf6f1e9, 0.036);

    const camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      90
    );
    camera.position.set(0, 1.4, 13.5);

    const { renderer, isSoftwareGl, envTexture } = createStudioRenderer(
      container,
      scene,
      { alpha: false, shadows: false, exposure: 1.08 }
    );

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialDark ? 0x8ab4ff : 0xffffff,
      initialDark ? 0x1e1b4b : 0xd6c7b2,
      initialDark ? 0.85 : 1.15
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffcfb3, 1.55);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.1);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    // 1. Sculpted 3D Torii Gate on left midground
    const torii = buildToriiGate();
    torii.position.set(-6.4, -3.4, -4.5);
    torii.rotation.y = 0.34;
    torii.scale.setScalar(1.05);
    scene.add(torii);

    // 2. Sculpted 3D Ensō Sculpture on upper-right midground
    const enso = buildEnsoSculpture();
    enso.position.set(5.8, 2.0, -3.2);
    scene.add(enso);

    // 3. Japanese horizon: rising sun, Mt. Fuji, pagoda and stone lanterns
    const sun = new THREE.Mesh(new THREE.CircleGeometry(4.4, 64), new THREE.MeshBasicMaterial({ color: 0xff4d3a, fog: false }));
    sun.position.set(3.5, 5.2, -40);
    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(8.5, 64),
      new THREE.MeshBasicMaterial({ color: 0xff6b57, transparent: true, opacity: 0.16, fog: false, depthWrite: false })
    );
    sunHalo.position.set(3.5, 5.2, -40.1);
    scene.add(sunHalo, sun);

    const fuji = buildFuji();
    fuji.position.set(3.5, -4.3, -32);
    fuji.scale.setScalar(1.5);
    scene.add(fuji);

    const pagoda = buildPagoda();
    pagoda.position.set(9.2, -4.2, -11);
    pagoda.scale.setScalar(0.95);
    scene.add(pagoda);

    const lanternGlow = new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa94d, emissiveIntensity: 1.2 });
    for (const [lx, lz] of [[-3.1, -1.2], [3.4, -2.2]] as const) {
      const lantern = buildStoneLantern(lanternGlow);
      lantern.position.set(lx, -4.22, lz);
      scene.add(lantern);
    }

    // 4. Subtle Architectural Horizon Grid Plane
    const grid = new THREE.GridHelper(
      44,
      28,
      initialDark ? 0x3b4d85 : 0xcabca4,
      initialDark ? 0x1b2447 : 0xe4d8c5
    );
    grid.position.set(0, -4.22, -6);
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    for (const m of gridMats) {
      m.transparent = true;
      m.opacity = initialDark ? 0.26 : 0.32;
    }
    scene.add(grid);

    // 5. Instanced 3D Sakura Petals drifting gently across 3D depth
    const petalCount = 44;
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(0.11, 0.08, 0.14, 0.22, 0, 0.28);
    petalShape.bezierCurveTo(-0.14, 0.22, -0.11, 0.08, 0, 0);
    const petalGeo = new THREE.ShapeGeometry(petalShape, 5);
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: 0x831843,
      emissiveIntensity: 0.25,
      roughness: 0.5,
      metalness: 0.05,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalInst.frustumCulled = false;

    const petalSeeds: PetalSeed[] = Array.from({ length: petalCount }, (_, i) => {
      const s = {
        x: ((i * 7.31) % 24) - 12,
        y: ((i * 4.19) % 14) - 6,
        z: -((i * 3.17) % 12) + 1.5,
        speedY: 0.28 + (i % 5) * 0.08,
        driftX: 0.16 + (i % 4) * 0.05,
        rotSpeedX: 0.4 + (i % 3) * 0.25,
        rotSpeedY: 0.55 + (i % 4) * 0.2,
        phase: i * 0.9,
        scale: 0.7 + (i % 5) * 0.16,
      };
      _color.setHSL(0.92 + (i % 3) * 0.02, 0.78, 0.78 + (i % 3) * 0.04);
      petalInst.setColorAt(i, _color);
      return s;
    });
    if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
    scene.add(petalInst);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth pointer & scroll parallax tracking
    let targetMouseX = 0;
    let targetMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let targetScrollNorm = 0;
    let smoothScrollNorm = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetScrollNorm = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
    };

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    // React cleanly to dark/light theme changes on <html data-theme="...">
    const syncThemeColors = () => {
      const dark = getIsDark();
      const bg = dark ? darkBg : lightBg;
      scene.background = bg.clone();
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(bg);
      }
      hemiLight.color.setHex(dark ? 0x8ab4ff : 0xffffff);
      hemiLight.groundColor.setHex(dark ? 0x1e1b4b : 0xd6c7b2);
      hemiLight.intensity = dark ? 0.85 : 1.15;
      for (const m of gridMats) {
        m.opacity = dark ? 0.26 : 0.28;
      }
    };

    const themeObserver = new MutationObserver(syncThemeColors);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    onScroll();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const updateFrame = (dt: number, elapsed: number) => {
      const safeDt = Math.min(dt, 0.1);

      smoothMouseX = THREE.MathUtils.damp(smoothMouseX, targetMouseX, 3.2, safeDt);
      smoothMouseY = THREE.MathUtils.damp(smoothMouseY, targetMouseY, 3.2, safeDt);
      smoothScrollNorm = THREE.MathUtils.damp(
        smoothScrollNorm,
        targetScrollNorm,
        3.0,
        safeDt
      );

      // Gentle 3D camera flight tied to pointer parallax + scroll depth
      camera.position.x = smoothMouseX * 1.15;
      camera.position.y = 1.4 + smoothMouseY * 0.65 - smoothScrollNorm * 1.35;
      camera.position.z = 13.5 - smoothScrollNorm * 2.1;
      camera.lookAt(smoothMouseX * 0.35, -smoothScrollNorm * 0.9, -3.5);

      // Animate Ensō sculpture rings & floating core
      enso.position.y = 2.0 + Math.sin(elapsed * 0.75) * 0.26;
      enso.rotation.z = Math.sin(elapsed * 0.25) * 0.14;
      const innerOrbit = enso.userData.innerOrbit as THREE.Object3D | undefined;
      const outerOrbit = enso.userData.outerOrbit as THREE.Object3D | undefined;
      const core = enso.userData.core as THREE.Object3D | undefined;
      if (innerOrbit) {
        innerOrbit.rotation.y = elapsed * 0.42;
        innerOrbit.rotation.x = 0.65 + Math.sin(elapsed * 0.35) * 0.2;
      }
      if (outerOrbit) {
        outerOrbit.rotation.y = -elapsed * 0.28;
      }
      if (core) {
        core.rotation.y = elapsed * 0.8;
        core.rotation.x = elapsed * 0.5;
      }

      lanternGlow.emissiveIntensity = 1.15 + Math.sin(elapsed * 5.3) * 0.22 + Math.sin(elapsed * 11) * 0.08;
      sun.scale.setScalar(1 + Math.sin(elapsed * 0.6) * 0.015);

      // Subtle living breath on Torii
      torii.rotation.y = 0.34 + smoothMouseX * 0.06;

      // Update drifting 3D sakura petals (zero GC allocations)
      for (let i = 0; i < petalCount; i++) {
        const p = petalSeeds[i];
        const ySpan = 14;
        const rawY = p.y - elapsed * p.speedY;
        const wrappedY = ((((rawY + 6) % ySpan) + ySpan) % ySpan) - 6;
        const xPos = p.x + Math.sin(elapsed * 0.55 + p.phase) * 1.1 + elapsed * p.driftX * 0.25;
        const wrappedX = ((((xPos + 13) % 26) + 26) % 26) - 13;

        _dummy.position.set(wrappedX, wrappedY, p.z);
        _dummy.rotation.set(
          elapsed * p.rotSpeedX + p.phase,
          elapsed * p.rotSpeedY,
          Math.sin(elapsed + p.phase) * 0.6
        );
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        petalInst.setMatrixAt(i, _dummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    if (prefersReducedMotion) {
      updateFrame(0.016, 0);
    } else {
      const tick = () => {
        if (disposed) return;
        const dt = clock.getDelta();
        const elapsed = clock.getElapsedTime();
        updateFrame(dt, elapsed);

        if (isSoftwareGl) {
          scheduleAfterDraw(renderer, tick, (id) => {
            frameId = id;
          });
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      };
      tick();
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      disposeSceneResources(scene, renderer, envTexture);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="jp-backdrop"
      style={{ pointerEvents: "none" }}
    />
  );
}
