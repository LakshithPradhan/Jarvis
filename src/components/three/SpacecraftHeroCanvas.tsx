import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MissionId, WakeWordState } from '../../types/jarvis';

interface SpacecraftHeroCanvasProps {
  wakeWordState: WakeWordState;
  servoAngle: number;
  leds: [boolean, boolean, boolean, boolean, boolean];
  activeMissionId: MissionId;
  reducedMotion: boolean;
  onHoverChange: (hovered: boolean) => void;
  onInteractBurst?: () => void;
}

// Reusable scratch vectors outside animation loop (zero GC)
const _mouse = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSolarCellTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d1b2a';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle photovoltaic sheen gradient
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, 'rgba(34, 90, 140, 0.35)');
    grad.addColorStop(0.5, 'rgba(18, 46, 78, 0.25)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Cell grid
    ctx.strokeStyle = 'rgba(165, 216, 255, 0.38)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Fine silver busbars
    ctx.strokeStyle = 'rgba(226, 240, 255, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 16; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGoldFoilTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c99b3b';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        const v = 165 + ((x * 13 + y * 29) % 55);
        ctx.fillStyle = `rgb(${v}, ${Math.floor(v * 0.77)}, ${Math.floor(v * 0.25)})`;
        ctx.fillRect(x, y, 15, 15);
      }
    }
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.25)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createEarthTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const ocean = ctx.createLinearGradient(0, 0, 512, 256);
    ocean.addColorStop(0, '#1e3545');
    ocean.addColorStop(0.5, '#2b4a58');
    ocean.addColorStop(1, '#1a2d3a');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle muted landmasses harmonized with sage hero
    ctx.fillStyle = 'rgba(138, 165, 146, 0.48)';
    const patches = [
      [110, 85, 68, 34],
      [195, 110, 52, 42],
      [295, 75, 86, 46],
      [355, 145, 55, 32],
      [75, 155, 42, 26],
      [425, 95, 48, 30],
    ];
    for (const [cx, cy, rx, ry] of patches) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft atmospheric cloud wisps
    ctx.fillStyle = 'rgba(240, 248, 245, 0.22)';
    for (let i = 0; i < 18; i++) {
      const cx = (i * 59) % 512;
      const cy = 28 + ((i * 37) % 200);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 8, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createEllipticalShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(12, 22, 16, 0.42)');
    grad.addColorStop(0.55, 'rgba(22, 36, 28, 0.16)');
    grad.addColorStop(1, 'rgba(22, 36, 28, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SpacecraftHeroCanvas: React.FC<SpacecraftHeroCanvasProps> = ({
  wakeWordState,
  servoAngle,
  leds,
  activeMissionId,
  reducedMotion,
  onHoverChange,
  onInteractBurst,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Live props synced into animation loop via refs so WebGL scene never tears down on state changes
  const propsRef = useRef({
    wakeWordState,
    servoAngle,
    leds,
    activeMissionId,
    reducedMotion,
    onHoverChange,
    onInteractBurst,
  });
  propsRef.current = {
    wakeWordState,
    servoAngle,
    leds,
    activeMissionId,
    reducedMotion,
    onHoverChange,
    onInteractBurst,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);
    camera.position.set(0, 0.72, 7.35);
    camera.lookAt(0, -0.05, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio environment map for crisp metallic & glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Lighting rig: warm key + cool sky/ground fill + subtle cyan & white rim highlights
    const hemiLight = new THREE.HemisphereLight(0xdff5ff, 0x3f4f43, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7e8, 2.35);
    keyLight.position.set(4.5, 6.2, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const cyanRimLight = new THREE.DirectionalLight(0x74f0ff, 1.35);
    cyanRimLight.position.set(-5.2, 2.2, -3.5);
    scene.add(cyanRimLight);

    const whiteBackRim = new THREE.PointLight(0xffffff, 2.1, 18, 2);
    whiteBackRim.position.set(1.5, -1.6, -4.2);
    scene.add(whiteBackRim);

    // Track disposable resources
    const disposables: Array<{ dispose: () => void }> = [envTexture];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // === SPACE ENVIRONMENT BACKDROP ===
    const envGroup = new THREE.Group();
    scene.add(envGroup);

    // 1. Softly visible Earth in lower-right orbital distance
    const earthTex = track(createEarthTexture(maxAnisotropy));
    const earthGeo = track(new THREE.SphereGeometry(2.65, 48, 36));
    const earthMat = track(
      new THREE.MeshStandardMaterial({
        map: earthTex,
        roughness: 0.78,
        metalness: 0.06,
        transparent: true,
        opacity: 0.44,
      }),
    );
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.position.set(3.2, -2.55, -8.5);
    envGroup.add(earthMesh);

    // Earth atmospheric glow shell
    const atmosGeo = track(new THREE.SphereGeometry(2.77, 40, 32));
    const atmosMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xa7f3d0,
        transparent: true,
        opacity: 0.14,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    atmosMesh.position.copy(earthMesh.position);
    envGroup.add(atmosMesh);

    // 2. Orbital rings & faint orbital paths
    const orbitalRingGeo1 = track(new THREE.TorusGeometry(3.25, 0.008, 12, 120));
    const orbitalRingMat1 = track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.22,
      }),
    );
    const orbitalRing1 = new THREE.Mesh(orbitalRingGeo1, orbitalRingMat1);
    orbitalRing1.rotation.set(Math.PI * 0.42, -0.22, 0.15);
    orbitalRing1.position.set(0, -0.1, -0.4);
    envGroup.add(orbitalRing1);

    const orbitalRingGeo2 = track(new THREE.TorusGeometry(4.15, 0.006, 10, 140));
    const orbitalRingMat2 = track(
      new THREE.MeshBasicMaterial({
        color: 0xdcff3c,
        transparent: true,
        opacity: 0.14,
      }),
    );
    const orbitalRing2 = new THREE.Mesh(orbitalRingGeo2, orbitalRingMat2);
    orbitalRing2.rotation.set(Math.PI * 0.46, 0.28, -0.1);
    orbitalRing2.position.set(0, -0.1, -0.8);
    envGroup.add(orbitalRing2);

    // 3. Instanced tiny stars
    const starCount = 110;
    const starGeo = track(new THREE.OctahedronGeometry(0.022, 0));
    const starMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const starField = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const theta = (i * 137.5 * Math.PI) / 180;
      const radius = 3.6 + (i % 9) * 0.68;
      const y = (((i * 29) % 100) / 100 - 0.5) * 6.4;
      dummy.position.set(Math.cos(theta) * radius, y, -3.5 - (i % 7) * 1.1);
      const s = 0.5 + (i % 5) * 0.28;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      starField.setMatrixAt(i, dummy.matrix);
    }
    starField.instanceMatrix.needsUpdate = true;
    starField.computeBoundingSphere();
    envGroup.add(starField);

    // === CENTRAL FLOATING 3D SPACECRAFT (14-part composite hierarchy) ===
    const spacecraftRoot = new THREE.Group();
    spacecraftRoot.position.y = propsRef.current.reducedMotion ? 0.05 : -2.6;
    scene.add(spacecraftRoot);

    const spacecraftSpinGroup = new THREE.Group();
    spacecraftSpinGroup.rotation.set(0.24, -0.52, 0.08);
    spacecraftRoot.add(spacecraftSpinGroup);

    // Materials
    const brushedTitaniumMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd9e1dc,
        metalness: 0.88,
        roughness: 0.24,
        anisotropy: 0.75,
        clearcoat: 0.35,
      }),
    );

    const darkCarbonMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2522,
        metalness: 0.45,
        roughness: 0.62,
      }),
    );

    const goldFoilTex = track(createGoldFoilTexture(maxAnisotropy));
    const goldFoilMat = track(
      new THREE.MeshStandardMaterial({
        map: goldFoilTex,
        color: 0xf6cf65,
        metalness: 0.92,
        roughness: 0.28,
      }),
    );

    const solarTex = track(createSolarCellTexture(maxAnisotropy));
    const solarPanelMat = track(
      new THREE.MeshPhysicalMaterial({
        map: solarTex,
        color: 0xffffff,
        metalness: 0.55,
        roughness: 0.18,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      }),
    );

    const opticalGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x8ef5ff,
        metalness: 0.08,
        roughness: 0.06,
        transmission: isSoftwareGl ? 0 : 0.88,
        transparent: true,
        opacity: isSoftwareGl ? 0.52 : 1,
        ior: 1.55,
        thickness: 0.5,
        clearcoat: 1,
      }),
    );

    const cyanEmissiveMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x6ef4ff,
        emissive: 0x3de8ff,
        emissiveIntensity: 1.6,
        roughness: 0.2,
        metalness: 0.1,
      }),
    );

    const limeBeaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xdcff3c,
        emissive: 0xdcff3c,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );

    // Part 1: Octagonal main spacecraft hull
    const mainBusGeo = track(new THREE.CylinderGeometry(0.68, 0.74, 1.35, 8));
    const mainBus = new THREE.Mesh(mainBusGeo, brushedTitaniumMat);
    mainBus.castShadow = !isSoftwareGl;
    mainBus.receiveShadow = !isSoftwareGl;
    spacecraftSpinGroup.add(mainBus);

    // Part 2: Gold MLI thermal foil mid-belt
    const foilBeltGeo = track(new THREE.CylinderGeometry(0.73, 0.73, 0.52, 8));
    const foilBelt = new THREE.Mesh(foilBeltGeo, goldFoilMat);
    foilBelt.position.y = -0.08;
    spacecraftSpinGroup.add(foilBelt);

    // Part 3: Upper chamfered avionics collar
    const upperCollarGeo = track(new THREE.CylinderGeometry(0.48, 0.68, 0.34, 8));
    const upperCollar = new THREE.Mesh(upperCollarGeo, darkCarbonMat);
    upperCollar.position.y = 0.84;
    spacecraftSpinGroup.add(upperCollar);

    // Part 4: Optical AI sensor dome + sapphire lens visor
    const domeCapGeo = track(new THREE.CylinderGeometry(0.32, 0.44, 0.22, 16));
    const domeCap = new THREE.Mesh(domeCapGeo, brushedTitaniumMat);
    domeCap.position.y = 1.1;
    spacecraftSpinGroup.add(domeCap);

    const opticGlassGeo = track(new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const opticGlass = new THREE.Mesh(opticGlassGeo, opticalGlassMat);
    opticGlass.position.y = 1.19;
    opticGlass.renderOrder = 2;
    spacecraftSpinGroup.add(opticGlass);

    // Inner glowing optical core inside visor
    const opticCoreGeo = track(new THREE.SphereGeometry(0.11, 16, 12));
    const opticCore = new THREE.Mesh(opticCoreGeo, cyanEmissiveMat);
    opticCore.position.y = 1.18;
    spacecraftSpinGroup.add(opticCore);

    // Part 5: Articulated High-Gain Parabolic Dish Assembly (tracks SG90 servo angle!)
    const dishPivot = new THREE.Group();
    dishPivot.position.set(0, 0.46, 0.72);
    spacecraftSpinGroup.add(dishPivot);

    const dishPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.18, 0.04),
      new THREE.Vector2(0.36, 0.13),
      new THREE.Vector2(0.48, 0.25),
    ];
    const dishGeo = track(new THREE.LatheGeometry(dishPoints, 28));
    const dishMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xeaf0ec,
        metalness: 0.75,
        roughness: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    const dishMesh = new THREE.Mesh(dishGeo, dishMat);
    dishMesh.rotation.x = Math.PI * 0.48;
    dishMesh.castShadow = !isSoftwareGl;
    dishPivot.add(dishMesh);

    const feedHornGeo = track(new THREE.CylinderGeometry(0.03, 0.045, 0.28, 12));
    const feedHorn = new THREE.Mesh(feedHornGeo, darkCarbonMat);
    feedHorn.rotation.x = Math.PI * 0.48;
    feedHorn.position.z = 0.22;
    dishPivot.add(feedHorn);

    const feedTipGeo = track(new THREE.SphereGeometry(0.042, 12, 10));
    const feedTip = new THREE.Mesh(feedTipGeo, limeBeaconMat);
    feedTip.position.z = 0.36;
    dishPivot.add(feedTip);

    // Part 6 & 7: Port & Starboard Articulated Solar Array Wings
    const wingGeo = track(new THREE.BoxGeometry(1.92, 0.036, 0.74));
    const wingFrameGeo = track(new THREE.BoxGeometry(1.98, 0.028, 0.79));
    const boomGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 10));

    [-1, 1].forEach((side) => {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(side * 1.66, 0.04, 0);
      wingGroup.rotation.x = 0.28;

      const boom = new THREE.Mesh(boomGeo, brushedTitaniumMat);
      boom.rotation.z = Math.PI / 2;
      boom.position.x = -side * 0.85;
      wingGroup.add(boom);

      const frame = new THREE.Mesh(wingFrameGeo, darkCarbonMat);
      wingGroup.add(frame);

      const panel = new THREE.Mesh(wingGeo, solarPanelMat);
      panel.position.y = 0.008;
      panel.castShadow = !isSoftwareGl;
      panel.receiveShadow = !isSoftwareGl;
      wingGroup.add(panel);

      spacecraftSpinGroup.add(wingGroup);
    });

    // Part 8: Aft Propulsion Skirt & Ion Thruster Nozzle
    const aftSkirtGeo = track(new THREE.CylinderGeometry(0.66, 0.46, 0.32, 8));
    const aftSkirt = new THREE.Mesh(aftSkirtGeo, darkCarbonMat);
    aftSkirt.position.y = -0.82;
    spacecraftSpinGroup.add(aftSkirt);

    const nozzlePoints = [
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.24, -0.14),
      new THREE.Vector2(0.34, -0.34),
      new THREE.Vector2(0.32, -0.36),
    ];
    const nozzleGeo = track(new THREE.LatheGeometry(nozzlePoints, 24));
    const nozzle = new THREE.Mesh(nozzleGeo, brushedTitaniumMat);
    nozzle.position.y = -0.96;
    spacecraftSpinGroup.add(nozzle);

    const plasmaRingGeo = track(new THREE.TorusGeometry(0.22, 0.03, 12, 28));
    const plasmaRing = new THREE.Mesh(plasmaRingGeo, cyanEmissiveMat);
    plasmaRing.rotation.x = Math.PI / 2;
    plasmaRing.position.y = -1.24;
    spacecraftSpinGroup.add(plasmaRing);

    // Part 9: 4x Reaction Control Thruster Pods + Navigation LED Beacons
    const rcsGeo = track(new THREE.BoxGeometry(0.14, 0.16, 0.14));
    const ledGeo = track(new THREE.SphereGeometry(0.036, 10, 10));
    const ledMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xdcff3c,
        emissive: 0xdcff3c,
        emissiveIntensity: 1.5,
      }),
    );

    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const rcs = new THREE.Mesh(rcsGeo, darkCarbonMat);
      rcs.position.set(Math.cos(angle) * 0.72, 0.46, Math.sin(angle) * 0.72);
      rcs.rotation.y = -angle;
      spacecraftSpinGroup.add(rcs);

      const beacon = new THREE.Mesh(ledGeo, ledMat);
      beacon.position.set(Math.cos(angle) * 0.79, 0.46, Math.sin(angle) * 0.79);
      spacecraftSpinGroup.add(beacon);
    }

    // Part 10: Dual Telemetry Whip Antennas
    const whipGeo = track(new THREE.CylinderGeometry(0.01, 0.016, 0.85, 8));
    [-0.36, 0.36].forEach((xOff, idx) => {
      const whip = new THREE.Mesh(whipGeo, brushedTitaniumMat);
      whip.position.set(xOff, 1.32, -0.26);
      whip.rotation.z = idx === 0 ? 0.18 : -0.18;
      spacecraftSpinGroup.add(whip);
    });

    // Floating micro-particles around spacecraft
    const particleCount = 65;
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const a = (i / particleCount) * Math.PI * 2;
      const r = 1.65 + (i % 5) * 0.36;
      particlePos[i * 3] = Math.cos(a) * r;
      particlePos[i * 3 + 1] = (((i * 19) % 100) / 100 - 0.5) * 2.1;
      particlePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const particleGeo = track(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = track(
      new THREE.PointsMaterial({
        color: 0xeaff96,
        size: 0.042,
        transparent: true,
        opacity: 0.72,
      }),
    );
    const orbitParticles = new THREE.Points(particleGeo, particleMat);
    spacecraftRoot.add(orbitParticles);

    // Subtle elliptical reflection / soft ground shadow disc beneath spacecraft
    const shadowTex = track(createEllipticalShadowTexture());
    const shadowPlaneGeo = track(new THREE.PlaneGeometry(3.6, 1.55));
    const shadowPlaneMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.78, 0);
    scene.add(shadowPlane);

    // Invisible simplified proxy sphere on Layer 1 for zero-lag raycast hover detection
    const proxyGeo = track(new THREE.SphereGeometry(2.15, 12, 12));
    const proxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
    hitProxy.layers.set(1);
    spacecraftRoot.add(hitProxy);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // === POINTER INTERACTION (HOVER + DRAG ROTATION) ===
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let isHovered = false;
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let dragVelX = 0;
    let dragVelY = 0;
    let lastRaycastMs = 0;

    const updateHoverRaycast = (clientX: number, clientY: number) => {
      const now = performance.now();
      if (now - lastRaycastMs < 35) return;
      lastRaycastMs = now;

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObject(hitProxy, false);
      const nextHovered = hits.length > 0;
      if (nextHovered !== isHovered) {
        isHovered = nextHovered;
        propsRef.current.onHoverChange(nextHovered);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        dragVelY = dx * 0.0085;
        dragVelX = dy * 0.006;
        spacecraftSpinGroup.rotation.y += dragVelY;
        spacecraftSpinGroup.rotation.x = THREE.MathUtils.clamp(
          spacecraftSpinGroup.rotation.x + dragVelX,
          -0.65,
          0.85,
        );
        return;
      }
      updateHoverRaycast(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!isHovered) return;
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
      propsRef.current.onInteractBurst?.();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDragging) {
        isDragging = false;
        renderer.domElement.releasePointerCapture?.(e.pointerId);
      }
    };

    const onPointerLeave = () => {
      isDragging = false;
      if (isHovered) {
        isHovered = false;
        propsRef.current.onHoverChange(false);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // ResizeObserver for responsive container
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 280);
      const h = Math.max(entry.contentRect.height, 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // === ANIMATION LOOP ===
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const { wakeWordState: wwState, servoAngle: sAngle, leds: ledArr, reducedMotion: rm } =
        propsRef.current;

      // Smooth upward intro + idle float
      const floatOffset = rm ? 0 : Math.sin(elapsed * 1.15) * 0.11;
      const targetY = 0.04 + floatOffset;
      spacecraftRoot.position.y = THREE.MathUtils.damp(spacecraftRoot.position.y, targetY, 3.2, delta);

      // Rotation speed increases smoothly when hovered
      const baseSpin = rm ? 0.04 : isHovered ? 0.42 : 0.14;
      if (!isDragging) {
        spacecraftSpinGroup.rotation.y += baseSpin * delta + dragVelY;
        dragVelY = THREE.MathUtils.damp(dragVelY, 0, 5.5, delta);
        dragVelX = THREE.MathUtils.damp(dragVelX, 0, 5.5, delta);
      }

      // Parabolic dish tracks SG90 servo angle (0..180 deg)
      const targetDishYaw = THREE.MathUtils.degToRad((sAngle - 90) * 0.55);
      dishPivot.rotation.y = THREE.MathUtils.damp(dishPivot.rotation.y, targetDishYaw, 6, delta);

      // Hover lighting response + wake-word activation response
      const isWakeActive = wwState === 'WAKE WORD DETECTED' || wwState === 'COMMAND RECEIVED';
      const targetRimIntensity = isWakeActive ? 2.6 : isHovered ? 2.1 : 1.35;
      cyanRimLight.intensity = THREE.MathUtils.damp(
        cyanRimLight.intensity,
        targetRimIntensity,
        6,
        delta,
      );

      const activeLedsCount = ledArr.filter(Boolean).length;
      const targetBeaconIntensity = isWakeActive
        ? 3.2
        : 0.9 + activeLedsCount * 0.35 + (isHovered ? 0.6 : 0);
      ledMat.emissiveIntensity = THREE.MathUtils.damp(
        ledMat.emissiveIntensity,
        targetBeaconIntensity,
        6,
        delta,
      );
      cyanEmissiveMat.emissiveIntensity = isWakeActive ? 2.6 : 1.45 + Math.sin(elapsed * 2.5) * 0.2;

      // Subtle orbital ring & Earth rotation
      if (!rm) {
        earthMesh.rotation.y += 0.015 * delta;
        orbitalRing1.rotation.z += 0.03 * delta;
        orbitalRing2.rotation.z -= 0.02 * delta;
        orbitParticles.rotation.y -= 0.08 * delta;
      }

      // Elliptical shadow subtly responds to spacecraft height
      const shadowScale = 1 - floatOffset * 0.35;
      shadowPlane.scale.set(shadowScale, shadowScale, 1);

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center text-white/80 text-sm">
        WebGL context paused. Restoring 3D spacecraft telemetry viewport...
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative select-none"
      aria-label="Interactive 3D JARVIS Orbital Spacecraft"
    />
  );
};
