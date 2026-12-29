import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Binary,
  BookOpen,
  Box,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Frame,
  Gauge,
  Gift,
  Glasses,
  Globe,
  Heart,
  Layers,
  Pause,
  Play,
  Rotate3d,
  Scan,
  ScanLine,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  SunMedium,
  Volume2,
  VolumeX,
  Wand2,
  Zap,
} from 'lucide-react';
import { musicEngine } from './audio/musicEngine';
import { AmbientEdgeGlow } from './components/AmbientEdgeGlow';
import { FireworksCanvas, type FireworksCanvasHandle } from './components/FireworksCanvas';
import { GiftIntroOverlay } from './components/GiftIntroOverlay';
import { HologramStage } from './components/HologramStage';
import { HolographicSnowfall } from './components/HolographicSnowfall';
import { MatrixNeonRain } from './components/MatrixNeonRain';
import { MusicConsole } from './components/MusicConsole';
import { VoiceGreetingControl } from './components/VoiceGreetingControl';
import { WelcomeGirlsStudio } from './components/WelcomeGirlsStudio';
import { WishCardCreator } from './components/WishCardCreator';
import {
  clampDressShade,
  DEFAULT_DRESS_SHADE,
  DRESS_PRESETS,
  HOLO_THEMES,
  WISH_PRESETS,
  type AuraIntensity,
  type DressId,
  type DressShadeConfig,
  type FestiveSymbolMode,
  type GreetingCardData,
  type HoloThemeId,
  type Language,
  type NeonBorderConfig,
  type NeonBorderStyle,
  type TrackId,
  type TrailShape,
  type WishCategory,
} from './types';

const WebXRVRModal = lazy(() =>
  import('./components/WebXRVRModal').then((m) => ({ default: m.WebXRVRModal }))
);

const DressShowcaseModal = lazy(() =>
  import('./components/DressShowcaseModal').then((m) => ({ default: m.DressShowcaseModal }))
);

function computeTargetYear(): number {
  const now = new Date();
  // Celebrate the current year on Jan 1–2; otherwise count down to next Jan 1
  if (now.getMonth() === 0 && now.getDate() <= 2) {
    return now.getFullYear();
  }
  return now.getFullYear() + 1;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function getTimeRemaining(targetYear: number): TimeRemaining {
  const target = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, arrived: false };
}

function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

function loadInitialCard(): GreetingCardData {
  const defaults: GreetingCardData = {
    recipient: '',
    sender: '',
    message: WISH_PRESETS[0].bodyHi,
    theme: 'sapphire',
    lang: 'hi',
    dress: 'sapphire',
    dressShade: { ...DEFAULT_DRESS_SHADE },
  };

  if (typeof window === 'undefined') return defaults;

  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang') === 'hi' ? 'hi' : params.get('lang') === 'en' ? 'en' : null;
    const paramTheme = params.get('theme') as HoloThemeId | null;
    const validTheme: HoloThemeId =
      paramTheme && paramTheme in HOLO_THEMES ? paramTheme : defaults.theme;
    const paramDress = params.get('dress') as DressId | null;
    const isValidDress = (id?: string | null): id is DressId =>
      Boolean(id && DRESS_PRESETS.some((d) => d.id === id));

    const savedRaw = window.localStorage.getItem('holo-new-year-card');
    const saved = savedRaw ? (JSON.parse(savedRaw) as Partial<GreetingCardData>) : {};

    const hasShadeParams = params.has('hue') || params.has('sat');
    const resolvedShade: DressShadeConfig = hasShadeParams
      ? clampDressShade({
          hue: params.has('hue') ? Number(params.get('hue')) : 0,
          saturation: params.has('sat') ? Number(params.get('sat')) : 100,
        })
      : params.has('dress')
        ? { ...DEFAULT_DRESS_SHADE }
        : clampDressShade(saved.dressShade);

    const lang: Language = paramLang ?? (saved.lang === 'en' ? 'en' : 'hi');
    return {
      recipient: params.get('to') ?? saved.recipient ?? '',
      sender: params.get('from') ?? saved.sender ?? '',
      message:
        params.get('msg') ??
        saved.message ??
        (lang === 'hi' ? WISH_PRESETS[0].bodyHi : WISH_PRESETS[0].bodyEn),
      theme: paramTheme && paramTheme in HOLO_THEMES ? validTheme : saved.theme && saved.theme in HOLO_THEMES ? saved.theme : 'sapphire',
      lang,
      dress: isValidDress(paramDress)
        ? paramDress
        : isValidDress(saved.dress)
          ? saved.dress
          : 'sapphire',
      dressShade: resolvedShade,
    };
  } catch {
    return defaults;
  }
}

const DEFAULT_NEON_BORDER: NeonBorderConfig = {
  style: 'pulse',
  color: 'theme',
  intensity: 'bright',
};

function loadInitialNeonBorder(): NeonBorderConfig {
  if (typeof window === 'undefined') return DEFAULT_NEON_BORDER;
  try {
    const raw = window.localStorage.getItem('holo-neon-border');
    if (!raw) return DEFAULT_NEON_BORDER;
    const parsed = JSON.parse(raw) as Partial<NeonBorderConfig>;
    const validStyles = ['off', 'pulse', 'prism', 'corners'];
    const validColors = ['theme', 'cyan', 'magenta', 'gold', 'emerald'];
    const validIntensities = ['soft', 'bright', 'ultra'];
    return {
      style: validStyles.includes(parsed.style ?? '') ? (parsed.style as NeonBorderStyle) : 'pulse',
      color: validColors.includes(parsed.color ?? '')
        ? (parsed.color as NeonBorderConfig['color'])
        : 'theme',
      intensity: validIntensities.includes(parsed.intensity ?? '')
        ? (parsed.intensity as NeonBorderConfig['intensity'])
        : 'bright',
    };
  } catch {
    return DEFAULT_NEON_BORDER;
  }
}

