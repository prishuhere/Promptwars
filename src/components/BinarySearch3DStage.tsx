"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RotateCcw } from "lucide-react";
import {
  createPedestalFaceTexture,
  createPointerBadgeTexture,
  createRadialShadowTexture,
  createStudioRenderer,
  disposeSceneResources,
  isWebGLAvailable,
  scheduleAfterDraw,
  TileVisualTone,
} from "@/lib/three/webgl-utils";
import type { ArrowStageDirection } from "./BinarySearchArrowStage";

export interface BinarySearch3DStageProps {
  array: readonly number[];
  target: number;
  low: number;
  high: number;
  mid: number | null;
  direction: ArrowStageDirection;
  /** When true, displays the interactive 3D sorted array without revealing L/M/H or step arrows (anti-spoiler during active practice). */
  previewOnly?: boolean;
  heightClassName?: string;
}

type CameraPreset = "iso" | "front" | "top";

interface PillarEntry {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  capMesh: THREE.Mesh;
  frontMat: THREE.MeshStandardMaterial;
  sideMat: THREE.MeshStandardMaterial;
  capMat: THREE.MeshStandardMaterial;
  baseHeight: number;
  xPos: number;
  index: number;
  value: number;
  pulse: number;
  lastTone: TileVisualTone | null;
}

const _rayMouse = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _orbPos = new THREE.Vector3();

