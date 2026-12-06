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
 * Builds a composite sculpted 3D Rotom character using a glossy round orb body,
 * beveled ExtrudeGeometry plasma lightning crown/arms/tail, translucent aura shell,
 * expressive outlined eyes, smiling mouth, and dual orbiting holographic rings.
 */
function buildRotomModel(auraHex: string, variant: "plasma" | "dex") {
  const root = new THREE.Group();
  const auraColor = new THREE.Color(auraHex);
  const ink = new THREE.MeshStandardMaterial({ color: 0x1a0d09, roughness: 0.5 });

  // 1. Glossy orange-red round body (the signature Rotom orb)
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: variant === "dex" ? 0xea4824 : 0xf25c19,
    roughness: 0.28,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.74, 40, 32), coreMat);
  body.scale.set(1.08, 0.98, 0.98);
  root.add(body);

  // 2. Translucent plasma aura shell
  const auraMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.7,
    roughness: 0.2,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const aura = new THREE.Mesh(new THREE.SphereGeometry(0.74, 28, 24), auraMat);
  aura.scale.set(1.3, 1.2, 1.2);
  aura.renderOrder = 2;
  root.add(aura);

  // 3. Lightning-bolt crown, arms and tail (yellow plasma bolts)
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: auraColor,
    emissiveIntensity: 0.5,
    roughness: 0.25,
    metalness: 0.2,
  });
  const extrude = (pts: [number, number][], depth = 0.12) => {
    const sh = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const armGeo = extrude([[0, 0.1], [0.5, 0.3], [0.36, 0.04], [0.92, 0.12], [0.44, -0.3], [0.52, -0.06], [0, -0.12]]);
  const rightArm = new THREE.Mesh(armGeo, boltMat);
  rightArm.position.set(0.7, -0.05, 0);
  const leftArm = new THREE.Mesh(armGeo, boltMat);
  leftArm.scale.x = -1;
  leftArm.position.set(-0.7, -0.05, 0);
  root.add(rightArm, leftArm);

  const crown = new THREE.Mesh(
    extrude([[-0.2, 0], [0.2, 0], [0.06, 0.3], [0.24, 0.3], [-0.04, 0.78], [-0.02, 0.42], [-0.22, 0.42]], 0.14),
    boltMat
  );
  crown.position.set(0, 0.62, 0);
  root.add(crown);

  const tail = new THREE.Mesh(
    extrude([[-0.14, 0.1], [0.16, 0.1], [0.05, -0.14], [0.22, -0.14], [-0.12, -0.6], [-0.04, -0.22], [-0.22, -0.22]], 0.12),
    boltMat
  );
  tail.position.set(0, -0.98, 0);
  root.add(tail);

  // 4. Big outlined eyes with black pupils and highlights
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.2 });
  const eyeGeo = new THREE.SphereGeometry(0.17, 24, 20);
  for (const sx of [-1, 1]) {
    const outline = new THREE.Mesh(eyeGeo, ink);
    outline.scale.set(0.98, 1.38, 0.5);
    outline.position.set(sx * 0.27, 0.1, 0.63);
    const eye = new THREE.Mesh(eyeGeo, white);
    eye.scale.set(0.84, 1.22, 0.5);
    eye.position.set(sx * 0.27, 0.1, 0.665);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), ink);
    pupil.scale.set(0.9, 1.3, 0.5);
    pupil.position.set(sx * 0.27, 0.08, 0.755);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), white);
    glint.position.set(sx * 0.27 - 0.025, 0.14, 0.8);
    root.add(outline, eye, pupil, glint);
  }

  // 5. Open smiling mouth with tongue
  const mouth = new THREE.Mesh(
    new THREE.CircleGeometry(0.2, 28, Math.PI, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x1a0d09, side: THREE.DoubleSide })
  );
  mouth.scale.set(1, 1.1, 1);
  mouth.position.set(0, -0.2, 0.7);
  root.add(mouth);
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.4 })
  );
  tongue.scale.set(1.3, 0.7, 0.4);
  tongue.position.set(0, -0.34, 0.715);
  root.add(tongue);

  // 6. Soft orbit rings (kept subtle; animated by the render loop)
  const ringMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.7,
    transparent: true,
    opacity: 0.6,
  });
  const orbitRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.018, 10, 56), ringMat);
  orbitRing1.rotation.set(1.12, 0.2, 0);
  const orbitRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.014, 10, 56), ringMat);
  orbitRing2.rotation.set(0.95, -0.45, 0.4);
  root.add(orbitRing1, orbitRing2);

  return { root, auraMat, boltMat, ringMat, coreMat, leftArm, rightArm, orbitRing1, orbitRing2 };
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
