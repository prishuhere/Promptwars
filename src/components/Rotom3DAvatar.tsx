"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  createStudioRenderer,
  disposeSceneResources,
  isWebGLAvailable,
  scheduleAfterDraw,
} from "@/lib/three/webgl-utils";

export interface Rotom3DAvatarProps {
  auraColor: string;
  excited: boolean;
  isScanning: boolean;
  isMastered: boolean;
  variant: "plasma" | "dex";
  fallback?: React.ReactNode;
}

/**
 * Builds a composite 11-part sculpted 3D Rotom character using LatheGeometry,
 * beveled ExtrudeGeometry plasma lightning arms, translucent electric aura shell,
 * 3D expressive eyes, and dual orbiting holographic rings.
 */
function buildRotomModel(auraHex: string, variant: "plasma" | "dex") {
  const root = new THREE.Group();
  const auraColor = new THREE.Color(auraHex);

  // 1. Primary sculpted plasma teardrop core (LatheGeometry)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.78),
    new THREE.Vector2(0.28, -0.7),
    new THREE.Vector2(0.56, -0.45),
    new THREE.Vector2(0.68, -0.08),
    new THREE.Vector2(0.62, 0.34),
    new THREE.Vector2(0.38, 0.68),
    new THREE.Vector2(0.14, 0.96),
    new THREE.Vector2(0.0, 1.32),
  ];
  const coreGeo = new THREE.LatheGeometry(profile, 28);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: variant === "dex" ? 0xea4824 : 0xf25c19,
    roughness: 0.22,
    metalness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  root.add(coreMesh);

  // 2. Translucent glowing electric aura shell
  const auraGeo = new THREE.LatheGeometry(
    profile.map((p) => new THREE.Vector2(p.x * 1.19, p.y * 1.13)),
    24
  );
  const auraMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.renderOrder = 2;
  root.add(auraMesh);

  // 3. Lower tail orb
  const tailOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), coreMat);
  tailOrb.position.set(0, -0.92, 0);
  root.add(tailOrb);

  // 4 & 5. Sculpted 3D lightning-bolt plasma arms (ExtrudeGeometry with bevels)
  const boltShape = new THREE.Shape();
  boltShape.moveTo(0, 0.08);
  boltShape.lineTo(0.45, 0.24);
  boltShape.lineTo(0.32, 0.04);
  boltShape.lineTo(0.84, 0.12);
  boltShape.lineTo(0.42, -0.22);
  boltShape.lineTo(0.5, -0.05);
  boltShape.lineTo(0, -0.14);
  boltShape.closePath();

  const boltGeo = new THREE.ExtrudeGeometry(boltShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  boltGeo.translate(0, 0, -0.045);

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xe8fcff,
    emissive: auraColor,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.35,
  });

  const rightArm = new THREE.Mesh(boltGeo, boltMat);
  rightArm.position.set(0.56, -0.02, 0);
  const leftArm = new THREE.Mesh(boltGeo, boltMat);
  leftArm.scale.x = -1;
  leftArm.position.set(-0.56, -0.02, 0);
  root.add(rightArm, leftArm);

  // 6-9. Expressive 3D Eyes + Pupils
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.1,
  });

  const eyeGeo = new THREE.SphereGeometry(0.16, 16, 16);
  const leftEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
  leftEye.scale.set(0.82, 1.15, 0.45);
  leftEye.position.set(-0.23, 0.08, 0.61);

  const rightEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
  rightEye.scale.set(0.82, 1.15, 0.45);
  rightEye.position.set(0.23, 0.08, 0.61);

  const pupilGeo = new THREE.SphereGeometry(0.075, 14, 14);
  const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
  leftPupil.position.set(-0.23, 0.08, 0.67);

  const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
  rightPupil.position.set(0.23, 0.08, 0.67);

  root.add(leftEye, rightEye, leftPupil, rightPupil);

  // 10 & 11. Dual Holographic Orbital Rings (gives Dex/Plasma high-craft depth)
  const ringMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.7,
    roughness: 0.2,
    metalness: 0.85,
  });
  const orbitRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.028, 12, 48),
    ringMat
  );
  orbitRing1.rotation.set(1.12, 0.2, 0);

  const orbitRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.26, 0.02, 10, 48),
    ringMat
  );
  orbitRing2.rotation.set(0.95, -0.45, 0.4);
  root.add(orbitRing1, orbitRing2);

  return {
    root,
    auraMat,
    boltMat,
    ringMat,
    coreMat,
    leftArm,
    rightArm,
    orbitRing1,
    orbitRing2,
  };
}

