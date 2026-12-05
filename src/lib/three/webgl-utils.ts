"use client";

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL (SwiftShader, llvmpipe, WARP) from the GPU renderer string
 * so rendering cost (pixel ratio, AA, shadows, frame pacing) scales cleanly without
 * changing scene content or layout.
 */
export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === "undefined") return true;

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      gpu
    );
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export interface StudioRendererBundle {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  envTexture: THREE.Texture;
}

/**
 * Creates a calibrated Three.js PBR renderer with ACES Filmic tone mapping,
 * SRGBColorSpace output, and procedural RoomEnvironment IBL reflections.
 */
export function createStudioRenderer(
  container: HTMLElement,
  scene: THREE.Scene,
  options: { alpha?: boolean; shadows?: boolean; exposure?: number } = {}
): StudioRendererBundle {
  const isSoftwareGl = detectSoftwareGl();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: options.alpha ?? false,
    powerPreference: "high-performance",
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.exposure ?? 1.1;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );

  const enableShadows = (options.shadows ?? true) && !isSoftwareGl;
  renderer.shadowMap.enabled = enableShadows;
  if (enableShadows) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);
  renderer.setSize(width, height, false);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  container.appendChild(renderer.domElement);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
  scene.environment = envTexture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  return { renderer, isSoftwareGl, envTexture };
}

/**
 * Software-WebGL-safe frame pacing using WebGL2 fenceSync + 80ms cooldown so
 * headless/software renderers never starve main-thread layout or input.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimerId: (id: number) => void
): void {
  const gl = renderer.getContext();
  if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        setTimerId(window.setTimeout(poll, 6));
      } else {
        if (sync) gl.deleteSync(sync);
        setTimerId(window.setTimeout(cb, 80));
      }
    };
    setTimerId(window.setTimeout(poll, 6));
    return;
  }
  setTimerId(window.setTimeout(cb, 85));
}

export type TileVisualTone = "normal" | "mid" | "found" | "bound" | "discarded";

/**
 * Generates a razor-sharp procedural CanvasTexture for 3D array pedestals
 * displaying the value, zero-based index, and directional state label.
 */
export function createPedestalFaceTexture(
  renderer: THREE.WebGLRenderer,
  value: number,
  index: number,
  tone: TileVisualTone,
  isDark: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bgMap: Record<TileVisualTone, string> = isDark
      ? {
          normal: "#182244",
          bound: "#162c4e",
          mid: "#451e18",
          found: "#0f372b",
          discarded: "#0d1226",
        }
      : {
          normal: "#fffbf3",
          bound: "#edf5ff",
          mid: "#fff0eb",
          found: "#e7faf3",
          discarded: "#ede6da",
        };

    const borderMap: Record<TileVisualTone, string> = isDark
      ? {
          normal: "#495d94",
          bound: "#7bb2ff",
          mid: "#ff725c",
          found: "#34d399",
          discarded: "#263052",
        }
      : {
          normal: "#cdbda3",
          bound: "#2b5a8a",
          mid: "#d9432b",
          found: "#047857",
          discarded: "#d7ccb9",
        };

    const textMap: Record<TileVisualTone, string> = isDark
      ? {
          normal: "#f8fafc",
          bound: "#e0f2fe",
          mid: "#ffd7ce",
          found: "#a7f3d0",
          discarded: "#64748b",
        }
      : {
          normal: "#0f172a",
          bound: "#1e3a5f",
          mid: "#b8331e",
          found: "#065f46",
          discarded: "#94a3b8",
        };

    ctx.fillStyle = bgMap[tone];
    ctx.fillRect(0, 0, 256, 256);

    // Subtle Japanese grid lines
    ctx.strokeStyle = isDark
      ? "rgba(148, 163, 184, 0.08)"
      : "rgba(15, 23, 42, 0.06)";
    ctx.lineWidth = 2;
    for (let g = 32; g < 256; g += 32) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(256, g);
      ctx.stroke();
    }

    // Crisp inner rim border
    ctx.strokeStyle = borderMap[tone];
    ctx.lineWidth = tone === "mid" || tone === "found" ? 12 : 7;
    ctx.strokeRect(10, 10, 236, 236);

    // Index badge top-center
    ctx.fillStyle = isDark ? "#94a3b8" : "#64748b";
    ctx.font = "600 34px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`[${index}]`, 128, 56);

    // Large numeric value center
    ctx.fillStyle = textMap[tone];
    const valueStr = String(value);
    const fontSize = valueStr.length >= 4 ? 70 : valueStr.length === 3 ? 84 : 98;
    ctx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(valueStr, 128, 146);

    // Strikethrough line if discarded
    if (tone === "discarded") {
      ctx.strokeStyle = isDark
        ? "rgba(255, 107, 87, 0.55)"
        : "rgba(217, 67, 43, 0.45)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(48, 184);
      ctx.lineTo(208, 108);
      ctx.stroke();
    }

    // State caption at bottom
    const statusLabel =
      tone === "found"
        ? "MATCH"
        : tone === "mid"
        ? "MID"
        : tone === "bound"
        ? "BOUND"
        : tone === "discarded"
        ? "SKIP"
        : "IN RANGE";
    ctx.fillStyle = borderMap[tone];
    ctx.font = "700 24px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(statusLabel, 128, 218);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a crisp floating pointer label texture ("L", "M", "H") for 3D arrows.
 */
export function createPointerBadgeTexture(
  renderer: THREE.WebGLRenderer,
  label: string,
  bgHex: string,
  textHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 160, 80);
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.roundRect(8, 8, 144, 64, 18);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = textHex;
    ctx.font = "800 34px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 80, 42);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a soft radial contact-shadow texture for grounding 3D objects cleanly.
 */
export function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.55)");
    grad.addColorStop(0.55, "rgba(0, 0, 0, 0.22)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Recursively disposes geometries, materials, and textures attached to a Three.js scene.
 */
export function disposeSceneResources(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  envTexture?: THREE.Texture | null
): void {
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh || obj instanceof THREE.Line) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        const m = mat as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.normalMap?.dispose();
        m.roughnessMap?.dispose();
        m.emissiveMap?.dispose();
        mat.dispose();
      }
    } else if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
  envTexture?.dispose();
  renderer.dispose();
}
