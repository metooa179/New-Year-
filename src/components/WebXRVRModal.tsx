import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Glasses,
  Palette,
  Pause,
  Play,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { musicEngine } from '../audio/musicEngine';
import {
  DRESS_PRESETS,
  getDressById,
  type DressId,
  type HoloTheme,
  type Language,
} from '../types';
import { useGyroTilt } from '../utils/useGyroTilt';

interface WebXRVRModalProps {
  theme: HoloTheme;
  lang: Language;
  year: number;
  recipient: string;
  dressId?: DressId;
  overrideImagePath?: string | null;
  onClearOverride?: () => void;
  onDressChange?: (id: DressId) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onClose: () => void;
}

interface Burst3D {
  points: THREE.Points;
  velocities: Float32Array;
  material: THREE.PointsMaterial;
  age: number;
  maxAge: number;
}

interface SparklerBurst3D {
  points: THREE.Points;
  velocities: Float32Array;
  material: THREE.PointsMaterial;
  age: number;
  maxAge: number;
}

// Pre-allocated scratch helpers (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();
const _tempMatrix = new THREE.Matrix4();
const _raycaster = new THREE.Raycaster();
const _mouseNDC = new THREE.Vector2();
const _hitNormal = new THREE.Vector3(0, 1, 0);
const _upAxis = new THREE.Vector3(0, 0, 1);
const _sparkPos = new THREE.Vector3();
const _rayClosest = new THREE.Vector3();
const _pushDir = new THREE.Vector3();

function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,255,255,0.88)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type StarfieldPresetId = 'sapphire' | 'purple' | 'gold';

interface StarfieldPalette {
  id: StarfieldPresetId;
  labelEn: string;
  labelHi: string;
  swatch: string;
  accentHex: string;
  bgHex: string;
  farColors: string[];
  twinkleColors: string[];
  nebulaColors: [string, string, string];
  nebulaOpacities: [number, number, number];
}

const STARFIELD_PALETTES: StarfieldPalette[] = [
  {
    id: 'sapphire',
    labelEn: 'Cosmic Sapphire',
    labelHi: 'कॉस्मिक नीलम',
    swatch: 'linear-gradient(135deg, #0ea5e9, #3b82f6 55%, #dbeeff)',
    accentHex: '#38bdf8',
    bgHex: '#020612',
    farColors: ['#e0f2fe', '#7dd3fc', '#38bdf8', '#93c5fd', '#bae6fd'],
    twinkleColors: ['#38bdf8', '#60a5fa', '#e0f2fe'],
    nebulaColors: ['#0284c7', '#2563eb', '#38bdf8'],
    nebulaOpacities: [0.16, 0.14, 0.11],
  },
  {
    id: 'purple',
    labelEn: 'Neon Purple',
    labelHi: 'नियॉन बैंगनी',
    swatch: 'linear-gradient(135deg, #7c3aed, #c084fc 55%, #f0abfc)',
    accentHex: '#d946ef',
    bgHex: '#080214',
    farColors: ['#f3e8ff', '#d8b4fe', '#c084fc', '#e879f9', '#a78bfa'],
    twinkleColors: ['#e879f9', '#c084fc', '#fae8ff'],
    nebulaColors: ['#9333ea', '#e879f9', '#6d28d9'],
    nebulaOpacities: [0.18, 0.15, 0.12],
  },
  {
    id: 'gold',
    labelEn: 'Golden Starlight',
    labelHi: 'सुनहरी तारामंडल',
    swatch: 'linear-gradient(135deg, #d97706, #fbbf24 55%, #fef3c7)',
    accentHex: '#fbbf24',
    bgHex: '#0c0702',
    farColors: ['#fffbeb', '#fde68a', '#fbbf24', '#fdba74', '#ffffff'],
    twinkleColors: ['#fbbf24', '#fde68a', '#fff7ed'],
    nebulaColors: ['#d97706', '#f59e0b', '#fbbf24'],
    nebulaOpacities: [0.15, 0.13, 0.1],
  },
];