export default function App() {
  const targetYear = useMemo(() => computeTargetYear(), []);
  const fireworksRef = useRef<FireworksCanvasHandle | null>(null);

  const [card, setCard] = useState<GreetingCardData>(() => loadInitialCard());
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackId, setTrackId] = useState<TrackId>('auld');
  const [volume, setVolume] = useState(0.65);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [autoFireworks, setAutoFireworks] = useState(true);
  const [scanlinesEnabled, setScanlinesEnabled] = useState(true);
  const [beamEnabled, setBeamEnabled] = useState(true);
  const [edgeGlowEnabled, setEdgeGlowEnabled] = useState(true);
  const [neonBorder, setNeonBorder] = useState<NeonBorderConfig>(() => loadInitialNeonBorder());
  const lastBorderStyleRef = useRef<Exclude<NeonBorderStyle, 'off'>>(
    neonBorder.style !== 'off' ? neonBorder.style : 'pulse'
  );
  const [chromaticEnabled, setChromaticEnabled] = useState(false);
  const [glitchEnabled, setGlitchEnabled] = useState(false);
  const [matrixRainEnabled, setMatrixRainEnabled] = useState(false);
  const [snowfallEnabled, setSnowfallEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('holo-snowfall-enabled');
      if (saved === '0') return false;
      if (saved === '1') return true;
    } catch {
      // Ignore storage access errors
    }
    return true;
  });
  const [parallaxEnabled, setParallaxEnabled] = useState(true);
  const [spectrumEnabled, setSpectrumEnabled] = useState(true);
  const [fxSpeed, setFxSpeed] = useState<number>(() => {
    if (typeof window === 'undefined') return 1;
    try {
      const saved = Number(window.localStorage.getItem('holo-fx-speed'));
      if (Number.isFinite(saved) && saved >= 0.25 && saved <= 2.5) return saved;
    } catch {
      // Ignore storage access errors
    }
    return 1;
  });
  const [auraIntensity, setAuraIntensity] = useState<AuraIntensity>('balanced');
  const [symbolMode, setSymbolMode] = useState<FestiveSymbolMode>('all');
  const [trailShape, setTrailShape] = useState<TrailShape>(() => {
    if (typeof window === 'undefined') return 'sparks';
    try {
      const saved = window.localStorage.getItem('holo-trail-shape');
      if (saved === 'stars' || saved === 'hearts' || saved === 'sparks') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'sparks';
  });
  const [audioReactive, setAudioReactive] = useState(true);
  const stageGridRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const parallaxRef = useRef(parallaxEnabled);
  parallaxRef.current = parallaxEnabled;
  const [audioEnergy, setAudioEnergy] = useState(0);
  const [speakingEnergy, setSpeakingEnergy] = useState(0);
  const [showGiftIntro, setShowGiftIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('gift') === '1';
  });
  const [showVRMode, setShowVRMode] = useState(false);
  const [vrOverrideImage, setVrOverrideImage] = useState<string | null>(null);
  const [showDressGallery, setShowDressGallery] = useState(false);
  const [wishCategory, setWishCategory] = useState<WishCategory>('all');
  const [customTrackName, setCustomTrackName] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);

  const [timeLeft, setTimeLeft] = useState<TimeRemaining>(() => getTimeRemaining(targetYear));
  const [previewSeconds, setPreviewSeconds] = useState<number | null>(null);
  const [finaleActive, setFinaleActive] = useState(false);

  const theme = HOLO_THEMES[card.theme];
  const isHi = card.lang === 'hi';

  // Persist greeting preferences quietly in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem('holo-new-year-card', JSON.stringify(card));
    } catch {
      // Ignore storage quota issues
    }
    document.documentElement.lang = card.lang;
    document.documentElement.style.setProperty('--holo-accent', theme.accent);
    document.documentElement.style.setProperty('--holo-secondary', theme.secondary);
  }, [card, theme]);

  // Persist mouse trail shape choice
  useEffect(() => {
    try {
      window.localStorage.setItem('holo-trail-shape', trailShape);
    } catch {
      // Ignore storage access errors
    }
  }, [trailShape]);

  // Persist winter snowfall overlay toggle
  useEffect(() => {
    try {
      window.localStorage.setItem('holo-snowfall-enabled', snowfallEnabled ? '1' : '0');
    } catch {
      // Ignore storage access errors
    }
  }, [snowfallEnabled]);

  // Persist neon border glow customization cleanly in localStorage
  useEffect(() => {
    if (neonBorder.style !== 'off') {
      lastBorderStyleRef.current = neonBorder.style;
    }
    try {
      window.localStorage.setItem('holo-neon-border', JSON.stringify(neonBorder));
    } catch {
      // Ignore storage quota issues
    }
  }, [neonBorder]);

  useEffect(() => {
    try {
      window.localStorage.setItem('holo-fx-speed', String(fxSpeed));
    } catch {
      // Ignore storage quota issues
    }
  }, [fxSpeed]);

  const handleToggleNeonBorder = useCallback(() => {
    setNeonBorder((prev) => ({
      ...prev,
      style: prev.style === 'off' ? lastBorderStyleRef.current : 'off',
    }));
  }, []);

  const handleSelectDress = useCallback((id: DressId) => {
    setCard((prev) => {
      if (prev.dress === id) return prev;
      musicEngine.playDressChangeShimmer();
      return { ...prev, dress: id };
    });
  }, []);

  const handleMatchTheme = useCallback((themeId: HoloThemeId) => {
    setCard((prev) => ({ ...prev, theme: themeId }));
  }, []);

  const handleApplyDressFromGallery = useCallback(
    (id: DressId, matchTheme?: HoloThemeId, shade?: DressShadeConfig) => {
      setCard((prev) => {
        const nextShade = shade ? clampDressShade(shade) : clampDressShade(prev.dressShade);
        const prevShade = clampDressShade(prev.dressShade);
        const shadeChanged =
          prevShade.hue !== nextShade.hue || prevShade.saturation !== nextShade.saturation;
        if (prev.dress !== id || shadeChanged) {
          musicEngine.playDressChangeShimmer();
        }
        return {
          ...prev,
          dress: id,
          theme: matchTheme ?? prev.theme,
          dressShade: nextShade,
        };
      });
      fireworksRef.current?.launchSalvo(2);
    },
    []
  );

  // Gentle full-stage 3D mouse parallax tilt so the entire stage container responds to cursor motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      if (!parallaxRef.current || prefersReduced) {
        targetX = 0;
        targetY = 0;
        return;
      }
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetX = Math.max(-1, Math.min(1, (e.clientX / w - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, (e.clientY / h - 0.5) * 2));
    };

    const handleReset = () => {
      targetX = 0;
      targetY = 0;
    };

    const tick = () => {
      if (!parallaxRef.current || prefersReduced) {
        targetX = 0;
        targetY = 0;
      }

      curX += (targetX - curX) * 0.085;
      curY += (targetY - curY) * 0.085;

      const nx = Math.abs(curX) < 0.0008 ? 0 : curX;
      const ny = Math.abs(curY) < 0.0008 ? 0 : curY;

      if (stageGridRef.current) {
        if (nx === 0 && ny === 0) {
          stageGridRef.current.style.transform = '';
        } else {
          stageGridRef.current.style.transform = `perspective(1500px) rotateX(${(-ny * 2.1).toFixed(3)}deg) rotateY(${(nx * 2.5).toFixed(3)}deg) translate3d(${(nx * 5).toFixed(2)}px, ${(ny * 4).toFixed(2)}px, 0)`;
        }
      }

      if (heroCopyRef.current) {
        if (nx === 0 && ny === 0) {
          heroCopyRef.current.style.transform = '';
        } else {
          heroCopyRef.current.style.transform = `translate3d(${(nx * 8).toFixed(2)}px, ${(ny * 6).toFixed(2)}px, 24px)`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', handleReset);
    window.addEventListener('blur', handleReset);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      document.documentElement.removeEventListener('pointerleave', handleReset);
      window.removeEventListener('blur', handleReset);
    };
  }, []);

  // Live countdown ticker
  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft(getTimeRemaining(targetYear));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetYear]);

  // Dramatic countdown preview to midnight finale
  useEffect(() => {
    if (previewSeconds === null) return;
    if (previewSeconds <= 0) {
      setPreviewSeconds(null);
      setFinaleActive(true);
      musicEngine.playMidnightChime();
      fireworksRef.current?.launchSalvo(9);
      fireworksRef.current?.triggerConfetti();
      fireworksRef.current?.launchWordBurst(card.recipient.trim() || String(targetYear));
      if (!isPlaying) {
        musicEngine.start(trackId);
        setIsPlaying(true);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setPreviewSeconds((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [previewSeconds, isPlaying, trackId, card.recipient, targetYear]);

  // Clear finale banner cleanly after 7.5 seconds
  useEffect(() => {
    if (!finaleActive) return;
    const timer = window.setTimeout(() => setFinaleActive(false), 7500);
    return () => window.clearTimeout(timer);
  }, [finaleActive]);

  // Sample audio energy smoothly to pulse the hologram glow halo
  useEffect(() => {
    if (!isPlaying) {
      setAudioEnergy(0);
      return;
    }
    let raf = 0;
    const tick = () => {
      const { energy } = musicEngine.getVisualizerData();
      setAudioEnergy(energy);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [isPlaying]);

  useEffect(() => {
    return () => musicEngine.dispose();
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      musicEngine.stop();
      setIsPlaying(false);
    } else {
      musicEngine.setVolume(volume);
      musicEngine.setSfxEnabled(sfxEnabled);
      musicEngine.start(trackId);
      setIsPlaying(true);
      fireworksRef.current?.launchSalvo(3);
    }
  }, [isPlaying, trackId, volume, sfxEnabled]);

  const handleSelectTrack = useCallback((id: TrackId) => {
    setTrackId(id);
    musicEngine.setVolume(volume);
    musicEngine.setSfxEnabled(sfxEnabled);
    musicEngine.start(id);
    setIsPlaying(true);
  }, [volume, sfxEnabled]);

  const handleVolumeChange = useCallback((val: number) => {
    setVolume(val);
    musicEngine.setVolume(val);
  }, []);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      musicEngine.setSfxEnabled(next);
      return next;
    });
  }, []);

  const handleUploadAudio = useCallback(
    (file: File) => {
      const displayName = musicEngine.loadCustomAudio(file);
      setCustomTrackName(displayName);
      setTrackId('custom');
      musicEngine.setVolume(volume);
      musicEngine.setSfxEnabled(sfxEnabled);
      musicEngine.start('custom');
      setIsPlaying(true);
      fireworksRef.current?.launchSalvo(4);
    },
    [volume, sfxEnabled]
  );

  const handleRemoveCustomAudio = useCallback(() => {
    const wasPlayingCustom = trackId === 'custom' && isPlaying;
    musicEngine.clearCustomAudio();
    setCustomTrackName(null);
    setTrackId('auld');
    if (wasPlayingCustom) {
      setIsPlaying(false);
    }
  }, [trackId, isPlaying]);

  const handleToggleLang = useCallback(() => {
    setCard((prev) => {
      const nextLang: Language = prev.lang === 'en' ? 'hi' : 'en';
      const defaultEn = WISH_PRESETS[0].bodyEn;
      const defaultHi = WISH_PRESETS[0].bodyHi;
      const shouldSwapDefault =
        !prev.message.trim() || prev.message === defaultEn || prev.message === defaultHi;
      return {
        ...prev,
        lang: nextLang,
        message: shouldSwapDefault ? (nextLang === 'hi' ? defaultHi : defaultEn) : prev.message,
      };
    });
  }, []);

  const handleStageClick = useCallback((x: number, y: number) => {
    fireworksRef.current?.launchBurst(x, y);
  }, []);

  const handleLaunchCelebration = useCallback(() => {
    fireworksRef.current?.launchSalvo(5);
  }, []);

  const handleSkyNameShow = useCallback(() => {
    const label = card.recipient.trim() || String(targetYear);
    fireworksRef.current?.launchWordBurst(label);
    fireworksRef.current?.launchSalvo(3);
  }, [card.recipient, targetYear]);

  const handleUnlockGift = useCallback(() => {
    musicEngine.playPowerOnSweep();
    musicEngine.playShockwavePop();
    musicEngine.setVolume(volume);
    musicEngine.setSfxEnabled(sfxEnabled);

    window.setTimeout(() => {
      setShowGiftIntro(false);
      musicEngine.start(trackId);
      setIsPlaying(true);
      fireworksRef.current?.triggerConfetti();
      fireworksRef.current?.launchSalvo(6);
      fireworksRef.current?.launchWordBurst(card.recipient.trim() || String(targetYear));
    }, 680);
  }, [card.recipient, targetYear, trackId, volume, sfxEnabled]);

  const handlePreviewMidnight = useCallback(() => {
    setFinaleActive(false);
    setPreviewSeconds(5);
    fireworksRef.current?.launchSalvo(2);
  }, []);

  const countdownUnits = [
    { value: timeLeft.days, label: isHi ? 'दिन' : 'Days' },
    { value: timeLeft.hours, label: isHi ? 'घंटे' : 'Hours' },
    { value: timeLeft.minutes, label: isHi ? 'मिनट' : 'Minutes' },
    { value: timeLeft.seconds, label: isHi ? 'सेकंड' : 'Seconds' },
  ];

  return (
    <div className="relative min-h-screen bg-[#02050c] text-[#eaf3ff]">
      <AmbientEdgeGlow
        theme={theme}
        isPlaying={isPlaying}
        enabled={edgeGlowEnabled}
        speakingEnergy={speakingEnergy}
      />

      {showGiftIntro && (
        <GiftIntroOverlay
          theme={theme}
          year={targetYear}
          recipient={card.recipient}
          sender={card.sender}
          lang={card.lang}
          onUnlock={handleUnlockGift}
        />
      )}

      {showVRMode && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050c] text-sm text-sky-200">
              {isHi ? '3D VR मंच लोड हो रहा है...' : 'Loading 3D VR stage...'}
            </div>
          }
        >
          <WebXRVRModal
            theme={theme}
            lang={card.lang}
            year={targetYear}
            recipient={card.recipient}
            dressId={card.dress ?? 'sapphire'}
            overrideImagePath={vrOverrideImage}
            onClearOverride={() => setVrOverrideImage(null)}
            onDressChange={handleSelectDress}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            onClose={() => {
              setShowVRMode(false);
              setVrOverrideImage(null);
            }}
          />
        </Suspense>
      )}

      {showDressGallery && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050c] text-sm text-sky-200">
              {isHi ? '3D ड्रेस गैलरी लोड हो रही है...' : 'Loading 3D dress gallery...'}
            </div>
          }
        >
          <DressShowcaseModal
            currentDressId={card.dress ?? 'sapphire'}
            currentDressShade={card.dressShade}
            theme={theme}
            lang={card.lang}
            onApplyDress={handleApplyDressFromGallery}
            onClose={() => setShowDressGallery(false)}
          />
        </Suspense>
      )}

      {/* Fixed subtle top bar adhering strictly to the 3-zone contract */}
      <header className="sticky top-0 z-40 h-14 border-b border-white/[0.08] bg-[#02050c]/82 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-6 lg:px-10">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#stage"
            className="font-display text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            New Year {targetYear}
          </a>

          {/* Zone 2: 4 single-line text nav links */}
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#stage" className="whitespace-nowrap shrink-0 transition-colors hover:text-white">
              {isHi ? 'मंच' : 'Stage'}
            </a>
            <a href="#music" className="whitespace-nowrap shrink-0 transition-colors hover:text-white">
              {isHi ? 'संगीत' : 'Music'}
            </a>
            <a href="#wishes" className="whitespace-nowrap shrink-0 transition-colors hover:text-white">
              {isHi ? 'शुभकामनाएँ' : 'Wishes'}
            </a>
            <a href="#create" className="whitespace-nowrap shrink-0 transition-colors hover:text-white">
              {isHi ? 'कार्ड बनाएँ' : 'Create Card'}
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handleTogglePlay}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold text-[#02050c] whitespace-nowrap shrink-0 transition-transform duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 active:scale-[0.97]"
            style={{ backgroundColor: theme.accent }}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            <span>{isPlaying ? (isHi ? 'संगीत रोकें' : 'Pause Music') : (isHi ? 'संगीत चलाएँ' : 'Play Music')}</span>
          </button>
        </div>
      </header>

      {/* Hero Stage: Full-viewport interactive hologram + live fireworks canvas */}
      <main>
        <section
          id="stage"
          onPointerMove={(e) => fireworksRef.current?.spawnTrail(e.clientX, e.clientY)}
          className="relative flex min-h-[calc(100vh-56px)] w-full items-center overflow-hidden"
        >
          {/* Full-bleed live fireworks & hologram dust canvas */}
          <FireworksCanvas
            ref={fireworksRef}
            theme={theme}
            autoFireworks={autoFireworks}
            isPlaying={isPlaying}
            speed={fxSpeed}
            trailShape={trailShape}
          />

          {/* Optional Matrix neon digital rain overlay behind foreground controls */}
          {matrixRainEnabled && (
            <MatrixNeonRain
              theme={theme}
              energy={audioEnergy}
              isPlaying={isPlaying}
            />
          )}

          {/* Optional gentle holographic winter snowfall particle overlay */}
          {snowfallEnabled && (
            <HolographicSnowfall
              theme={theme}
              energy={audioEnergy}
              isPlaying={isPlaying}
              speed={fxSpeed}
            />
          )}

          {/* Subtle bottom fade merging hero seamlessly into midnight sections below */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#02050c] to-transparent"
          />

          <div
            ref={stageGridRef}
            className="relative z-10 mx-auto grid w-full max-w-[1280px] gap-10 px-6 py-10 will-change-transform lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-10 lg:py-12"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Left / Dominant Focal Anchor: 3D Holographic Portrait */}
            <div className="order-1 lg:order-1 lg:col-span-7" style={{ transformStyle: 'preserve-3d' }}>
              <HologramStage
                theme={theme}
                scanlinesEnabled={scanlinesEnabled}
                beamEnabled={beamEnabled}
                chromaticEnabled={chromaticEnabled}
                glitchEnabled={glitchEnabled}
                parallaxEnabled={parallaxEnabled}
                spectrumEnabled={spectrumEnabled}
                auraIntensity={auraIntensity}
                symbolMode={symbolMode}
                audioReactive={audioReactive}
                energy={audioEnergy}
                speakingEnergy={speakingEnergy}
                isPlaying={isPlaying}
                onAuraIntensityChange={setAuraIntensity}
                onSymbolModeChange={setSymbolMode}
                onAudioReactiveChange={setAudioReactive}
                neonBorder={neonBorder}
                onNeonBorderChange={setNeonBorder}
                sparkSpeed={fxSpeed}
                onSparkSpeedChange={setFxSpeed}
                dressId={card.dress ?? 'sapphire'}
                dressShade={card.dressShade}
                onDressChange={handleSelectDress}
                onMatchTheme={handleMatchTheme}
                onOpenDressGallery={() => setShowDressGallery(true)}
                onStageClick={handleStageClick}
                onTrailMove={(x, y) => fireworksRef.current?.spawnTrail(x, y)}
                trailShape={trailShape}
                onTrailShapeChange={setTrailShape}
                recipient={card.recipient}
                lang={card.lang}
              />
            </div>

            {/* Right Column: Greeting Typography, Live Countdown, Music & Holo Controls */}
            <div
              ref={heroCopyRef}
              className="order-2 flex flex-col gap-6 will-change-transform lg:order-2 lg:col-span-5"
            >
              <div>
                <p className="text-xs font-medium tracking-wide text-slate-300/80">
                  {isHi ? `होलोग्राफिक उत्सव · ${targetYear}` : `Holographic Celebration · ${targetYear}`}
                </p>

                <h1
                  className="mt-3 font-display font-semibold leading-[1.06] tracking-tight text-white"
                  style={{
                    fontSize: 'clamp(2.5rem, 4.4vw, 4.25rem)',
                    textWrap: 'balance',
                    textShadow: `0 0 42px rgba(${theme.glowRgb}, 0.28)`,
                  }}
                >
                  {finaleActive || timeLeft.arrived
                    ? isHi
                      ? `नव वर्ष ${targetYear} मुबारक`
                      : `Welcome ${targetYear}!`
                    : isHi
                      ? `नव वर्ष ${targetYear} की हार्दिक शुभकामनाएँ`
                      : `Happy New Year ${targetYear}`}
                </h1>

                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-200/85">
                  {card.message || (isHi ? WISH_PRESETS[0].bodyHi : WISH_PRESETS[0].bodyEn)}
                </p>
              </div>

              {/* Dramatic Countdown Display (tabular-nums) */}
              <div className="border-y border-white/12 py-5">
                {previewSeconds !== null ? (
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        {isHi ? 'मध्यरात्रि आतिशबाज़ी शुरू होने में...' : 'Midnight finale launching in'}
                      </p>
                      <p
                        className="mt-1 font-mono text-5xl font-semibold tabular-nums"
                        style={{ color: theme.accentSoft }}
                      >
                        00:0{previewSeconds}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewSeconds(null)}
                      className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      {isHi ? 'रद्द करें' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-3">
                    {countdownUnits.map((unit) => (
                      <div key={unit.label} className="text-left">
                        <p
                          className="font-mono text-3xl font-semibold tabular-nums text-white sm:text-4xl"
                          style={{ textShadow: `0 0 22px rgba(${theme.glowRgb}, 0.25)` }}
                        >
                          {pad2(unit.value)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">{unit.label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Clean Primary Actions + One-Tap Language Switch */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-[#02050c] whitespace-nowrap transition-transform duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 active:scale-[0.98]"
                  style={{
                    backgroundColor: theme.accent,
                    boxShadow: `0 0 28px -4px rgba(${theme.glowRgb}, 0.55)`,
                  }}
                >
                  {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
                  <span>
                    {isPlaying
                      ? isHi
                        ? 'संगीत रोकें'
                        : 'Pause Music'
                      : isHi
                        ? 'संगीत चलाएँ'
                        : 'Play Music'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleLaunchCelebration}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors hover:border-white/35 hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <Sparkles className="h-4 w-4" style={{ color: theme.accentSoft }} />
                  <span>{isHi ? 'आतिशबाज़ी' : 'Fireworks'}</span>
                </button>
              </div>

              {/* Single Collapsible Controls Bar + Language Toggle */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setControlsOpen((v) => !v)}
                  aria-expanded={controlsOpen}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-white/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                  <span>{isHi ? 'प्रभाव और विकल्प' : 'Effects & Options'}</span>
                  {controlsOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleLang}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <Globe className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                  <span>{isHi ? 'English' : 'हिंदी'}</span>
                </button>
              </div>

              {controlsOpen && (
                <div className="flex flex-col gap-4 rounded-xl border border-white/12 bg-[#070e1d]/85 p-4 backdrop-blur-sm">
                  {/* Extra Celebration Modes */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSkyNameShow}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-white/35 hover:bg-white/[0.1]"
                    >
                      <Wand2 className="h-3.5 w-3.5" style={{ color: theme.accentSoft }} />
                      <span>
                        {isHi
                          ? card.recipient.trim()
                            ? 'नाम वाली आतिशबाज़ी'
                            : 'आकाश में 2027'
                          : card.recipient.trim()
                            ? 'Sky Name Burst'
                            : 'Sky 2027 Burst'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePreviewMidnight}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-white/35 hover:text-white"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{isHi ? 'मिडनाइट प्रीव्यू' : 'Preview Midnight'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowGiftIntro(true)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-white/35 hover:text-white"
                    >
                      <Gift className="h-3.5 w-3.5" style={{ color: theme.accentSoft }} />
                      <span>{isHi ? 'गिफ़्ट इंट्रो' : 'Gift Intro'}</span>
                    </button>

                    <a
                      href="#welcome-girls"
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-white/35 hover:bg-white/[0.1]"
                    >
                      <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                      <span>{isHi ? 'वेलकम गर्ल्स' : 'Welcome Girls'}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setShowVRMode(true)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/[0.07] px-3 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-white/45 hover:bg-white/[0.14]"
                    >
                      <Glasses className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                      <span>{isHi ? 'VR / MR मोड' : 'Enter VR Mode'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowDressGallery(true)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/[0.07] px-3 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-white/45 hover:bg-white/[0.14]"
                    >
                      <Rotate3d className="h-3.5 w-3.5" style={{ color: theme.accentSoft }} />
                      <span>{isHi ? '3D ड्रेस गैलरी' : '3D Dress Gallery'}</span>
                    </button>
                  </div>

                  {/* Glow theme swatches */}
                  <div className="flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-3 text-xs">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      {isHi ? 'ग्लो रंग:' : 'Glow Color:'}
                    </span>
                    <div className="flex items-center gap-2">
                      {(Object.keys(HOLO_THEMES) as HoloThemeId[]).map((id) => {
                        const t = HOLO_THEMES[id];
                        const active = card.theme === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setCard((prev) => ({ ...prev, theme: id }))}
                            aria-label={isHi ? t.labelHi : t.labelEn}
                            title={isHi ? t.labelHi : t.labelEn}
                            className={`h-5 w-5 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${t.swatchClass} ${
                              active ? 'scale-110 border-white' : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Cleanly grouped visual & projection toggles */}
                  <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 text-xs sm:grid-cols-2">
                    {/* Group 1: Projection & 3D Optics */}
                    <div className="rounded-lg border border-white/8 bg-black/25 p-2.5">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {isHi ? 'प्रोजेक्शन और 3D' : 'Projection & 3D'}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <button
                          type="button"
                          aria-pressed={parallaxEnabled}
                          onClick={() => setParallaxEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            parallaxEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Box className="h-3.5 w-3.5" style={parallaxEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? '3D टिल्ट' : '3D Tilt'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={scanlinesEnabled}
                          onClick={() => setScanlinesEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            scanlinesEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <ScanLine className="h-3.5 w-3.5" style={scanlinesEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'स्कैनलाइन' : 'Scanlines'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={beamEnabled}
                          onClick={() => setBeamEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            beamEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <SunMedium className="h-3.5 w-3.5" style={beamEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'लाइट बीम' : 'Light Sweep'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={neonBorder.style !== 'off'}
                          onClick={handleToggleNeonBorder}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            neonBorder.style !== 'off' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Scan
                            className="h-3.5 w-3.5"
                            style={neonBorder.style !== 'off' ? { color: theme.accent } : undefined}
                          />
                          <span>{isHi ? 'नियॉन बॉर्डर' : 'Neon Border'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={edgeGlowEnabled}
                          onClick={() => setEdgeGlowEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            edgeGlowEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Frame className="h-3.5 w-3.5" style={edgeGlowEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'किनारे की रोशनी' : 'Edge Glow'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={chromaticEnabled}
                          onClick={() => setChromaticEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            chromaticEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Layers className="h-3.5 w-3.5" style={chromaticEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'क्रोमैटिक' : 'Chromatic'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={glitchEnabled}
                          onClick={() => setGlitchEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            glitchEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Zap className="h-3.5 w-3.5" style={glitchEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'ग्लिच' : 'Glitch FX'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Group 2: Atmosphere, Particles & Audio */}
                    <div className="rounded-lg border border-white/8 bg-black/25 p-2.5">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {isHi ? 'माहौल और ध्वनि' : 'Atmosphere & Audio'}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <button
                          type="button"
                          aria-pressed={snowfallEnabled}
                          onClick={() => setSnowfallEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            snowfallEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Snowflake className="h-3.5 w-3.5" style={snowfallEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'हिमपात' : 'Snowfall'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={matrixRainEnabled}
                          onClick={() => setMatrixRainEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            matrixRainEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Binary className="h-3.5 w-3.5" style={matrixRainEnabled ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'मैट्रिक्स रेन' : 'Matrix Rain'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={autoFireworks}
                          onClick={() => setAutoFireworks((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            autoFireworks ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5" style={autoFireworks ? { color: theme.accent } : undefined} />
                          <span>{isHi ? 'ऑटो आतिशबाज़ी' : 'Auto Show'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={spectrumEnabled}
                          onClick={() => setSpectrumEnabled((v) => !v)}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            spectrumEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <AudioLines
                            className="h-3.5 w-3.5"
                            style={spectrumEnabled ? { color: theme.accent } : undefined}
                          />
                          <span>{isHi ? 'स्पेक्ट्रम' : 'Spectrum'}</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={sfxEnabled}
                          onClick={handleToggleSfx}
                          className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors ${
                            sfxEnabled ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {sfxEnabled ? (
                            <Volume2 className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                          ) : (
                            <VolumeX className="h-3.5 w-3.5" />
                          )}
                          <span>{isHi ? 'ध्वनि प्रभाव' : 'Boom SFX'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Interactive speed slider for fireworks & floating sparks */}
                  <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-3 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
                      <Gauge className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                      <span>{isHi ? 'आतिशबाज़ी और स्पार्क्स गति' : 'Motion & Sparks Speed'}</span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={2.5}
                      step={0.05}
                      value={fxSpeed}
                      onChange={(e) => setFxSpeed(Number(e.target.value))}
                      aria-label={isHi ? 'आतिशबाज़ी और स्पार्क्स गति' : 'Fireworks and sparks speed'}
                      className="holo-range min-w-[130px] flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setFxSpeed(1)}
                      title={isHi ? '1.0x सामान्य गति पर रीसेट करें' : 'Reset to 1.0x normal speed'}
                      className="min-w-[40px] cursor-pointer rounded-md border border-white/12 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] tabular-nums text-white transition-colors hover:border-white/30"
                    >
                      {fxSpeed.toFixed(2)}×
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 1: Synthesized Celebration Music Console + Voice Greeting */}
        <MusicConsole
          lang={card.lang}
          theme={theme}
          isPlaying={isPlaying}
          trackId={trackId}
          volume={volume}
          sfxEnabled={sfxEnabled}
          customTrackName={customTrackName}
          onTogglePlay={handleTogglePlay}
          onSelectTrack={handleSelectTrack}
          onVolumeChange={handleVolumeChange}
          onToggleSfx={handleToggleSfx}
          onUploadAudio={handleUploadAudio}
          onRemoveCustomAudio={handleRemoveCustomAudio}
        />

        <div className="mx-auto -mt-12 w-full max-w-[1160px] px-6 pb-12 lg:px-10">
          <VoiceGreetingControl
            lang={card.lang}
            theme={theme}
            recipient={card.recipient}
            sender={card.sender}
            message={card.message}
            year={targetYear}
            onSpeakingEnergy={setSpeakingEnergy}
            onCelebrate={() => fireworksRef.current?.launchSalvo(3)}
          />
        </div>

        {/* Section 2: Curated Bilingual New Year Wishes */}
        <section
          id="wishes"
          className="relative mx-auto w-full max-w-[1160px] border-t border-white/[0.08] px-6 py-20 lg:px-10"
        >
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-400">
                {isHi ? '02. नए साल के संदेश' : '02. Season Blessings'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {isHi ? 'दिल से चुनी हुई शुभकामनाएँ' : 'Wishes for the Year Ahead'}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-300/85">
              {isHi
                ? 'किसी भी संदेश पर क्लिक करें ताकि वह सीधे आपके होलोग्राफिक मंच और कार्ड में जुड़ जाए।'
                : 'Select any blessing below to project it onto the holographic stage and greeting card.'}
            </p>
          </div>

          {/* Quick-filter category tabs bar */}
          {(() => {
            const tabs: Array<{
              id: WishCategory;
              labelEn: string;
              labelHi: string;
              Icon: typeof Sparkles;
              count: number;
            }> = [
              {
                id: 'all',
                labelEn: 'All Blessings',
                labelHi: 'सभी संदेश',
                Icon: Sparkles,
                count: WISH_PRESETS.length,
              },
              {
                id: 'love',
                labelEn: 'Love',
                labelHi: 'प्रेम',
                Icon: Heart,
                count: WISH_PRESETS.filter((w) => w.category === 'love').length,
              },
              {
                id: 'prosperity',
                labelEn: 'Prosperity',
                labelHi: 'समृद्धि',
                Icon: Crown,
                count: WISH_PRESETS.filter((w) => w.category === 'prosperity').length,
              },
              {
                id: 'wisdom',
                labelEn: 'Wisdom',
                labelHi: 'विवेक',
                Icon: BookOpen,
                count: WISH_PRESETS.filter((w) => w.category === 'wisdom').length,
              },
            ];

            const categoryMeta = {
              love: { en: 'Love', hi: 'प्रेम' },
              prosperity: { en: 'Prosperity', hi: 'समृद्धि' },
              wisdom: { en: 'Wisdom', hi: 'विवेक' },
            } as const;

            const filteredWishes =
              wishCategory === 'all'
                ? WISH_PRESETS
                : WISH_PRESETS.filter((w) => w.category === wishCategory);

            return (
              <>
                <div
                  role="tablist"
                  aria-label={isHi ? 'शुभकामना श्रेणी चुनें' : 'Filter blessings by category'}
                  className="mb-10 flex flex-wrap items-center gap-6 border-b border-white/12"
                >
                  {tabs.map(({ id, labelEn, labelHi, Icon, count }) => {
                    const active = wishCategory === id;
                    return (
                      <button
                        key={id}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => setWishCategory(id)}
                        className={`relative -mb-px flex cursor-pointer items-center gap-2 border-b-2 pb-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 ${
                          active ? 'text-white' : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                        style={active ? { borderBottomColor: theme.accent } : undefined}
                      >
                        <Icon
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: active ? theme.accent : '#64748b' }}
                        />
                        <span>{isHi ? labelHi : labelEn}</span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-500">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div
                  key={wishCategory}
                  role="tabpanel"
                  className="animate-dress-reveal grid gap-x-10 gap-y-12 md:grid-cols-3"
                >
                  {filteredWishes.map((wish, idx) => {
                    const text = isHi ? wish.bodyHi : wish.bodyEn;
                    const selected = card.message === text;
                    const catLabel = isHi
                      ? categoryMeta[wish.category].hi
                      : categoryMeta[wish.category].en;
                    return (
                      <button
                        key={wish.id}
                        type="button"
                        onClick={() => {
                          setCard((prev) => ({ ...prev, message: text }));
                          fireworksRef.current?.launchSalvo(2);
                        }}
                        className="group flex h-full cursor-pointer flex-col justify-between border-t border-white/15 pt-6 text-left transition-colors hover:border-white/45 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className="font-mono text-xs tabular-nums"
                              style={{ color: selected ? theme.accent : '#64748b' }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </p>
                            <span className="text-[11px] font-medium tracking-wide text-slate-400">
                              {catLabel}
                            </span>
                          </div>
                          <h3 className="mt-3 font-display text-2xl font-semibold text-white">
                            {isHi ? wish.titleHi : wish.titleEn}
                          </h3>
                          <p className="mt-3 text-sm leading-relaxed text-slate-300/85">{text}</p>
                        </div>
                        <p
                          className="mt-6 text-xs font-medium"
                          style={{ color: selected ? theme.accentSoft : '#94a3b8' }}
                        >
                          {selected
                            ? isHi
                              ? 'मंच पर प्रदर्शित'
                              : 'Active on stage'
                            : isHi
                              ? 'मंच पर दिखाएँ →'
                              : 'Project on stage →'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </section>

        {/* Section 3: Holographic Welcome Girls Studio */}
        <WelcomeGirlsStudio
          lang={card.lang}
          year={targetYear}
          recipient={card.recipient}
          activeTrack={trackId}
          isPlaying={isPlaying}
          audioEnergy={audioEnergy}
          onSelectTrack={handleSelectTrack}
          onTogglePlay={handleTogglePlay}
          onTriggerFireworks={(count = 4) => fireworksRef.current?.launchSalvo(count)}
          onApplyDressToStage={handleSelectDress}
          onApplyThemeToStage={handleMatchTheme}
          onOpenInVR={(imagePath) => {
            setVrOverrideImage(imagePath);
            setShowVRMode(true);
          }}
        />

        {/* Section 4: Personalized Greeting Card Creator */}
        <div className="border-t border-white/[0.08]">
          <WishCardCreator
            card={card}
            year={targetYear}
            onChange={setCard}
            onCelebrate={handleLaunchCelebration}
            onPreviewGift={() => setShowGiftIntro(true)}
            onOpenDressGallery={() => setShowDressGallery(true)}
          />
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] py-10">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center justify-between gap-4 px-6 text-xs text-slate-400 sm:flex-row lg:px-10">
          <p className="font-display text-base font-medium text-white">
            {isHi ? `होलोग्राफिक नव वर्ष ${targetYear}` : `Holographic New Year ${targetYear}`}
          </p>
          <p>
            {isHi
              ? 'खुशियों, सफलता और प्रेम से भरा नया साल मुबारक हो।'
              : 'May this New Year bring happiness, success, and love into your life.'}
          </p>
          <button
            type="button"
            onClick={handleToggleLang}
            className="cursor-pointer font-medium text-slate-300 transition-colors hover:text-white"
          >
            {isHi ? 'Switch to English' : 'हिंदी में देखें'}
          </button>
        </div>
      </footer>
    </div>
  );
}