/**
 * Interactive 3D Three.js Rotom Companion Avatar that follows your cursor in 3D,
 * shifts plasma aura colors by tutoring mood, and spins smoothly on interaction.
 */
export function Rotom3DAvatar({
  auraColor,
  excited,
  isScanning,
  isMastered,
  variant,
  fallback = null,
}: Rotom3DAvatarProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [ok, setOk] = useState(true);

  const liveRef = useRef({ auraColor, excited, isScanning, isMastered, variant });
  useEffect(() => {
    liveRef.current = { auraColor, excited, isScanning, isMastered, variant };
  }, [auraColor, excited, isScanning, isMastered, variant]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    if (!isWebGLAvailable()) {
      setOk(false);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(0, 0.15, 4.35);

    const { renderer, isSoftwareGl, envTexture } = createStudioRenderer(
      container,
      scene,
      { alpha: true, shadows: false, exposure: 1.15 }
    );

    const hemi = new THREE.HemisphereLight(0xc7e2ff, 0x1e293b, 1.0);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe7d1, 1.7);
    key.position.set(3, 4, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    const model = buildRotomModel(liveRef.current.auraColor, liveRef.current.variant);
    scene.add(model.root);

    let targetRotY = 0;
    let targetRotX = 0;
    let excitedSpin = 0;
    let wasExcited = false;
    const nextColor = new THREE.Color(liveRef.current.auraColor);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = THREE.MathUtils.clamp((e.clientX - cx) / 280, -1, 1);
      const dy = THREE.MathUtils.clamp((e.clientY - cy) / 280, -1, 1);
      targetRotY = dx * 0.62;
      targetRotX = dy * 0.34;
    };

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const {
        auraColor: curAura,
        excited: curExcited,
        isScanning: curScan,
        isMastered: curMastered,
        variant: curVar,
      } = liveRef.current;

      if (curExcited && !wasExcited) {
        excitedSpin = Math.PI * 2;
      }
      wasExcited = curExcited;

      if (excitedSpin > 0.01) {
        excitedSpin = THREE.MathUtils.damp(excitedSpin, 0, 5.5, dt);
      } else {
        excitedSpin = 0;
      }

      // Smoothly tint plasma aura & lightning bolts to match active tutor mood
      nextColor.set(curAura);
      model.auraMat.color.lerp(nextColor, Math.min(1, dt * 6));
      model.auraMat.emissive.lerp(nextColor, Math.min(1, dt * 6));
      model.boltMat.emissive.lerp(nextColor, Math.min(1, dt * 6));
      model.ringMat.color.lerp(nextColor, Math.min(1, dt * 6));
      model.ringMat.emissive.lerp(nextColor, Math.min(1, dt * 6));
      model.coreMat.color.setHex(curVar === "dex" ? 0xea4824 : 0xf25c19);

      // Levitation + cursor-tracking orientation + spin burst
      const bobSpeed = curScan ? 5.2 : curMastered ? 4.0 : 2.4;
      model.root.position.y = Math.sin(elapsed * bobSpeed) * 0.12;
      model.root.rotation.y =
        THREE.MathUtils.damp(model.root.rotation.y, targetRotY, 6, dt) + excitedSpin;
      model.root.rotation.x = THREE.MathUtils.damp(
        model.root.rotation.x,
        targetRotX,
        6,
        dt
      );

      // Animated flapping plasma lightning arms
      const armWave = Math.sin(elapsed * (curScan ? 8 : 3.5)) * 0.14;
      model.rightArm.rotation.z = armWave;
      model.leftArm.rotation.z = -armWave;

      // Orbiting rings
      const spinMult = curScan ? 2.6 : 1.0;
      model.orbitRing1.rotation.z = elapsed * 1.15 * spinMult;
      model.orbitRing2.rotation.z = -elapsed * 0.85 * spinMult;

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
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      disposeSceneResources(scene, renderer, envTexture);
    };
  }, []);

  if (!ok) return <>{fallback}</>;

  return <div ref={mountRef} className="h-full w-full pointer-events-none" aria-hidden="true" />;
}