export function WebXRVRModal({
  theme,
  lang,
  year,
  recipient,
  dressId,
  overrideImagePath,
  onClearOverride,
  onDressChange,
  isPlaying,
  onTogglePlay,
  onClose,
}: WebXRVRModalProps) {
  const isHi = lang === 'hi';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const themeRef = useRef(theme);
  const playingRef = useRef(isPlaying);
  themeRef.current = theme;
  playingRef.current = isPlaying;

  const [xrMode, setXrMode] = useState<'vr' | 'mr'>('vr');
  const xrModeRef = useRef<'vr' | 'mr'>('vr');
  xrModeRef.current = xrMode;

  const [xrSupported, setXrSupported] = useState<boolean | null>(null);
  const [arSupported, setArSupported] = useState<boolean | null>(null);
  const [xrActive, setXrActive] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [xrMessage, setXrMessage] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [starfieldPreset, setStarfieldPreset] = useState<StarfieldPresetId>('sapphire');
  const starfieldPresetRef = useRef<StarfieldPresetId>('sapphire');
  starfieldPresetRef.current = starfieldPreset;
  const gyro = useGyroTilt({ maxGamma: 28, maxBeta: 26 });
  const gyroActiveRef = useRef(gyro.active);
  gyroActiveRef.current = gyro.active;
  const gyroTiltDataRef = gyro.tiltRef;

  const launchFireworkRef = useRef<(() => void) | null>(null);
  const startXRRef = useRef<((mode?: 'vr' | 'mr') => Promise<void>) | null>(null);
  const endXRRef = useRef<(() => Promise<void>) | null>(null);
  const applyModeToSceneRef = useRef<((mode: 'vr' | 'mr') => void) | null>(null);
  const applyStarfieldPaletteRef = useRef<((id: StarfieldPresetId) => void) | null>(null);
  const applyDressTextureRef = useRef<((imagePath: string) => void) | null>(null);

  const stopCameraFeed = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const startCameraFeed = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setXrMessage(
        isHi
          ? 'कैमरा उपलब्ध नहीं है — पारदर्शी होलोग्राम प्रीव्यू सक्रिय है।'
          : 'Camera feed unavailable — showing transparent holographic preview.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraActive(true);
    } catch {
      setXrMessage(
        isHi
          ? 'असली कमरे पर प्रोजेक्शन के लिए कैमरा अनुमति दें।'
          : 'Allow camera access to project the hologram onto your real room.'
      );
    }
  };

  // Stop camera cleanly on unmount
  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Check real WebXR VR & Mixed Reality (immersive-ar) headset capability
  useEffect(() => {
    let active = true;
    const nav = navigator as Navigator & {
      xr?: { isSessionSupported: (mode: string) => Promise<boolean> };
    };
    if (nav.xr && typeof nav.xr.isSessionSupported === 'function') {
      nav.xr
        .isSessionSupported('immersive-vr')
        .then((ok) => {
          if (active) setXrSupported(ok);
        })
        .catch(() => {
          if (active) setXrSupported(false);
        });
      nav.xr
        .isSessionSupported('immersive-ar')
        .then((ok) => {
          if (active) setArSupported(ok);
        })
        .catch(() => {
          if (active) setArSupported(false);
        });
    } else {
      setXrSupported(false);
      setArSupported(false);
    }
    return () => {
      active = false;
    };
  }, []);

  // Keep Three.js background/floor visibility synced with MR toggle
  useEffect(() => {
    applyModeToSceneRef.current?.(xrMode);
  }, [xrMode]);

  // Apply starfield color palette updates live in-place without recreating WebGL
  useEffect(() => {
    applyStarfieldPaletteRef.current?.(starfieldPreset);
  }, [starfieldPreset]);

  // Swap the 3D hologram portrait texture in-place when dress or welcome girl changes
  const activeDress = getDressById(dressId);
  const resolvedHoloPath = overrideImagePath || activeDress.imagePath;
  const dressPathRef = useRef(resolvedHoloPath);
  dressPathRef.current = resolvedHoloPath;
  useEffect(() => {
    applyDressTextureRef.current?.(resolvedHoloPath);
  }, [resolvedHoloPath]);

  // Keyboard shortcut: H collapses dock, Escape exits VR view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key.toLowerCase() === 'h') setDockCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost parameters
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#02050c');
    scene.fog = new THREE.FogExp2('#02050c', 0.032);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 140);
    camera.position.set(0, 1.85, 5.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(
        isHi
          ? 'इस डिवाइस या ब्राउज़र में 3D/WebGL उपलब्ध नहीं है।'
          : '3D WebGL rendering could not start on this browser or device.'
      );
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x02050c, 1);
    renderer.xr.enabled = true;
    container.appendChild(renderer.domElement);

    // Studio reflection map for metallic pedestal bevels
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.75, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    const primaryHex = new THREE.Color(themeRef.current.accent);
    const secondaryHex = new THREE.Color(themeRef.current.secondary);

    // Warm/cool lighting rig
    const hemi = new THREE.HemisphereLight('#b6d8ff', '#070b18', 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2dd', 1.45);
    keyLight.position.set(4, 9, 6);
    scene.add(keyLight);

    const holoPoint = new THREE.PointLight(primaryHex, 6.5, 16, 1.6);
    holoPoint.position.set(0, 0.8, 0.4);
    scene.add(holoPoint);

    const rimPoint = new THREE.PointLight(secondaryHex, 3.8, 18, 1.8);
    rimPoint.position.set(0, 4.2, -3.2);
    scene.add(rimPoint);

    // Ground reflective plane + subtle polar grid
    const floorGeo = new THREE.CircleGeometry(36, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#040914',
      metalness: 0.72,
      roughness: 0.32,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    scene.add(floor);

    const grid = new THREE.PolarGridHelper(18, 16, 10, 64, primaryHex.clone(), '#11223d');
    grid.position.y = 0.015;
    scene.add(grid);

    // Composite multi-part holographic projector pedestal (bottom-center grounded at y=0)
    const pedestalGroup = new THREE.Group();
    const metalDark = new THREE.MeshStandardMaterial({
      color: '#0b1426',
      metalness: 0.9,
      roughness: 0.24,
    });
    const metalTrim = new THREE.MeshStandardMaterial({
      color: '#3a5678',
      metalness: 0.95,
      roughness: 0.16,
    });
    const emitterMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      emissive: primaryHex,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.1,
    });

    const baseTier = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.98, 0.18, 48), metalDark);
    baseTier.position.y = 0.09;
    pedestalGroup.add(baseTier);

    const midTier = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.66, 0.14, 48), metalTrim);
    midTier.position.y = 0.25;
    pedestalGroup.add(midTier);

    const innerCap = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.24, 0.08, 48), metalDark);
    innerCap.position.y = 0.34;
    pedestalGroup.add(innerCap);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.03, 48), emitterMat);
    lens.position.y = 0.385;
    pedestalGroup.add(lens);

    // Instanced illuminated bezel lights around the pedestal edge
    const lightCount = 24;
    const ledGeo = new THREE.BoxGeometry(0.14, 0.05, 0.09);
    const ledMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: primaryHex,
      emissiveIntensity: 2.6,
      roughness: 0.25,
    });
    const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, lightCount);
    for (let i = 0; i < lightCount; i++) {
      const ang = (i / lightCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(ang) * 1.54, 0.26, Math.sin(ang) * 1.54);
      _dummy.rotation.set(0, -ang + Math.PI / 2, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      ledInst.setMatrixAt(i, _dummy.matrix);
    }
    ledInst.instanceMatrix.needsUpdate = true;
    ledInst.computeBoundingSphere();
    pedestalGroup.add(ledInst);

    scene.add(pedestalGroup);

    // Counter-rotating holographic orbital energy rings
    const ringGeoA = new THREE.TorusGeometry(1.92, 0.022, 12, 96);
    const ringMatA = new THREE.MeshBasicMaterial({
      color: primaryHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringA = new THREE.Mesh(ringGeoA, ringMatA);
    ringA.rotation.x = Math.PI / 2;
    ringA.position.y = 0.44;
    scene.add(ringA);

    const ringGeoB = new THREE.TorusGeometry(1.36, 0.018, 12, 72);
    const ringMatB = new THREE.MeshBasicMaterial({
      color: secondaryHex,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringB = new THREE.Mesh(ringGeoB, ringMatB);
    ringB.rotation.x = Math.PI / 2;
    ringB.position.y = 0.56;
    scene.add(ringB);

    // Volumetric translucent projection cone rising upward
    const beamGeo = new THREE.ConeGeometry(2.1, 3.6, 48, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: primaryHex,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamCone = new THREE.Mesh(beamGeo, beamMat);
    beamCone.rotation.x = Math.PI; // inverted cone expanding upward
    beamCone.position.y = 2.15;
    scene.add(beamCone);

    // Main floating holographic portrait artwork plane
    const texLoader = new THREE.TextureLoader();
    let currentHoloTexture: THREE.Texture = texLoader.load(dressPathRef.current);
    currentHoloTexture.colorSpace = THREE.SRGBColorSpace;
    currentHoloTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const holoPlaneGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const holoPlaneMat = new THREE.MeshBasicMaterial({
      map: currentHoloTexture,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const holoPlane = new THREE.Mesh(holoPlaneGeo, holoPlaneMat);
    holoPlane.position.set(0, 2.02, 0);
    scene.add(holoPlane);

    // Rear volumetric depth ghost shell (shared texture, zero extra VRAM) for real 3D thickness when orbiting
    const holoBackGhostMat = new THREE.MeshBasicMaterial({
      map: currentHoloTexture,
      color: primaryHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const holoBackGhost = new THREE.Mesh(holoPlaneGeo, holoBackGhostMat);
    holoBackGhost.position.set(0, 2.02, -0.18);
    holoBackGhost.scale.set(1.045, 1.045, 1);
    scene.add(holoBackGhost);

    // Thin forward holographic parallax sheen slice for volumetric pop-out depth
    const holoFrontRimMat = new THREE.MeshBasicMaterial({
      map: currentHoloTexture,
      color: secondaryHex,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const holoFrontRim = new THREE.Mesh(holoPlaneGeo, holoFrontRimMat);
    holoFrontRim.position.set(0, 2.02, 0.14);
    holoFrontRim.scale.set(0.99, 0.99, 1);
    scene.add(holoFrontRim);

    // Rising volumetric projector energy motes flowing inside the inverted beam cone
    const beamMoteCount = 90;
    const beamMotePos = new Float32Array(beamMoteCount * 3);
    const beamMoteMeta = Array.from({ length: beamMoteCount }, () => {
      const y = 0.25 + Math.random() * 3.55;
      return {
        angle: Math.random() * Math.PI * 2,
        radialFrac: 0.15 + Math.random() * 0.78,
        y,
        rise: 0.35 + Math.random() * 0.55,
        swirl: (Math.random() - 0.5) * 0.9,
      };
    });
    for (let i = 0; i < beamMoteCount; i++) {
      const m = beamMoteMeta[i];
      const coneR = (0.32 + (m.y / 3.8) * 1.35) * m.radialFrac;
      beamMotePos[i * 3] = Math.cos(m.angle) * coneR;
      beamMotePos[i * 3 + 1] = m.y;
      beamMotePos[i * 3 + 2] = Math.sin(m.angle) * coneR;
    }
    const beamMoteGeo = new THREE.BufferGeometry();
    beamMoteGeo.setAttribute('position', new THREE.BufferAttribute(beamMotePos, 3));
    const beamMoteMat = new THREE.PointsMaterial({
      color: primaryHex,
      size: 0.065,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamMotes = new THREE.Points(beamMoteGeo, beamMoteMat);
    scene.add(beamMotes);

    // Curved procedural greeting banner overhead in 3D space
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 1024;
    bannerCanvas.height = 180;
    const bctx = bannerCanvas.getContext('2d');
    if (bctx) {
      bctx.clearRect(0, 0, bannerCanvas.width, bannerCanvas.height);
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillStyle = themeRef.current.accentSoft;
      bctx.shadowColor = themeRef.current.accent;
      bctx.shadowBlur = 24;
      bctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
      const title = recipient.trim()
        ? `Happy New Year ${year}, ${recipient.trim()}`
        : `Happy New Year ${year}`;
      bctx.fillText(title, bannerCanvas.width / 2, bannerCanvas.height / 2, 960);
    }
    const bannerTex = new THREE.CanvasTexture(bannerCanvas);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    bannerTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const bannerGeo = new THREE.CylinderGeometry(5.6, 5.6, 1.05, 48, 1, true, -0.58, 1.16);
    const bannerMat = new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
    bannerMesh.position.set(0, 4.35, 0);
    bannerMesh.rotation.y = Math.PI;
    scene.add(bannerMesh);

    // Procedural glowing radial sprite shared across stars, sparks, aura & firework bursts
    const glowSpriteTex = createSoftGlowTexture();

    // Enhanced Multi-Layer 3D Starfield Backdrop (hidden in MR pass-through)
    const starFieldGroup = new THREE.Group();

    // Layer 1: Deep vertex-colored cosmic dome (1800 stars)
    const farStarCount = 1800;
    const farStarPositions = new Float32Array(farStarCount * 3);
    const farStarColors = new Float32Array(farStarCount * 3);
    const farStarBrightness = new Float32Array(farStarCount);
    for (let i = 0; i < farStarCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 1.12 - 0.12); // full upper dome + subtle horizon wrap
      const r = 24 + Math.random() * 44;
      farStarPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      farStarPositions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 0.5;
      farStarPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      farStarBrightness[i] = 0.55 + Math.random() * 0.45;
    }
    const farStarGeo = new THREE.BufferGeometry();
    farStarGeo.setAttribute('position', new THREE.BufferAttribute(farStarPositions, 3));
    farStarGeo.setAttribute('color', new THREE.BufferAttribute(farStarColors, 3));
    const farStarMat = new THREE.PointsMaterial({
      size: 0.36,
      map: glowSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const farStars = new THREE.Points(farStarGeo, farStarMat);
    starFieldGroup.add(farStars);

    // Layer 2: Brighter hero twinkling stars that gently shimmer with the music
    const twinkleCount = 260;
    const twinklePositions = new Float32Array(twinkleCount * 3);
    const twinkleColors = new Float32Array(twinkleCount * 3);
    const twinkleBaseColors = new Float32Array(twinkleCount * 3);
    const twinkleMeta = Array.from({ length: twinkleCount }, (_, i) => {
      const tint = i % 3 === 0 ? primaryHex : i % 3 === 1 ? secondaryHex : new THREE.Color('#fff5d6');
      return {
        phase: Math.random() * Math.PI * 2,
        speed: 1.4 + Math.random() * 2.8,
        tint,
      };
    });
    for (let i = 0; i < twinkleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.88 + 0.12);
      const r = 20 + Math.random() * 28;
      twinklePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      twinklePositions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 1.2;
      twinklePositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = twinkleMeta[i].tint;
      twinkleBaseColors[i * 3] = c.r;
      twinkleBaseColors[i * 3 + 1] = c.g;
      twinkleBaseColors[i * 3 + 2] = c.b;
      twinkleColors[i * 3] = c.r;
      twinkleColors[i * 3 + 1] = c.g;
      twinkleColors[i * 3 + 2] = c.b;
    }
    const twinkleGeo = new THREE.BufferGeometry();
    twinkleGeo.setAttribute('position', new THREE.BufferAttribute(twinklePositions, 3));
    twinkleGeo.setAttribute('color', new THREE.BufferAttribute(twinkleColors, 3));
    const twinkleMat = new THREE.PointsMaterial({
      size: 0.72,
      map: glowSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const twinkleStars = new THREE.Points(twinkleGeo, twinkleMat);
    starFieldGroup.add(twinkleStars);

    // Layer 3: Subtle ambient cosmic nebula clouds framing the horizon
    const nebulaSprites: THREE.Sprite[] = [];
    const nebulaConfigs = [
      { pos: [-14, 10, -24], scale: 26, color: primaryHex, opacity: 0.14 },
      { pos: [16, 12, -26], scale: 28, color: secondaryHex, opacity: 0.12 },
      { pos: [0, 15, -32], scale: 34, color: primaryHex, opacity: 0.1 },
    ];
    for (const nc of nebulaConfigs) {
      const nMat = new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: nc.color,
        transparent: true,
        opacity: nc.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(nMat);
      sprite.position.set(nc.pos[0], nc.pos[1], nc.pos[2]);
      sprite.scale.set(nc.scale, nc.scale * 0.65, 1);
      starFieldGroup.add(sprite);
      nebulaSprites.push(sprite);
    }

    scene.add(starFieldGroup);

    // Interactive floating ambient firework sparks drifting around the stage
    const floatingSparkCount = 150;
    const sparkPositions = new Float32Array(floatingSparkCount * 3);
    const sparkColors = new Float32Array(floatingSparkCount * 3);
    const sparkMeta = Array.from({ length: floatingSparkCount }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.0 + Math.random() * 8.5;
      const y = 0.6 + Math.random() * 6.8;
      const tint =
        i % 3 === 0
          ? new THREE.Color('#ffe8a3')
          : i % 3 === 1
            ? new THREE.Color(themeRef.current.accentSoft)
            : secondaryHex.clone();
      return {
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        vx: (Math.random() - 0.5) * 0.18,
        vy: 0.22 + Math.random() * 0.36,
        vz: (Math.random() - 0.5) * 0.18,
        phase: Math.random() * Math.PI * 2,
        tint,
        excited: 0,
      };
    });
    for (let i = 0; i < floatingSparkCount; i++) {
      const sm = sparkMeta[i];
      sparkPositions[i * 3] = sm.x;
      sparkPositions[i * 3 + 1] = sm.y;
      sparkPositions[i * 3 + 2] = sm.z;
      sparkColors[i * 3] = sm.tint.r;
      sparkColors[i * 3 + 1] = sm.tint.g;
      sparkColors[i * 3 + 2] = sm.tint.b;
    }
    const floatingSparkGeo = new THREE.BufferGeometry();
    floatingSparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    floatingSparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
    const floatingSparkMat = new THREE.PointsMaterial({
      size: 0.24,
      map: glowSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const floatingSparks = new THREE.Points(floatingSparkGeo, floatingSparkMat);
    floatingSparks.frustumCulled = false;
    scene.add(floatingSparks);

    // Orbiting rising holographic aura particles
    const auraCount = 180;
    const auraPositions = new Float32Array(auraCount * 3);
    const auraMeta = Array.from({ length: auraCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 1.0 + Math.random() * 2.2,
      y: Math.random() * 4.2,
      speed: 0.35 + Math.random() * 0.75,
      orbit: (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.45),
    }));
    const auraGeo = new THREE.BufferGeometry();
    auraGeo.setAttribute('position', new THREE.BufferAttribute(auraPositions, 3));
    const auraMat = new THREE.PointsMaterial({
      color: primaryHex,
      size: 0.2,
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const auraPoints = new THREE.Points(auraGeo, auraMat);
    scene.add(auraPoints);

    // Live 3D firework bursts
    const bursts: Burst3D[] = [];
    const spawnFireworkBurst = () => {
      const count = 90;
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count * 3);
      const angle = Math.random() * Math.PI * 2;
      const dist = 6 + Math.random() * 7;
      const ox = Math.cos(angle) * dist;
      const oy = 4.2 + Math.random() * 4.6;
      const oz = -4 - Math.random() * 8;

      for (let i = 0; i < count; i++) {
        positions[i * 3] = ox;
        positions[i * 3 + 1] = oy;
        positions[i * 3 + 2] = oz;

        const u = Math.random() * 2 - 1;
        const t = Math.random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const speed = 1.8 + Math.random() * 3.4;
        velocities[i * 3] = s * Math.cos(t) * speed;
        velocities[i * 3 + 1] = u * speed;
        velocities[i * 3 + 2] = s * Math.sin(t) * speed;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const useSecondary = Math.random() > 0.45;
      _tempColor.set(useSecondary ? themeRef.current.secondary : themeRef.current.accent);
      const mat = new THREE.PointsMaterial({
        color: _tempColor.clone(),
        size: 0.34,
        map: glowSpriteTex,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      scene.add(pts);
      bursts.push({ points: pts, velocities, material: mat, age: 0, maxAge: 2.3 });
      musicEngine.playFireworkBurst(0.6);
    };

    launchFireworkRef.current = spawnFireworkBurst;

    // Interactive 3D sparkler bursts ignited at exact raycast hit points
    const sparklers: SparklerBurst3D[] = [];
    const interactiveTargets: THREE.Object3D[] = [
      holoPlane,
      beamCone,
      bannerMesh,
      baseTier,
      midTier,
      innerCap,
      lens,
    ];
    let lastSparklerAudioAt = 0;

    const spawnSparklerAt = (point: THREE.Vector3, count = 42) => {
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = point.x;
        positions[i * 3 + 1] = point.y;
        positions[i * 3 + 2] = point.z;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const speed = 0.8 + Math.random() * 2.4;
        velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        velocities[i * 3 + 1] = Math.abs(Math.cos(phi)) * speed * 1.15 + 0.55;
        velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pick = Math.random();
      _tempColor.set(
        pick > 0.62
          ? '#fff3b0'
          : pick > 0.3
            ? themeRef.current.accentSoft
            : themeRef.current.secondary
      );
      const mat = new THREE.PointsMaterial({
        color: _tempColor.clone(),
        size: 0.18,
        map: glowSpriteTex,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      scene.add(pts);
      sparklers.push({ points: pts, velocities, material: mat, age: 0, maxAge: 0.85 });

      const now = performance.now();
      if (now - lastSparklerAudioAt > 260) {
        lastSparklerAudioAt = now;
        musicEngine.playFireworkBurst(0.28);
      }
    };

    // Glowing hover reticle ring shown when controller ray or pointer aims at the stage
    const reticleGeo = new THREE.TorusGeometry(0.11, 0.014, 12, 32);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: '#fff6c2',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const reticle = new THREE.Mesh(reticleGeo, reticleMat);
    reticle.visible = false;
    scene.add(reticle);

    const reticleCoreGeo = new THREE.SphereGeometry(0.032, 12, 12);
    const reticleCoreMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const reticleCore = new THREE.Mesh(reticleCoreGeo, reticleCoreMat);
    reticle.add(reticleCore);

    // WebXR headset session start / end handlers + controller laser pointers
    let currentXRSession: XRSession | null = null;
    const activeTriggers = [false, false];
    const laserLines: THREE.Line[] = [];
    const laserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1),
    ]);
    const laserMat = new THREE.LineBasicMaterial({
      color: primaryHex,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
    });

    const controller0 = renderer.xr.getController(0);
    const controller1 = renderer.xr.getController(1);
    const controllers = [controller0, controller1];

    const raycastFromController = (ctrl: THREE.Object3D): THREE.Intersection | null => {
      _tempMatrix.identity().extractRotation(ctrl.matrixWorld);
      _raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
      _raycaster.ray.direction.set(0, 0, -1).applyMatrix4(_tempMatrix);
      const hits = _raycaster.intersectObjects(interactiveTargets, false);
      return hits.length > 0 ? hits[0] : null;
    };

    const controllerHandlers = controllers.map((ctrl, idx) => {
      const line = new THREE.Line(laserGeo, laserMat);
      line.name = `xr-laser-${idx}`;
      line.scale.z = 8;
      ctrl.add(line);
      laserLines.push(line);

      const onSelectStart = () => {
        activeTriggers[idx] = true;
        const hit = raycastFromController(ctrl);
        if (hit) {
          spawnSparklerAt(hit.point, 56);
        } else {
          spawnFireworkBurst();
        }
      };
      const onSelectEnd = () => {
        activeTriggers[idx] = false;
      };
      ctrl.addEventListener('selectstart', onSelectStart);
      ctrl.addEventListener('selectend', onSelectEnd);
      scene.add(ctrl);
      return { ctrl, onSelectStart, onSelectEnd };
    });

    // Track active interaction ray so nearby floating firework sparks swirl & flare
    let pointerRayActive = false;
    const pointerRay = new THREE.Ray();

    // Desktop / mobile 3D preview pointer raycast sparkler interaction
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (renderer.xr.isPresenting) return;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 8) return; // ignore orbit drag gestures
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNDC, camera);
      const hits = _raycaster.intersectObjects(interactiveTargets, false);
      if (hits.length > 0) {
        spawnSparklerAt(hits[0].point, 62);
      } else {
        // Igniting floating sparks anywhere in the 3D sky spawns an instant sparkler flare
        _sparkPos.copy(_raycaster.ray.origin).addScaledVector(_raycaster.ray.direction, 6.8);
        spawnSparklerAt(_sparkPos, 54);
      }
    };
    let lastHoverRaycast = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (renderer.xr.isPresenting) return;
      const now = performance.now();
      if (now - lastHoverRaycast < 40) return;
      lastHoverRaycast = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNDC, camera);
      pointerRay.copy(_raycaster.ray);
      pointerRayActive = true;
      const hits = _raycaster.intersectObjects(interactiveTargets, false);
      if (hits.length > 0) {
        reticle.visible = true;
        reticle.position.copy(hits[0].point);
        if (hits[0].face) {
          _hitNormal.copy(hits[0].face.normal).transformDirection(hits[0].object.matrixWorld);
          reticle.quaternion.setFromUnitVectors(_upAxis, _hitNormal);
        }
        renderer.domElement.style.cursor = 'crosshair';
      } else {
        reticle.visible = false;
        renderer.domElement.style.cursor = 'grab';
      }
    };
    const onPointerLeave = () => {
      pointerRayActive = false;
    };
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const vrBgColor = new THREE.Color('#020612');
    const vrFog = new THREE.FogExp2('#020612', 0.032);

    // Pre-allocated buffers for zero-GC smooth crossfade between cosmic backdrops
    const PALETTE_FADE_DURATION = 0.85;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fromBgColor = new THREE.Color('#020612');
    const targetBgColor = new THREE.Color('#020612');
    const fromFarColors = new Float32Array(farStarCount * 3);
    const targetFarColors = new Float32Array(farStarCount * 3);
    const fromTwinkleColors = new Float32Array(twinkleCount * 3);
    const targetTwinkleColors = new Float32Array(twinkleCount * 3);
    const fromNebulaColors = nebulaSprites.map(() => new THREE.Color());
    const targetNebulaColors = nebulaSprites.map(() => new THREE.Color());
    const fromNebulaOpacities = new Float32Array(nebulaSprites.length);
    const targetNebulaOpacities = new Float32Array(nebulaSprites.length);
    let paletteFadeProgress = 1;
    let paletteInitialized = false;

    const farColAttrInit = farStarGeo.getAttribute('color') as THREE.BufferAttribute;

    const applyStarfieldPalette = (presetId: StarfieldPresetId) => {
      const palette =
        STARFIELD_PALETTES.find((p) => p.id === presetId) ?? STARFIELD_PALETTES[0];

      const farPaletteColors = palette.farColors.map((hex) => new THREE.Color(hex));
      const twinklePaletteColors = palette.twinkleColors.map((hex) => new THREE.Color(hex));
      const shouldSnap = !paletteInitialized || prefersReducedMotion;

      if (shouldSnap) {
        paletteInitialized = true;
        paletteFadeProgress = 1;

        vrBgColor.set(palette.bgHex);
        fromBgColor.copy(vrBgColor);
        targetBgColor.copy(vrBgColor);
        vrFog.color.copy(vrBgColor);
        if (xrModeRef.current !== 'mr') {
          scene.background = vrBgColor;
          scene.fog = vrFog;
          renderer.setClearColor(vrBgColor.getHex(), 1);
        }

        for (let i = 0; i < farStarCount; i++) {
          const tint = farPaletteColors[i % farPaletteColors.length];
          const bright = farStarBrightness[i];
          const r = tint.r * bright;
          const g = tint.g * bright;
          const b = tint.b * bright;
          const o = i * 3;
          fromFarColors[o] = targetFarColors[o] = r;
          fromFarColors[o + 1] = targetFarColors[o + 1] = g;
          fromFarColors[o + 2] = targetFarColors[o + 2] = b;
          farColAttrInit.setXYZ(i, r, g, b);
        }
        farColAttrInit.needsUpdate = true;

        for (let i = 0; i < twinkleCount; i++) {
          const c = twinklePaletteColors[i % twinklePaletteColors.length];
          twinkleMeta[i].tint = c;
          const o = i * 3;
          fromTwinkleColors[o] = targetTwinkleColors[o] = twinkleBaseColors[o] = c.r;
          fromTwinkleColors[o + 1] = targetTwinkleColors[o + 1] = twinkleBaseColors[o + 1] = c.g;
          fromTwinkleColors[o + 2] = targetTwinkleColors[o + 2] = twinkleBaseColors[o + 2] = c.b;
        }

        nebulaSprites.forEach((sprite, idx) => {
          const mat = sprite.material as THREE.SpriteMaterial;
          const hex = palette.nebulaColors[idx % palette.nebulaColors.length];
          const op = palette.nebulaOpacities[idx % palette.nebulaOpacities.length];
          mat.color.set(hex);
          mat.opacity = op;
          fromNebulaColors[idx].copy(mat.color);
          targetNebulaColors[idx].copy(mat.color);
          fromNebulaOpacities[idx] = targetNebulaOpacities[idx] = op;
        });
        return;
      }

      // Snapshot the current rendered colors so rapid switches crossfade seamlessly mid-flight
      fromBgColor.copy(vrBgColor);
      targetBgColor.set(palette.bgHex);

      for (let i = 0; i < farStarCount; i++) {
        const o = i * 3;
        fromFarColors[o] = farColAttrInit.getX(i);
        fromFarColors[o + 1] = farColAttrInit.getY(i);
        fromFarColors[o + 2] = farColAttrInit.getZ(i);

        const tint = farPaletteColors[i % farPaletteColors.length];
        const bright = farStarBrightness[i];
        targetFarColors[o] = tint.r * bright;
        targetFarColors[o + 1] = tint.g * bright;
        targetFarColors[o + 2] = tint.b * bright;
      }

      for (let i = 0; i < twinkleCount; i++) {
        const o = i * 3;
        fromTwinkleColors[o] = twinkleBaseColors[o];
        fromTwinkleColors[o + 1] = twinkleBaseColors[o + 1];
        fromTwinkleColors[o + 2] = twinkleBaseColors[o + 2];

        const c = twinklePaletteColors[i % twinklePaletteColors.length];
        twinkleMeta[i].tint = c;
        targetTwinkleColors[o] = c.r;
        targetTwinkleColors[o + 1] = c.g;
        targetTwinkleColors[o + 2] = c.b;
      }

      nebulaSprites.forEach((sprite, idx) => {
        const mat = sprite.material as THREE.SpriteMaterial;
        fromNebulaColors[idx].copy(mat.color);
        targetNebulaColors[idx].set(palette.nebulaColors[idx % palette.nebulaColors.length]);
        fromNebulaOpacities[idx] = mat.opacity;
        targetNebulaOpacities[idx] = palette.nebulaOpacities[idx % palette.nebulaOpacities.length];
      });

      paletteFadeProgress = 0;
    };

    applyStarfieldPaletteRef.current = applyStarfieldPalette;
    applyStarfieldPalette(starfieldPresetRef.current);

    let dressRequestToken = 0;
    let isDisposed = false;
    applyDressTextureRef.current = (imagePath: string) => {
      const reqId = ++dressRequestToken;
      texLoader.load(imagePath, (nextTex) => {
        if (isDisposed || reqId !== dressRequestToken) {
          nextTex.dispose();
          return;
        }
        nextTex.colorSpace = THREE.SRGBColorSpace;
        nextTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const prevTex = currentHoloTexture;
        currentHoloTexture = nextTex;
        holoPlaneMat.map = nextTex;
        holoPlaneMat.needsUpdate = true;
        holoBackGhostMat.map = nextTex;
        holoBackGhostMat.needsUpdate = true;
        holoFrontRimMat.map = nextTex;
        holoFrontRimMat.needsUpdate = true;
        prevTex.dispose();
      });
    };

    const applyModeToScene = (mode: 'vr' | 'mr') => {
      const isMR = mode === 'mr';
      if (isMR) {
        scene.background = null;
        scene.fog = null;
        renderer.setClearColor(0x000000, 0);
        floor.visible = false;
        grid.visible = false;
        starFieldGroup.visible = false;
      } else {
        scene.background = vrBgColor;
        scene.fog = vrFog;
        renderer.setClearColor(vrBgColor.getHex(), 1);
        floor.visible = true;
        grid.visible = true;
        starFieldGroup.visible = true;
      }
    };
    applyModeToSceneRef.current = applyModeToScene;
    applyModeToScene(xrModeRef.current);

    startXRRef.current = async (requestedMode?: 'vr' | 'mr') => {
      setXrMessage(null);
      const targetMode = requestedMode ?? xrModeRef.current;
      const sessionType = targetMode === 'mr' ? 'immersive-ar' : 'immersive-vr';
      const nav = navigator as Navigator & {
        xr?: {
          requestSession: (mode: string, init?: Record<string, unknown>) => Promise<XRSession>;
        };
      };
      if (!nav.xr) {
        if (targetMode === 'mr') {
          setXrMessage(
            isHi
              ? 'MR हेडसेट नहीं मिला — आपके कैमरे के साथ पास-थ्रू प्रीव्यू चालू है।'
              : 'No MR headset detected — using live camera pass-through preview.'
          );
        } else {
          setXrMessage(
            isHi
              ? 'इस डिवाइस में WebXR हेडसेट सपोर्ट नहीं मिला — आप 3D प्रीव्यू मोड देख रहे हैं।'
              : 'No WebXR headset detected — enjoy the 360° 3D preview.'
          );
        }
        return;
      }
      try {
        const sessionOptions =
          sessionType === 'immersive-ar'
            ? { optionalFeatures: ['local-floor', 'hit-test', 'hand-tracking'] }
            : { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] };
        const session = await nav.xr.requestSession(sessionType, sessionOptions);
        currentXRSession = session;
        applyModeToScene(targetMode);
        if (targetMode === 'mr') {
          stopCameraFeed();
        }
        session.addEventListener('end', () => {
          currentXRSession = null;
          setXrActive(false);
        });
        await renderer.xr.setSession(session);
        setXrActive(true);
        spawnFireworkBurst();
      } catch {
        setXrMessage(
          targetMode === 'mr'
            ? isHi
              ? 'AR/MR सेशन शुरू नहीं हो सका — हेडसेट में पास-थ्रू सपोर्ट जांचें।'
              : 'Could not start MR pass-through session on this device.'
            : isHi
              ? 'VR सेशन शुरू नहीं हो सका — हेडसेट कनेक्ट करके फिर कोशिश करें।'
              : 'Could not start VR session. Ensure your headset browser is connected and try again.'
        );
      }
    };

    endXRRef.current = async () => {
      if (currentXRSession) {
        await currentXRSession.end();
        currentXRSession = null;
        setXrActive(false);
      }
    };

    // Pre-compile shaders for instant smoothness on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Launch welcoming 3D burst
    spawnFireworkBurst();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let autoFireworkTimer = 0;
    let smoothedEnergy = 0;

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const { energy } = playingRef.current ? musicEngine.getVisualizerData() : { energy: 0 };
      smoothedEnergy += (energy - smoothedEnergy) * (energy > smoothedEnergy ? 0.35 : 0.08);

      // Update dynamic theme pulse colors & light intensity
      holoPoint.intensity = 6.2 + smoothedEnergy * 8.5;
      emitterMat.emissiveIntensity = 2.0 + smoothedEnergy * 2.2;
      beamMat.opacity = 0.12 + smoothedEnergy * 0.14;
      ringA.rotation.z = elapsed * 0.35;
      ringB.rotation.z = -elapsed * 0.52;
      ringA.scale.setScalar(1 + smoothedEnergy * 0.09);
      ringB.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.03 + smoothedEnergy * 0.11);

      // Gently float holographic portrait & multi-plane depth shells together
      const floatY = 2.02 + Math.sin(elapsed * 1.4) * 0.08;
      holoPlane.position.y = floatY;
      holoBackGhost.position.y = floatY - 0.015;
      holoFrontRim.position.y = floatY + 0.01;
      holoBackGhostMat.opacity = 0.24 + smoothedEnergy * 0.16;
      holoFrontRimMat.opacity = 0.13 + smoothedEnergy * 0.11;

      // Advance rising volumetric beam motes inside the emitter cone
      const moteAttr = beamMoteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < beamMoteCount; i++) {
        const m = beamMoteMeta[i];
        m.y += m.rise * dt * (1 + smoothedEnergy * 1.4);
        m.angle += m.swirl * dt;
        if (m.y > 3.85) m.y = 0.22;
        const coneR = (0.32 + (m.y / 3.8) * 1.35) * m.radialFrac;
        moteAttr.setXYZ(i, Math.cos(m.angle) * coneR, m.y, Math.sin(m.angle) * coneR);
      }
      moteAttr.needsUpdate = true;
      beamMoteMat.opacity = 0.52 + smoothedEnergy * 0.35;

      // Hands-free phone gyroscope camera parallax (works in both VR Preview & AR Camera modes)
      if (!renderer.xr.isPresenting) {
        if (gyroActiveRef.current && gyroTiltDataRef.current.hasReading) {
          const dist = camera.position.distanceTo(controls.target);
          const targetAzimuth = gyroTiltDataRef.current.x * 0.62;
          const targetElevation = 0.06 + gyroTiltDataRef.current.y * 0.24;
          const tx = Math.sin(targetAzimuth) * Math.cos(targetElevation) * dist;
          const ty = controls.target.y + Math.sin(targetElevation) * dist;
          const tz = Math.cos(targetAzimuth) * Math.cos(targetElevation) * dist;
          camera.position.x += (tx - camera.position.x) * 0.08;
          camera.position.y += (ty - camera.position.y) * 0.08;
          camera.position.z += (tz - camera.position.z) * 0.08;
        }
        controls.update();
      }

      // Advance orbiting aura particles
      const auraAttr = auraGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < auraCount; i++) {
        const m = auraMeta[i];
        m.angle += m.orbit * dt * (1 + smoothedEnergy * 2.1);
        m.y += m.speed * dt * (1 + smoothedEnergy * 1.8);
        if (m.y > 4.2) m.y = 0.35;
        const cone = 0.72 + (m.y / 4.2) * 0.55;
        auraAttr.setXYZ(
          i,
          Math.cos(m.angle) * m.radius * cone,
          m.y,
          Math.sin(m.angle) * m.radius * cone
        );
      }
      auraAttr.needsUpdate = true;

      // Smoothly crossfade cosmic backdrop colors (sky, fog, deep stars, twinkle stars, nebulae)
      if (paletteFadeProgress < 1) {
        paletteFadeProgress = Math.min(1, paletteFadeProgress + dt / PALETTE_FADE_DURATION);
        const t = paletteFadeProgress;
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        vrBgColor.lerpColors(fromBgColor, targetBgColor, ease);
        vrFog.color.copy(vrBgColor);
        if (xrModeRef.current !== 'mr') {
          scene.background = vrBgColor;
          scene.fog = vrFog;
          renderer.setClearColor(vrBgColor.getHex(), 1);
        }

        for (let i = 0; i < farStarCount; i++) {
          const o = i * 3;
          farColAttrInit.setXYZ(
            i,
            fromFarColors[o] + (targetFarColors[o] - fromFarColors[o]) * ease,
            fromFarColors[o + 1] + (targetFarColors[o + 1] - fromFarColors[o + 1]) * ease,
            fromFarColors[o + 2] + (targetFarColors[o + 2] - fromFarColors[o + 2]) * ease
          );
        }
        farColAttrInit.needsUpdate = true;

        for (let i = 0; i < twinkleCount; i++) {
          const o = i * 3;
          twinkleBaseColors[o] =
            fromTwinkleColors[o] + (targetTwinkleColors[o] - fromTwinkleColors[o]) * ease;
          twinkleBaseColors[o + 1] =
            fromTwinkleColors[o + 1] + (targetTwinkleColors[o + 1] - fromTwinkleColors[o + 1]) * ease;
          twinkleBaseColors[o + 2] =
            fromTwinkleColors[o + 2] + (targetTwinkleColors[o + 2] - fromTwinkleColors[o + 2]) * ease;
        }

        for (let i = 0; i < nebulaSprites.length; i++) {
          const mat = nebulaSprites[i].material as THREE.SpriteMaterial;
          mat.color.lerpColors(fromNebulaColors[i], targetNebulaColors[i], ease);
          mat.opacity =
            fromNebulaOpacities[i] + (targetNebulaOpacities[i] - fromNebulaOpacities[i]) * ease;
        }
      }

      // Gently drift & twinkle 3D starfield backdrop
      if (starFieldGroup.visible) {
        farStars.rotation.y = elapsed * 0.014;
        twinkleStars.rotation.y = elapsed * 0.019;
        const tColAttr = twinkleGeo.getAttribute('color') as THREE.BufferAttribute;
        for (let i = 0; i < twinkleCount; i++) {
          const tm = twinkleMeta[i];
          const pulseVal = 0.55 + 0.45 * Math.sin(elapsed * tm.speed + tm.phase) + smoothedEnergy * 0.35;
          tColAttr.setXYZ(
            i,
            Math.min(1, twinkleBaseColors[i * 3] * pulseVal),
            Math.min(1, twinkleBaseColors[i * 3 + 1] * pulseVal),
            Math.min(1, twinkleBaseColors[i * 3 + 2] * pulseVal)
          );
        }
        tColAttr.needsUpdate = true;
        twinkleMat.size = 0.68 + smoothedEnergy * 0.24;
      }

      // Advance interactive floating firework sparks with pointer/controller ray swirl
      const fPosAttr = floatingSparkGeo.getAttribute('position') as THREE.BufferAttribute;
      const fColAttr = floatingSparkGeo.getAttribute('color') as THREE.BufferAttribute;
      const rayActive = !renderer.xr.isPresenting && pointerRayActive;
      for (let i = 0; i < floatingSparkCount; i++) {
        const sm = sparkMeta[i];
        sm.x += (sm.vx + Math.sin(elapsed * 0.9 + sm.phase) * 0.14) * dt * (1 + smoothedEnergy * 1.4);
        sm.y += sm.vy * dt * (1 + smoothedEnergy * 1.7);
        sm.z += (sm.vz + Math.cos(elapsed * 0.8 + sm.phase) * 0.14) * dt * (1 + smoothedEnergy * 1.4);

        if (sm.y > 7.6) {
          sm.y = 0.4;
          const ang = Math.random() * Math.PI * 2;
          const rad = 2.0 + Math.random() * 8.5;
          sm.x = Math.cos(ang) * rad;
          sm.z = Math.sin(ang) * rad;
        }

        // Interactive proximity glow & outward burst deflection near cursor/pointer ray
        let flare = 0;
        if (rayActive) {
          _sparkPos.set(sm.x, sm.y, sm.z);
          pointerRay.closestPointToPoint(_sparkPos, _rayClosest);
          const dist = _sparkPos.distanceTo(_rayClosest);
          if (dist < 1.65 && dist > 0.001) {
            _pushDir.subVectors(_sparkPos, _rayClosest).normalize();
            const force = (1.65 - dist) * 2.1;
            sm.x += _pushDir.x * force * dt;
            sm.y += _pushDir.y * force * dt;
            sm.z += _pushDir.z * force * dt;
            flare = (1.65 - dist) / 1.65;
          }
        }
        sm.excited = Math.max(flare, sm.excited - dt * 1.8);
        const bright = 0.62 + 0.35 * Math.sin(elapsed * 4.2 + sm.phase) + sm.excited * 1.1 + smoothedEnergy * 0.45;
        fPosAttr.setXYZ(i, sm.x, sm.y, sm.z);
        fColAttr.setXYZ(
          i,
          Math.min(1, sm.tint.r * bright + sm.excited * 0.35),
          Math.min(1, sm.tint.g * bright + sm.excited * 0.32),
          Math.min(1, sm.tint.b * bright + sm.excited * 0.15)
        );
      }
      fPosAttr.needsUpdate = true;
      fColAttr.needsUpdate = true;
      floatingSparkMat.size = 0.22 + smoothedEnergy * 0.1;

      // Auto-launch 3D fireworks every few seconds
      autoFireworkTimer += dt;
      if (autoFireworkTimer > (playingRef.current ? 2.1 : 3.2)) {
        autoFireworkTimer = 0;
        spawnFireworkBurst();
      }

      // WebXR controller raycasting + continuous sparkler trail when holding trigger
      if (renderer.xr.isPresenting) {
        let anyHit = false;
        for (let i = 0; i < controllers.length; i++) {
          const hit = raycastFromController(controllers[i]);
          if (hit) {
            anyHit = true;
            laserLines[i].scale.z = hit.distance;
            reticle.visible = true;
            reticle.position.copy(hit.point);
            if (hit.face) {
              _hitNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
              reticle.quaternion.setFromUnitVectors(_upAxis, _hitNormal);
            }
            if (activeTriggers[i]) {
              spawnSparklerAt(hit.point, 18);
            }
          } else {
            laserLines[i].scale.z = 8;
          }
        }
        if (!anyHit) reticle.visible = false;
      }

      if (reticle.visible) {
        const rs = 0.92 + Math.sin(elapsed * 9) * 0.12 + smoothedEnergy * 0.25;
        reticle.scale.setScalar(rs);
      }

      // Advance active interactive sparklers
      for (let i = sparklers.length - 1; i >= 0; i--) {
        const sp = sparklers[i];
        sp.age += dt;
        const attr = sp.points.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let j = 0; j < attr.count; j++) {
          const vx = sp.velocities[j * 3] * 0.96;
          const vy = sp.velocities[j * 3 + 1] * 0.96 - 4.4 * dt;
          const vz = sp.velocities[j * 3 + 2] * 0.96;
          sp.velocities[j * 3] = vx;
          sp.velocities[j * 3 + 1] = vy;
          sp.velocities[j * 3 + 2] = vz;
          attr.setXYZ(
            j,
            attr.getX(j) + vx * dt,
            attr.getY(j) + vy * dt,
            attr.getZ(j) + vz * dt
          );
        }
        attr.needsUpdate = true;
        const fade = Math.max(0, 1 - sp.age / sp.maxAge);
        sp.material.opacity = fade * (0.78 + 0.22 * Math.sin(elapsed * 32 + i));
        if (sp.age >= sp.maxAge) {
          scene.remove(sp.points);
          sp.points.geometry.dispose();
          sp.material.dispose();
          sparklers.splice(i, 1);
        }
      }

      // Advance active 3D firework bursts
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += dt;
        const attr = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let j = 0; j < attr.count; j++) {
          const vx = b.velocities[j * 3] * 0.985;
          const vy = b.velocities[j * 3 + 1] * 0.985 - 1.9 * dt;
          const vz = b.velocities[j * 3 + 2] * 0.985;
          b.velocities[j * 3] = vx;
          b.velocities[j * 3 + 1] = vy;
          b.velocities[j * 3 + 2] = vz;
          attr.setXYZ(
            j,
            attr.getX(j) + vx * dt,
            attr.getY(j) + vy * dt,
            attr.getZ(j) + vz * dt
          );
        }
        attr.needsUpdate = true;
        b.material.opacity = Math.max(0, 1 - b.age / b.maxAge);

        if (b.age >= b.maxAge) {
          scene.remove(b.points);
          b.points.geometry.dispose();
          b.material.dispose();
          bursts.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(tick);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.setAnimationLoop(null);
      if (currentXRSession) {
        void currentXRSession.end();
      }
      controls.dispose();
      for (const h of controllerHandlers) {
        h.ctrl.removeEventListener('selectstart', h.onSelectStart);
        h.ctrl.removeEventListener('selectend', h.onSelectEnd);
      }

      for (const sp of sparklers) {
        sp.points.geometry.dispose();
        sp.material.dispose();
      }
      laserGeo.dispose();
      laserMat.dispose();
      reticleGeo.dispose();
      reticleMat.dispose();
      reticleCoreGeo.dispose();
      reticleCoreMat.dispose();
      for (const b of bursts) {
        b.points.geometry.dispose();
        b.material.dispose();
      }
      floorGeo.dispose();
      floorMat.dispose();
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) {
        grid.material.forEach((m) => m.dispose());
      } else {
        grid.material.dispose();
      }
      baseTier.geometry.dispose();
      midTier.geometry.dispose();
      innerCap.geometry.dispose();
      lens.geometry.dispose();
      ledGeo.dispose();
      ledMat.dispose();
      metalDark.dispose();
      metalTrim.dispose();
      emitterMat.dispose();
      ringGeoA.dispose();
      ringMatA.dispose();
      ringGeoB.dispose();
      ringMatB.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      beamMoteGeo.dispose();
      beamMoteMat.dispose();
      isDisposed = true;
      applyDressTextureRef.current = null;
      holoPlaneGeo.dispose();
      holoPlaneMat.dispose();
      holoBackGhostMat.dispose();
      holoFrontRimMat.dispose();
      currentHoloTexture.dispose();
      bannerGeo.dispose();
      bannerMat.dispose();
      bannerTex.dispose();
      farStarGeo.dispose();
      farStarMat.dispose();
      twinkleGeo.dispose();
      twinkleMat.dispose();
      for (const ns of nebulaSprites) {
        ns.material.dispose();
      }
      floatingSparkGeo.dispose();
      floatingSparkMat.dispose();
      glowSpriteTex.dispose();
      auraGeo.dispose();
      auraMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [year, recipient, isHi]);

  const handleSwitchMode = async (next: 'vr' | 'mr') => {
    setXrMessage(null);
    if (xrActive && next !== xrMode) {
      await endXRRef.current?.();
    }
    setXrMode(next);
    if (next === 'mr') {
      if (arSupported === false) {
        await startCameraFeed();
      }
    } else {
      stopCameraFeed();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#02050c] text-white">
      {/* Optional real-world rear camera feed behind the transparent WebGL canvas for MR Pass-Through preview */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
          xrMode === 'mr' && cameraActive && !xrActive ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Dedicated isolated WebGL canvas container (no backdrop-filter over WebGL) */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {webglError && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#02050c] px-6 text-center">
          <p className="font-display text-3xl font-semibold text-white">
            {isHi ? '3D दृश्य उपलब्ध नहीं है' : '3D View Unavailable'}
          </p>
          <p className="max-w-md text-sm text-slate-300">{webglError}</p>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg px-5 py-2.5 text-sm font-semibold text-[#02050c]"
            style={{ backgroundColor: theme.accent }}
          >
            {isHi ? 'मुख्य मंच पर लौटें' : 'Back to Celebration Stage'}
          </button>
        </div>
      )}

      {/* Minimal top bar title & exit */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-4">
        <div>
          <p className="font-display text-xl font-semibold tracking-tight text-white">
            {xrMode === 'mr'
              ? isHi
                ? `मिक्स्ड रियलिटी पास-थ्रू · ${year}`
                : `Mixed Reality Pass-Through · ${year}`
              : isHi
                ? `वेबएक्सआर VR मंच · ${year}`
                : `WebXR VR Stage · ${year}`}
          </p>
          <p className="text-xs text-slate-300/90">
            {xrActive
              ? xrMode === 'mr'
                ? isHi
                  ? 'MR पास-थ्रू सक्रिय'
                  : 'Headset MR Pass-Through Active'
                : isHi
                  ? 'VR हेडसेट सक्रिय'
                  : 'Headset VR Active'
              : xrMode === 'mr'
                ? cameraActive
                  ? isHi
                    ? 'असली कमरे पर होलोग्राम प्रोजेक्ट · ड्रैग करके घुमाएँ'
                    : 'Live Room Pass-Through · Drag to position'
                  : arSupported
                    ? isHi
                      ? 'AR/MR हेडसेट तैयार · पास-थ्रू शुरू करें'
                      : 'MR Headset Ready · Launch Pass-Through'
                    : isHi
                      ? 'पारदर्शी होलोग्राम प्रीव्यू मोड'
                      : 'Transparent MR Preview Mode'
                : xrSupported
                  ? isHi
                    ? 'VR हेडसेट तैयार · चारों ओर देखने के लिए ड्रैग करें'
                    : 'VR Headset Ready · Drag to look around'
                  : isHi
                    ? '360° 3D प्रीव्यू मोड · चारों ओर देखने के लिए ड्रैग करें'
                    : '360° 3D Preview · Drag to orbit & zoom'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-[#060d1c]/92 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-white/50 hover:bg-[#0e1933]"
        >
          <X className="h-4 w-4" />
          <span>{isHi ? 'बाहर निकलें' : 'Exit View'}</span>
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (solid rgba surface, zero side occlusion) */}
      <div className="fixed bottom-5 left-1/2 z-10 flex w-[min(94vw,760px)] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 flex cursor-pointer items-center gap-1 rounded-t-lg border border-b-0 border-white/20 bg-[#060d1c]/92 px-3 py-1 text-[11px] font-medium text-slate-200 whitespace-nowrap hover:text-white"
        >
          {dockCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>
            {dockCollapsed
              ? isHi
                ? 'कंट्रोल दिखाएँ'
                : 'Show Controls'
              : isHi
                ? 'कंट्रोल छुपाएँ'
                : 'Hide Controls'}
          </span>
        </button>

        {!dockCollapsed && (
          <div className="flex w-full flex-wrap items-center justify-center gap-2.5 rounded-xl border border-white/20 bg-[#060d1c]/94 px-4 py-3">
            {/* VR vs Mixed Reality Pass-Through segmented toggle */}
            <div
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-black/40 p-0.5"
              role="group"
              aria-label={isHi ? 'रियलिटी मोड' : 'Reality mode'}
            >
              <button
                type="button"
                onClick={() => void handleSwitchMode('vr')}
                className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  xrMode === 'vr' ? 'bg-white/18 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Glasses className="h-3.5 w-3.5" />
                <span>{isHi ? 'VR मोड' : 'VR'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSwitchMode('mr')}
                className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  xrMode === 'mr' ? 'bg-white/18 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Camera className="h-3.5 w-3.5" style={xrMode === 'mr' ? { color: theme.accent } : undefined} />
                <span>{isHi ? 'MR पास-थ्रू' : 'MR Pass-Through'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (xrActive) {
                  void endXRRef.current?.();
                } else {
                  void startXRRef.current?.(xrMode);
                }
              }}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-[#02050c] whitespace-nowrap transition-transform hover:opacity-95 active:scale-95"
              style={{ backgroundColor: theme.accent }}
            >
              <Eye className="h-4 w-4" />
              <span>
                {xrActive
                  ? xrMode === 'mr'
                    ? isHi
                      ? 'MR बंद करें'
                      : 'Exit Headset MR'
                    : isHi
                      ? 'हेडसेट VR बंद करें'
                      : 'Exit Headset VR'
                  : xrMode === 'mr'
                    ? isHi
                      ? 'MR पास-थ्रू शुरू करें'
                      : 'Enter Pass-Through'
                    : isHi
                      ? 'VR हेडसेट में देखें'
                      : 'Enter Headset VR'}
              </span>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-white/18"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              <span>{isPlaying ? (isHi ? 'संगीत रोकें' : 'Pause Music') : (isHi ? 'संगीत चलाएँ' : 'Play Music')}</span>
            </button>

            <button
              type="button"
              onClick={() => launchFireworkRef.current?.()}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-white/18"
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accentSoft }} />
              <span>{isHi ? '3D आतिशबाज़ी' : 'Launch 3D Fireworks'}</span>
            </button>

            <button
              type="button"
              aria-pressed={gyro.active}
              onClick={() => void gyro.toggle(isHi)}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                borderColor: gyro.active ? `${theme.accent}bb` : 'rgba(255,255,255,0.2)',
                backgroundColor: gyro.active ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)',
                color: '#ffffff',
              }}
              title={isHi ? 'फ़ोन झुकाकर 360° 3D देखें' : 'Tilt phone hands-free to orbit hologram'}
            >
              <Compass className="h-3.5 w-3.5" style={gyro.active ? { color: theme.accent } : undefined} />
              <span>{gyro.active ? (isHi ? 'गायरो चालू' : 'Gyro On') : isHi ? 'गायरो' : 'Gyro Tilt'}</span>
            </button>
            {gyro.notice && (
              <p className="w-full text-center text-[11px] text-amber-200/85">{gyro.notice}</p>
            )}

            {/* 3D Starfield Backdrop Color Customization Panel */}
            <div
              className="flex w-full flex-wrap items-center justify-center gap-2 border-t border-white/12 pt-2.5"
              role="group"
              aria-label={isHi ? '3D तारामंडल रंग थीम' : '3D starfield color palette'}
            >
              <span className="mr-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-300 whitespace-nowrap">
                <Palette className="h-3.5 w-3.5" style={{ color: theme.accentSoft }} />
                <span>{isHi ? 'तारामंडल रंग:' : 'Starfield Backdrop:'}</span>
              </span>

              {STARFIELD_PALETTES.map((palette) => {
                const active = starfieldPreset === palette.id;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => {
                      setStarfieldPreset(palette.id);
                      if (xrMode === 'mr') {
                        void handleSwitchMode('vr');
                      }
                    }}
                    aria-pressed={active}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-500 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                      active
                        ? 'bg-white/14 text-white'
                        : 'border-white/12 bg-black/30 text-slate-300 hover:border-white/30 hover:text-white'
                    }`}
                    style={
                      active
                        ? {
                            borderColor: `${palette.accentHex}99`,
                            boxShadow: `0 0 18px -6px ${palette.accentHex}`,
                          }
                        : undefined
                    }
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                      style={{ background: palette.swatch }}
                    />
                    <span>{isHi ? palette.labelHi : palette.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* Holographic Dress Switcher inside VR Bottom Dock */}
            {onDressChange && (
              <div
                className="flex w-full flex-wrap items-center justify-center gap-1.5 border-t border-white/12 pt-2.5"
                role="group"
                aria-label={isHi ? '3D ड्रेस बदलें' : 'Change 3D dress outfit'}
              >
                <span className="mr-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-300 whitespace-nowrap">
                  <Shirt className="h-3.5 w-3.5" style={{ color: activeDress.accentHex }} />
                  <span>{isHi ? 'ड्रेस:' : 'Outfit:'}</span>
                </span>
                {DRESS_PRESETS.map((dress) => {
                  const active = activeDress.id === dress.id;
                  return (
                    <button
                      key={dress.id}
                      type="button"
                      onClick={() => {
                        onClearOverride?.();
                        onDressChange(dress.id);
                      }}
                      aria-pressed={active}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                        active
                          ? 'bg-white/14 text-white'
                          : 'border-white/12 bg-black/30 text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                      style={
                        active
                          ? {
                              borderColor: `${dress.accentHex}99`,
                              boxShadow: `0 0 14px -5px ${dress.accentHex}`,
                            }
                          : undefined
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                        style={{ background: dress.swatch }}
                      />
                      <span>{isHi ? dress.labelHi : dress.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {xrMessage && (
              <p className="w-full pt-1 text-center text-[11px] text-amber-300">{xrMessage}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