function buildPointerArrow3D(
  renderer: THREE.WebGLRenderer,
  label: string,
  colorHex: number,
  badgeBg: string,
  badgeText: string
): THREE.Group {
  const group = new THREE.Group();

  const shaftMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.7,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.85,
  });

  // 1. Cone arrowhead pointing down (-Y)
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.38, 12), shaftMat);
  cone.rotation.x = Math.PI;
  cone.position.y = 0.2;
  group.add(cone);

  // 2. Vertical shaft
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.52, 12),
    shaftMat
  );
  shaft.position.y = 0.62;
  group.add(shaft);

  // 3. Metallic collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.025, 10, 24),
    collarMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.42;
  group.add(collar);

  // 4. Crisp floating sprite badge ("L", "M", "H")
  const badgeTex = createPointerBadgeTexture(renderer, label, badgeBg, badgeText);
  const spriteMat = new THREE.SpriteMaterial({
    map: badgeTex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(0.76, 0.38, 1);
  sprite.position.y = 1.14;
  group.add(sprite);

  return group;
}

/**
 * Interactive 3D Three.js Binary Search Arena:
 * - OrbitControls (drag 360°, zoom, camera presets)
 * - Height-scaled 3D sorted monolith pedestals with razor-sharp procedural value textures
 * - Spring-gliding 3D L/M/H pointer arrows + shrinking 3D range beam
 * - Animated 3D curved TubeGeometry jump arrows with sliding energy pulse orbs
 * - Interactive hover & click raycasting on every array element
 */
export function BinarySearch3DStage({
  array,
  target,
  low,
  high,
  mid,
  direction,
  previewOnly = false,
  heightClassName = "h-[270px] sm:h-[305px]",
}: BinarySearch3DStageProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>("iso");
  const [hoveredInfo, setHoveredInfo] = useState<{
    index: number;
    value: number;
  } | null>(null);

  // Mutable live state ref read inside the Three.js render loop without tearing down WebGL
  const stateRef = useRef({
    array,
    target,
    low,
    high,
    mid,
    direction,
    previewOnly,
    preset: "iso" as CameraPreset,
    presetTrigger: 0,
    dirtyStructure: true,
    dirtyStep: true,
  });

  const arraySignature = array.join(",");

  useEffect(() => {
    const prevArraySig = stateRef.current.array.join(",");
    stateRef.current.array = array;
    stateRef.current.target = target;
    stateRef.current.low = low;
    stateRef.current.high = high;
    stateRef.current.mid = mid;
    stateRef.current.direction = direction;
    stateRef.current.previewOnly = previewOnly;
    if (prevArraySig !== arraySignature) {
      stateRef.current.dirtyStructure = true;
    }
    stateRef.current.dirtyStep = true;
  }, [array, arraySignature, target, low, high, mid, direction, previewOnly]);

  const applyCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    stateRef.current.preset = preset;
    stateRef.current.presetTrigger += 1;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!isWebGLAvailable()) {
      setWebglReady(false);
      return;
    }

    const scene = new THREE.Scene();
    const getIsDark = () =>
      document.documentElement.getAttribute("data-theme") !== "light";
    let isDark = getIsDark();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 4.6, 10.6);

    const { renderer, isSoftwareGl, envTexture } = createStudioRenderer(
      container,
      scene,
      { alpha: true, shadows: true, exposure: 1.12 }
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 5.5;
    controls.maxDistance = 19;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.target.set(0, 0.9, 0);

    // Cancel camera preset transitions immediately when user drags manually
    let cameraTransitioning = false;
    let lastPresetTrigger = stateRef.current.presetTrigger;
    controls.addEventListener("start", () => {
      cameraTransitioning = false;
    });

    // Studio 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      isDark ? 0xa5c4ff : 0xffffff,
      isDark ? 0x161b33 : 0xd6c7b2,
      isDark ? 0.95 : 1.25
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe0c8, 1.8);
    keyLight.position.set(6, 11, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    // Ground Stage Platform (beveled circular/rounded deck with subtle grid)
    const stageDeckMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x111833 : 0xe9dfd0,
      roughness: 0.72,
      metalness: 0.18,
    });
    const stageDeck = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 0.24, 5.4),
      stageDeckMat
    );
    stageDeck.position.set(0, -0.14, 0);
    stageDeck.receiveShadow = !isSoftwareGl;
    scene.add(stageDeck);

    const stageGrid = new THREE.GridHelper(
      14,
      18,
      isDark ? 0x3b528c : 0xc6b59b,
      isDark ? 0x1c274d : 0xdccfb9
    );
    stageGrid.position.y = -0.01;
    const gridMaterials = Array.isArray(stageGrid.material)
      ? stageGrid.material
      : [stageGrid.material];
    for (const gm of gridMaterials) {
      gm.transparent = true;
      gm.opacity = 0.45;
      gm.polygonOffset = true;
      gm.polygonOffsetFactor = -1;
      gm.polygonOffsetUnits = -1;
    }
    scene.add(stageGrid);

    // Dynamic groups
    const pillarsGroup = new THREE.Group();
    scene.add(pillarsGroup);

    const arrowGroup = new THREE.Group();
    scene.add(arrowGroup);

    const shadowTex = createRadialShadowTexture();

    // Active range glowing bracket beam on the deck
    const rangeBeamMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.5,
    });
    const rangeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.07, 1.68),
      rangeBeamMat
    );
    rangeBeam.position.set(0, 0.02, 0);
    scene.add(rangeBeam);

    // 3D Spring-Gliding Pointer Arrows (L, M, H)
    const lowPointer = buildPointerArrow3D(renderer, "L", 0x38bdf8, "#0284c7", "#ffffff");
    const midPointer = buildPointerArrow3D(renderer, "M", 0xff6b57, "#ea580c", "#ffffff");
    const highPointer = buildPointerArrow3D(renderer, "H", 0xfbbf24, "#b45309", "#ffffff");
    scene.add(lowPointer, midPointer, highPointer);

    // Found Match Halo Rings around matched pillar
    const foundRingGroup = new THREE.Group();
    const foundRingMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.8,
    });
    const foundRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.045, 14, 48),
      foundRingMat
    );
    foundRing1.rotation.x = Math.PI / 2;
    const foundRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.026, 12, 48),
      foundRingMat
    );
    foundRing2.rotation.x = Math.PI / 2.6;
    foundRingGroup.add(foundRing1, foundRing2);
    foundRingGroup.visible = false;
    scene.add(foundRingGroup);

    // Curved 3D Jump Arrow + Sliding Energy Orb
    let jumpTubeMesh: THREE.Mesh | null = null;
    let jumpHeadMesh: THREE.Mesh | null = null;
    let jumpCurve: THREE.QuadraticBezierCurve3 | null = null;
    const jumpOrbMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.2,
      roughness: 0.1,
      metalness: 0.2,
    });
    const jumpOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), jumpOrbMat);
    jumpOrb.visible = false;
    scene.add(jumpOrb);

    // Crossing Crimson Arrows for Absent (low > high)
    const absentGroup = new THREE.Group();
    const absentMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xbe123c,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.5,
    });
    const makeHorizArrow = (dirX: number, yPos: number) => {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 1.6, 12),
        absentMat
      );
      shaft.rotation.z = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 12), absentMat);
      tip.rotation.z = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
      tip.position.x = dirX * 0.92;
      g.add(shaft, tip);
      g.position.y = yPos;
      return g;
    };
    absentGroup.add(makeHorizArrow(-1, 2.55), makeHorizArrow(1, 2.05));
    absentGroup.visible = false;
    scene.add(absentGroup);

    let pillars: PillarEntry[] = [];
    let rayTargets: THREE.Object3D[] = [];
    let spacing = 1.25;

    const clearJumpArrow = () => {
      if (jumpTubeMesh) {
        arrowGroup.remove(jumpTubeMesh);
        jumpTubeMesh.geometry.dispose();
        (jumpTubeMesh.material as THREE.Material).dispose();
        jumpTubeMesh = null;
      }
      if (jumpHeadMesh) {
        arrowGroup.remove(jumpHeadMesh);
        jumpHeadMesh.geometry.dispose();
        (jumpHeadMesh.material as THREE.Material).dispose();
        jumpHeadMesh = null;
      }
      jumpCurve = null;
      jumpOrb.visible = false;
    };

    const rebuildPillars = () => {
      // Dispose old pillars
      for (const p of pillars) {
        pillarsGroup.remove(p.group);
        p.group.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            const ms = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of ms) {
              (m as THREE.MeshStandardMaterial).map?.dispose();
              m.dispose();
            }
          }
        });
      }
      pillars = [];
      rayTargets = [];

      const arr = stateRef.current.array;
      const n = arr.length;
      if (n === 0) return;

      spacing = n <= 6 ? 1.52 : n <= 9 ? 1.26 : Math.max(0.86, 11.4 / n);
      const blockWidth = spacing * 0.76;
      const minVal = Math.min(...arr);
      const maxVal = Math.max(...arr);
      const valRange = Math.max(1, maxVal - minVal);

      const plinthMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1d294d : 0xd2c4ad,
        roughness: 0.42,
        metalness: 0.65,
      });

      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.42,
      });

      for (let i = 0; i < n; i++) {
        const val = arr[i];
        const norm = (val - minVal) / valRange;
        const baseHeight = 0.95 + norm * 1.35;
        const xPos = (i - (n - 1) / 2) * spacing;

        const group = new THREE.Group();
        group.position.set(xPos, 0, 0);

        // 1. Contact shadow plane (grounded at y = 0.01)
        const shadowPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(blockWidth * 1.45, blockWidth * 1.45),
          shadowMat.clone()
        );
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = 0.015;
        group.add(shadowPlane);

        // 2. Metallic beveled base plinth
        const plinth = new THREE.Mesh(
          new THREE.BoxGeometry(blockWidth * 1.08, 0.14, blockWidth * 1.08),
          plinthMat.clone()
        );
        plinth.position.y = 0.07;
        plinth.castShadow = !isSoftwareGl;
        plinth.receiveShadow = !isSoftwareGl;
        group.add(plinth);

        // 3. Main numbered monolith block with crisp CanvasTexture on front & top
        const sideMat = new THREE.MeshStandardMaterial({
          color: isDark ? 0x1a264b : 0xf4ecdf,
          roughness: 0.42,
          metalness: 0.28,
        });
        const frontTex = createPedestalFaceTexture(renderer, val, i, "normal", isDark);
        const frontMat = new THREE.MeshStandardMaterial({
          map: frontTex,
          roughness: 0.32,
          metalness: 0.14,
        });

        const bodyGeo = new THREE.BoxGeometry(blockWidth, baseHeight, blockWidth);
        const bodyMesh = new THREE.Mesh(bodyGeo, [
          sideMat,
          sideMat,
          frontMat, // top face
          sideMat,
          frontMat, // front face
          sideMat,
        ]);
        bodyMesh.position.y = 0.14 + baseHeight / 2;
        bodyMesh.castShadow = !isSoftwareGl;
        bodyMesh.receiveShadow = !isSoftwareGl;
        bodyMesh.userData.pillarIndex = i;
        group.add(bodyMesh);

        // 4. Luminous top status trim bar
        const capMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.35,
          roughness: 0.2,
          metalness: 0.75,
        });
        const capMesh = new THREE.Mesh(
          new THREE.BoxGeometry(blockWidth * 0.92, 0.07, blockWidth * 0.92),
          capMat
        );
        capMesh.position.y = 0.14 + baseHeight + 0.035;
        group.add(capMesh);

        pillarsGroup.add(group);
        rayTargets.push(bodyMesh);

        pillars.push({
          group,
          bodyMesh,
          capMesh,
          frontMat,
          sideMat,
          capMat,
          baseHeight,
          xPos,
          index: i,
          value: val,
          pulse: 0,
          lastTone: "normal",
        });
      }

      // Fit deck width cleanly to array
      const totalWidth = Math.max(8, n * spacing + 2.4);
      stageDeck.scale.x = totalWidth / 14.5;

      // Update default camera framing distance for array length
      const desiredZ = Math.max(8.5, n * spacing * 0.92 + 3.6);
      camera.position.set(0, 4.3, desiredZ);
      controls.update();

      stateRef.current.dirtyStructure = false;
      stateRef.current.dirtyStep = true;
    };

    const refreshStepVisuals = () => {
      const { low: curLow, high: curHigh, mid: curMid, direction: curDir, previewOnly: isPreview } =
        stateRef.current;
      const n = pillars.length;
      if (n === 0) return;

      const hasRange = !isPreview && curDir !== "absent" && curLow <= curHigh && curLow >= 0 && curHigh < n;
      const hasMid = !isPreview && curMid !== null && curMid >= 0 && curMid < n;

      // Update each pillar's tone texture & cap material
      for (const p of pillars) {
        let tone: TileVisualTone = "normal";
        if (!isPreview) {
          const inRange = hasRange && p.index >= curLow && p.index <= curHigh;
          if (hasMid && p.index === curMid) {
            tone = curDir === "found" ? "found" : "mid";
          } else if (!inRange) {
            tone = "discarded";
          } else if (p.index === curLow || p.index === curHigh) {
            tone = "bound";
          }
        }

        if (p.lastTone !== tone) {
          const oldMap = p.frontMat.map;
          p.frontMat.map = createPedestalFaceTexture(
            renderer,
            p.value,
            p.index,
            tone,
            isDark
          );
          p.frontMat.needsUpdate = true;
          oldMap?.dispose();
          p.lastTone = tone;
        }

        if (tone === "found") {
          p.capMat.color.setHex(0x34d399);
          p.capMat.emissive.setHex(0x10b981);
          p.capMat.emissiveIntensity = 0.85;
          p.sideMat.color.setHex(isDark ? 0x0f3b2e : 0xd1fae5);
        } else if (tone === "mid") {
          p.capMat.color.setHex(0xff6b57);
          p.capMat.emissive.setHex(0xea580c);
          p.capMat.emissiveIntensity = 0.8;
          p.sideMat.color.setHex(isDark ? 0x451e18 : 0xffedd5);
        } else if (tone === "bound") {
          p.capMat.color.setHex(0x38bdf8);
          p.capMat.emissive.setHex(0x0284c7);
          p.capMat.emissiveIntensity = 0.5;
          p.sideMat.color.setHex(isDark ? 0x1b3358 : 0xe0f2fe);
        } else if (tone === "discarded") {
          p.capMat.color.setHex(isDark ? 0x263150 : 0xcbc2b3);
          p.capMat.emissive.setHex(0x000000);
          p.capMat.emissiveIntensity = 0;
          p.sideMat.color.setHex(isDark ? 0x0e1326 : 0xe5ddd0);
        } else {
          p.capMat.color.setHex(isDark ? 0x60a5fa : 0x2b5a8a);
          p.capMat.emissive.setHex(0x1e3a8a);
          p.capMat.emissiveIntensity = 0.22;
          p.sideMat.color.setHex(isDark ? 0x1a264b : 0xf4ecdf);
        }
      }

      // Pointer & Range Beam visibility
      lowPointer.visible = hasRange;
      highPointer.visible = hasRange;
      midPointer.visible = hasMid;
      rangeBeam.visible = hasRange;
      foundRingGroup.visible = !isPreview && curDir === "found" && hasMid;
      absentGroup.visible = !isPreview && curDir === "absent";

      // Rebuild curved 3D jump arrow when going right or left
      clearJumpArrow();
      if (!isPreview && hasMid && (curDir === "go-right" || curDir === "go-left")) {
        const fromPillar = pillars[curMid];
        const destIdx =
          curDir === "go-right"
            ? Math.min(n - 1, curMid + 1)
            : Math.max(0, curMid - 1);
        const toPillar = pillars[destIdx];
        if (fromPillar && toPillar && fromPillar !== toPillar) {
          const startY = fromPillar.baseHeight + 0.55;
          const endY = toPillar.baseHeight + 0.55;
          const peakY = Math.max(startY, endY) + 1.15;
          const startPt = new THREE.Vector3(fromPillar.xPos, startY, 0.32);
          const ctrlPt = new THREE.Vector3(
            (fromPillar.xPos + toPillar.xPos) / 2,
            peakY,
            0.55
          );
          const endPt = new THREE.Vector3(toPillar.xPos, endY, 0.32);

          jumpCurve = new THREE.QuadraticBezierCurve3(startPt, ctrlPt, endPt);
          const arrowColor = curDir === "go-right" ? 0x38bdf8 : 0xfbbf24;
          const tubeMat = new THREE.MeshStandardMaterial({
            color: arrowColor,
            emissive: arrowColor,
            emissiveIntensity: 0.55,
            roughness: 0.2,
            metalness: 0.4,
          });
          jumpTubeMesh = new THREE.Mesh(
            new THREE.TubeGeometry(jumpCurve, 28, 0.055, 10, false),
            tubeMat
          );
          arrowGroup.add(jumpTubeMesh);

          const headMat = tubeMat.clone();
          jumpHeadMesh = new THREE.Mesh(
            new THREE.ConeGeometry(0.15, 0.34, 12),
            headMat
          );
          const tangent = jumpCurve.getTangent(0.98).normalize();
          jumpHeadMesh.position.copy(endPt);
          jumpHeadMesh.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            tangent
          );
          arrowGroup.add(jumpHeadMesh);

          jumpOrbMat.emissive.setHex(arrowColor);
          jumpOrb.visible = true;
        }
      }

      stateRef.current.dirtyStep = false;
    };

    rebuildPillars();
    refreshStepVisuals();

    // Theme observer so 3D deck & pillar faces adapt cleanly between dark & light themes
    const themeObserver = new MutationObserver(() => {
      const nextDark = getIsDark();
      if (nextDark === isDark) return;
      isDark = nextDark;
      stageDeckMat.color.setHex(isDark ? 0x111833 : 0xe9dfd0);
      hemiLight.color.setHex(isDark ? 0xa5c4ff : 0xffffff);
      hemiLight.groundColor.setHex(isDark ? 0x161b33 : 0xd6c7b2);
      hemiLight.intensity = isDark ? 0.95 : 1.25;
      for (const p of pillars) p.lastTone = null;
      stateRef.current.dirtyStep = true;
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    // Interactive Hover & Click Raycasting (throttled for smooth frame pacing)
    const raycaster = new THREE.Raycaster();
    let hoveredIdx = -1;
    let lastRaycastMs = 0;

    const pickPillarAt = (clientX: number, clientY: number): number => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return -1;
      _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(rayTargets, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.pillarIndex;
        return typeof idx === "number" ? idx : -1;
      }
      return -1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycastMs < 40) return;
      lastRaycastMs = now;
      const idx = pickPillarAt(e.clientX, e.clientY);
      if (idx !== hoveredIdx) {
        hoveredIdx = idx;
        renderer.domElement.style.cursor = idx >= 0 ? "pointer" : "grab";
        if (idx >= 0 && pillars[idx]) {
          setHoveredInfo({ index: idx, value: pillars[idx].value });
        } else {
          setHoveredInfo(null);
        }
      }
    };

    const onPointerLeave = () => {
      hoveredIdx = -1;
      setHoveredInfo(null);
      renderer.domElement.style.cursor = "grab";
    };

    const onPointerClick = (e: MouseEvent) => {
      const idx = pickPillarAt(e.clientX, e.clientY);
      if (idx >= 0 && pillars[idx]) {
        pillars[idx].pulse = 1;
      }
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointermove", onPointerMove, { passive: true });
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("click", onPointerClick);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;

      if (stateRef.current.dirtyStructure) {
        rebuildPillars();
      }
      if (stateRef.current.dirtyStep) {
        refreshStepVisuals();
      }

      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Handle smooth camera preset glide
      if (stateRef.current.presetTrigger !== lastPresetTrigger) {
        lastPresetTrigger = stateRef.current.presetTrigger;
        cameraTransitioning = true;
      }
      if (cameraTransitioning) {
        const span = Math.max(8.5, pillars.length * spacing * 0.92 + 3.6);
        if (stateRef.current.preset === "iso") {
          _targetCamPos.set(0, 4.3, span);
          _targetLook.set(0, 0.9, 0);
        } else if (stateRef.current.preset === "front") {
          _targetCamPos.set(0, 2.0, span * 1.05);
          _targetLook.set(0, 1.0, 0);
        } else {
          _targetCamPos.set(0, span * 0.98, 2.6);
          _targetLook.set(0, 0.4, 0);
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.5, dt);
        if (camera.position.distanceTo(_targetCamPos) < 0.04) {
          cameraTransitioning = false;
        }
      }

      const {
        low: curLow,
        high: curHigh,
        mid: curMid,
        direction: curDir,
        previewOnly: isPreview,
      } = stateRef.current;
      const n = pillars.length;
      const hasRange = !isPreview && curDir !== "absent" && curLow <= curHigh && curLow >= 0 && curHigh < n;
      const hasMid = !isPreview && curMid !== null && curMid >= 0 && curMid < n;

      // Animate pedestals (levitation for mid/found, sinking for discarded, hover/click bounce)
      for (const p of pillars) {
        const inRange = isPreview || (hasRange && p.index >= curLow && p.index <= curHigh);
        const isMid = hasMid && p.index === curMid;
        const isHover = p.index === hoveredIdx;
        p.pulse = Math.max(0, p.pulse - dt * 2.8);

        let targetY = 0;
        let targetScale = 1;
        if (isMid) {
          targetY = curDir === "found" ? 0.36 + Math.sin(elapsed * 3.5) * 0.06 : 0.28;
          targetScale = 1.07;
        } else if (!inRange) {
          targetY = -0.26;
          targetScale = 0.88;
        }
        if (isHover) {
          targetY += 0.14;
          targetScale *= 1.04;
        }
        if (p.pulse > 0) {
          targetY += Math.sin(p.pulse * Math.PI) * 0.32;
        }

        p.group.position.y = THREE.MathUtils.damp(p.group.position.y, targetY, 8, dt);
        const s = THREE.MathUtils.damp(p.group.scale.x, targetScale, 8, dt);
        p.group.scale.set(s, s, s);
      }

      // Spring-glide L / M / H 3D pointer arrows
      if (hasRange && pillars[curLow] && pillars[curHigh]) {
        const lowP = pillars[curLow];
        const highP = pillars[curHigh];
        const sameLH = curLow === curHigh;
        const sameLM = hasMid && curLow === curMid;
        const sameHM = hasMid && curHigh === curMid;

        const lowTargetX = lowP.xPos + (sameLM || sameLH ? -0.32 : 0);
        const highTargetX = highP.xPos + (sameHM || sameLH ? 0.32 : 0);

        lowPointer.position.x = THREE.MathUtils.damp(lowPointer.position.x, lowTargetX, 8, dt);
        lowPointer.position.y = THREE.MathUtils.damp(
          lowPointer.position.y,
          lowP.baseHeight + 0.55 + Math.sin(elapsed * 2.4) * 0.05,
          8,
          dt
        );

        highPointer.position.x = THREE.MathUtils.damp(highPointer.position.x, highTargetX, 8, dt);
        highPointer.position.y = THREE.MathUtils.damp(
          highPointer.position.y,
          highP.baseHeight + 0.55 + Math.sin(elapsed * 2.4 + 1.2) * 0.05,
          8,
          dt
        );

        // Smooth shrinking range bracket beam
        const beamCenter = (lowP.xPos + highP.xPos) / 2;
        const beamWidth = Math.max(spacing * 0.9, highP.xPos - lowP.xPos + spacing * 0.92);
        rangeBeam.position.x = THREE.MathUtils.damp(rangeBeam.position.x, beamCenter, 8, dt);
        rangeBeam.scale.x = THREE.MathUtils.damp(rangeBeam.scale.x, beamWidth, 8, dt);
      }

      if (hasMid && pillars[curMid]) {
        const midP = pillars[curMid];
        midPointer.position.x = THREE.MathUtils.damp(midPointer.position.x, midP.xPos, 9, dt);
        midPointer.position.y = THREE.MathUtils.damp(
          midPointer.position.y,
          midP.baseHeight + 0.92 + Math.sin(elapsed * 3.8) * 0.09,
          9,
          dt
        );
        midPointer.rotation.y = Math.sin(elapsed * 1.8) * 0.25;

        if (foundRingGroup.visible) {
          foundRingGroup.position.set(midP.xPos, midP.baseHeight * 0.55 + 0.45, 0);
          foundRing1.rotation.z = elapsed * 1.4;
          foundRing2.rotation.z = -elapsed * 1.9;
        }
      }

      // Slide luminous pulse orb continuously along the curved 3D jump arrow
      if (jumpCurve && jumpOrb.visible) {
        const u = (elapsed * 0.72) % 1;
        jumpCurve.getPoint(u, _orbPos);
        jumpOrb.position.copy(_orbPos);
        const pulseScale = 0.85 + Math.sin(u * Math.PI) * 0.45;
        jumpOrb.scale.setScalar(pulseScale);
      }

      if (absentGroup.visible) {
        absentGroup.position.y = Math.sin(elapsed * 2.5) * 0.08;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("click", onPointerClick);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      clearJumpArrow();
      shadowTex.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      disposeSceneResources(scene, renderer, envTexture);
    };
  }, []);

  if (!webglReady) {
    return null;
  }

  return (
    <div className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/75 overflow-hidden">
      {/* Dedicated isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        className={`w-full ${heightClassName}`}
        aria-label="Interactive 3D Binary Search stage — drag to orbit, scroll to zoom"
      />

      {/* Compact Top-Right Camera Preset Bar (zero viewport obstruction) */}
      <div className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 p-0.5 text-[10px] font-mono">
        {(
          [
            { id: "iso", label: "3D Iso" },
            { id: "front", label: "Front" },
            { id: "top", label: "Top" },
          ] as const
        ).map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => applyCameraPreset(cam.id)}
            className={`rounded-md px-2 py-1 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activePreset === cam.id
                ? "bg-[var(--accent-cyan)] text-[#041824]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {cam.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => applyCameraPreset("iso")}
          aria-label="Reset 3D camera"
          title="Reset camera"
          className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>

      {/* Subtle Bottom Helper & Raycast Hover Readout */}
      <div className="pointer-events-none absolute inset-x-2.5 bottom-2 z-10 flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)]">
        <span className="rounded-md bg-[var(--bg-card)]/85 px-2 py-0.5 border border-[var(--border-subtle)]">
          Drag to orbit · Scroll to zoom
        </span>
        {hoveredInfo && (
          <span className="rounded-md bg-[var(--bg-card)]/92 px-2 py-0.5 border border-[var(--accent-cyan)]/50 text-[var(--accent-cyan)] font-semibold tabular-nums">
            array[{hoveredInfo.index}] = {hoveredInfo.value}
          </span>
        )}
      </div>
    </div>
  );
}
