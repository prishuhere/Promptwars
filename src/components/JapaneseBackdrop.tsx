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
 * - Instanced 3D horizon monolith array + drifting 3D sakura petals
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

    // 3. Instanced 3D Sorted Horizon Monolith Pillars (representing Binary Search space)
    const pillarCount = 26;
    const pillarGeo = new THREE.BoxGeometry(0.42, 1, 0.42);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.42,
      metalness: 0.48,
      transparent: true,
      opacity: initialDark ? 0.38 : 0.24,
    });
    const pillarInst = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount);
    pillarInst.frustumCulled = false;

    for (let i = 0; i < pillarCount; i++) {
      const t = i / (pillarCount - 1);
      const x = (t - 0.5) * 24;
      const z = -9.5 - Math.abs(t - 0.5) * 7;
      const h = 0.7 + t * 2.8;
      _dummy.position.set(x, -4.2 + h / 2, z);
      _dummy.scale.set(1, h, 1);
      _dummy.rotation.set(0, (i % 3) * 0.12, 0);
      _dummy.updateMatrix();
      pillarInst.setMatrixAt(i, _dummy.matrix);

      // Highlight middle pillar in warm vermilion, others in serene indigo/cyan
      if (i === Math.floor(pillarCount / 2)) {
        _color.set(0xff6b57);
      } else {
        _color.setHSL(0.58 + t * 0.08, 0.65, initialDark ? 0.55 : 0.45);
      }
      pillarInst.setColorAt(i, _color);
    }
    pillarInst.instanceMatrix.needsUpdate = true;
    if (pillarInst.instanceColor) pillarInst.instanceColor.needsUpdate = true;
    scene.add(pillarInst);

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
      pillarMat.opacity = dark ? 0.38 : 0.22;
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
