import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Glasses,
  Globe,
  Grid3X3,
  Layers,
  Music,
  Palette,
  PartyPopper,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  Shirt,
  Sparkles,
  Stars,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import welcomeAmericanGala from '../assets/images/welcome_american_gala_1798535834158.jpg';
import welcomeChampagneToast from '../assets/images/welcome_champagne_toast_1798535434303.jpg';
import welcomeChineseQipao from '../assets/images/welcome_chinese_qipao_1798535835157.jpg';
import welcomeConfettiWave from '../assets/images/welcome_confetti_wave_1798535436855.jpg';
import welcomeDiyaLantern from '../assets/images/welcome_diya_lantern_1798535435480.jpg';
import welcomeNamasteGold from '../assets/images/welcome_namaste_gold_1798535434872.jpg';
import welcomePakistaniSharara from '../assets/images/welcome_pakistani_sharara_1798535836974.jpg';
import welcomeUkLondonGala from '../assets/images/welcome_uk_london_gala_1798535836496.jpg';
import { musicEngine } from '../audio/musicEngine';
import {
  buildDressImageFilter,
  DEFAULT_DRESS_SHADE,
  DRESS_PRESETS,
  TRACKS,
  type DressId,
  type HoloThemeId,
  type Language,
  type TrackId,
} from '../types';
import { useGyroTilt } from '../utils/useGyroTilt';
import { CardConfettiOverlay, type CardConfettiOverlayHandle } from './CardConfettiOverlay';

interface WelcomeGirlsStudioProps {
  lang: Language;
  year: number;
  recipient: string;
  activeTrack: TrackId;
  isPlaying: boolean;
  audioEnergy: number;
  onSelectTrack: (trackId: TrackId) => void;
  onTogglePlay: () => void;
  onTriggerFireworks: (count?: number) => void;
  onApplyDressToStage?: (id: DressId) => void;
  onApplyThemeToStage?: (themeId: HoloThemeId) => void;
  onOpenInVR?: (imagePath: string) => void;
}

type CountryCode = 'india' | 'usa' | 'china' | 'pakistan' | 'uk' | 'global';
type WelcomeLookCategory = 'all' | 'india' | 'usa' | 'china' | 'pakistan' | 'uk' | 'couture';

interface WelcomeLook {
  id: string;
  imagePath: string;
  nameEn: string;
  nameHi: string;
  countryCode: CountryCode;
  countryEn: string;
  countryHi: string;
  nativeGreeting: string;
  outfitEn: string;
  outfitHi: string;
  greetingEn: string;
  greetingHi: string;
  category: Exclude<WelcomeLookCategory, 'all'>;
  accentHex: string;
  recommendedPalette: string;
  linkedDressId?: DressId;
}

interface ColorPalettePreset {
  id: string;
  labelEn: string;
  labelHi: string;
  accent: string;
  secondary: string;
  glowRgb: string;
  secondaryRgb: string;
  swatch: string;
  baseFilter: string;
  linkedTheme?: HoloThemeId;
  confettiColors: string[];
}

type HoloStyleId =
  | 'scanlines'
  | 'prism'
  | 'aurora'
  | 'crystal'
  | 'neon'
  | 'stardust'
  | 'wireframe'
  | 'glitch';

interface HoloStyleOption {
  id: HoloStyleId;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
}

type CelebrationMomentId = 'finale' | 'fireworks' | 'confetti' | 'halo';

interface CelebrationMoment {
  id: CelebrationMomentId;
  labelEn: string;
  labelHi: string;
  bannerEn: string;
  bannerHi: string;
}

const WELCOME_LOOKS: WelcomeLook[] = [
  {
    id: 'host-india-ananya',
    imagePath: welcomeNamasteGold,
    nameEn: 'Ananya · Namaste',
    nameHi: 'अनन्या · नमस्ते',
    countryCode: 'india',
    countryEn: 'India',
    countryHi: 'भारत',
    nativeGreeting: 'नमस्ते · Namaste',
    outfitEn: 'Royal Gold & Cyan Anarkali',
    outfitHi: 'रॉयल गोल्ड और सियान अनारकली',
    greetingEn: 'Warmest welcome to a luminous New Year from India!',
    greetingHi: 'भारत की ओर से चमकते नए साल में आपका हार्दिक स्वागत है!',
    category: 'india',
    accentHex: '#38bdf8',
    recommendedPalette: 'cyan',
  },
  {
    id: 'host-usa-chloe',
    imagePath: welcomeAmericanGala,
    nameEn: 'Chloe · NYC Sparkle',
    nameHi: 'क्लोई · न्यूयॉर्क स्पार्कल',
    countryCode: 'usa',
    countryEn: 'USA',
    countryHi: 'अमेरिका',
    nativeGreeting: 'Cheers! · Happy New Year',
    outfitEn: 'Cobalt & Silver Sequin Gown',
    outfitHi: 'कोबाल्ट और सिल्वर सीक्विन गाउन',
    greetingEn: 'Wishing you electric dreams and bright Times Square magic!',
    greetingHi: 'अमेरिका से आपको उज्ज्वल सपनों और चमकती खुशियों की शुभकामनाएँ!',
    category: 'usa',
    accentHex: '#60a5fa',
    recommendedPalette: 'cyan',
  },
  {
    id: 'host-china-lin',
    imagePath: welcomeChineseQipao,
    nameEn: 'Lin · Lantern Qipao',
    nameHi: 'लिन · लालटेन चिपाओ',
    countryCode: 'china',
    countryEn: 'China',
    countryHi: 'चीन',
    nativeGreeting: '新年快乐 · Xīnnián Kuàilè',
    outfitEn: 'Crimson & Liquid-Gold Qipao',
    outfitHi: 'क्रिमसन और गोल्डन चिपाओ',
    greetingEn: 'May golden lanterns bring harmony, fortune, and joy!',
    greetingHi: 'चीन से सुनहरे लालटेन संग सुख, समृद्धि और सौभाग्य की कामना!',
    category: 'china',
    accentHex: '#fbbf24',
    recommendedPalette: 'gold',
  },
  {
    id: 'host-pakistan-zoya',
    imagePath: welcomePakistaniSharara,
    nameEn: 'Zoya · Royal Adaab',
    nameHi: 'ज़ोया · शाही आदाब',
    countryCode: 'pakistan',
    countryEn: 'Pakistan',
    countryHi: 'पाकिस्तान',
    nativeGreeting: 'خوش آمدید · Khush Amdeed',
    outfitEn: 'Emerald & Pearl-Gold Sharara',
    outfitHi: 'एमरल्ड और पर्ल-गोल्ड शरारा',
    greetingEn: 'A gracious welcome filled with warmth, peace, and celebration!',
    greetingHi: 'पाकिस्तान की ओर से मुहब्बत, अमन और जश्न भरा ख़ुश आमदीद!',
    category: 'pakistan',
    accentHex: '#34d399',
    recommendedPalette: 'emerald',
  },
  {
    id: 'host-uk-clara',
    imagePath: welcomeUkLondonGala,
    nameEn: 'Clara · London Gala',
    nameHi: 'क्लारा · लंदन गाला',
    countryCode: 'uk',
    countryEn: 'UK',
    countryHi: 'यूके',
    nativeGreeting: 'Splendid! · Hello from London',
    outfitEn: 'Royal Sapphire & Gold Velvet Cape',
    outfitHi: 'रॉयल सफायर व गोल्ड वेलवेट केप',
    greetingEn: 'Cheers beneath midnight skies to wonder and new horizons!',
    greetingHi: 'लंदन की तारों भरी रात से नए साल की शाही शुभकामनाएँ!',
    category: 'uk',
    accentHex: '#818cf8',
    recommendedPalette: 'aurora',
  },
  {
    id: 'host-india-meera',
    imagePath: welcomeDiyaLantern,
    nameEn: 'Meera · Lotus Diya',
    nameHi: 'मीरा · कमल दीप',
    countryCode: 'india',
    countryEn: 'India',
    countryHi: 'भारत',
    nativeGreeting: 'शुभ नव वर्ष · Shubh Nav Varsh',
    outfitEn: 'Emerald & Liquid-Gold Silk Saree',
    outfitHi: 'एमरल्ड और गोल्ड सिल्क साड़ी',
    greetingEn: 'May inner light guide every path you take this year.',
    greetingHi: 'यह पावन दीप आपके हर मार्ग को रोशन करे।',
    category: 'india',
    accentHex: '#34d399',
    recommendedPalette: 'emerald',
  },
  {
    id: 'host-global-maya',
    imagePath: welcomeChampagneToast,
    nameEn: 'Maya · Midnight Toast',
    nameHi: 'माया · मिडनाइट टोस्ट',
    countryCode: 'global',
    countryEn: 'Global',
    countryHi: 'ग्लोबल',
    nativeGreeting: 'Cheers to 2027!',
    outfitEn: 'Rose-Violet Sequin Gala Dress',
    outfitHi: 'रोज़-वायलेट सीक्विन गाला ड्रेस',
    greetingEn: 'Raising a sparkling glass to bright dreams and joyful nights!',
    greetingHi: 'सुनहरे सपनों और खुशियों भरी रात के नाम!',
    category: 'couture',
    accentHex: '#e879f9',
    recommendedPalette: 'rose',
  },
  {
    id: 'host-global-aisha',
    imagePath: welcomeConfettiWave,
    nameEn: 'Aisha · Starlight Wave',
    nameHi: 'आयशा · स्टारलाइट वेलकम',
    countryCode: 'global',
    countryEn: 'Global',
    countryHi: 'ग्लोबल',
    nativeGreeting: 'Welcome to 2027!',
    outfitEn: 'Iridescent Diamond Couture',
    outfitHi: 'डायमंड होलोग्राफिक गाउन',
    greetingEn: 'Hello to magic, laughter, and unforgettable beginnings!',
    greetingHi: 'जादू, हँसी और नई शुरुआत को मेरा सलाम!',
    category: 'couture',
    accentHex: '#38bdf8',
    recommendedPalette: 'prism',
  },
  ...DRESS_PRESETS.map((d): WelcomeLook => ({
    id: `dress-${d.id}`,
    imagePath: d.imagePath,
    nameEn: d.labelEn,
    nameHi: d.labelHi,
    countryCode: 'india',
    countryEn: 'Couture',
    countryHi: 'कौचर',
    nativeGreeting: 'Holographic Couture',
    outfitEn: d.styleEn,
    outfitHi: d.styleHi,
    greetingEn: 'Shining bright for the grand celebration!',
    greetingHi: 'भव्य उत्सव के लिए जगमगाता होलोग्राफिक अंदाज़!',
    category: 'couture',
    accentHex: d.accentHex,
    recommendedPalette:
      d.recommendedTheme === 'aurora'
        ? 'aurora'
        : d.recommendedTheme === 'champagne'
          ? 'gold'
          : 'cyan',
    linkedDressId: d.id,
  })),
];

const COUNTRY_SPOTLIGHT: Array<{
  code: Exclude<CountryCode, 'global'>;
  flag: string;
  labelEn: string;
  labelHi: string;
  lookId: string;
}> = [
  { code: 'india', flag: 'IN', labelEn: 'India', labelHi: 'भारत', lookId: 'host-india-ananya' },
  { code: 'usa', flag: 'US', labelEn: 'America', labelHi: 'अमेरिका', lookId: 'host-usa-chloe' },
  { code: 'china', flag: 'CN', labelEn: 'China', labelHi: 'चीन', lookId: 'host-china-lin' },
  { code: 'pakistan', flag: 'PK', labelEn: 'Pakistan', labelHi: 'पाकिस्तान', lookId: 'host-pakistan-zoya' },
  { code: 'uk', flag: 'UK', labelEn: 'UK', labelHi: 'यूके', lookId: 'host-uk-clara' },
];

const COLOR_PALETTES: ColorPalettePreset[] = [
  {
    id: 'cyan',
    labelEn: 'Electric Cyan',
    labelHi: 'इलेक्ट्रिक सियान',
    accent: '#38bdf8',
    secondary: '#e879f9',
    glowRgb: '56, 189, 248',
    secondaryRgb: '232, 121, 249',
    swatch: 'linear-gradient(135deg, #0ea5e9, #38bdf8, #e0f2fe)',
    baseFilter: 'none',
    linkedTheme: 'sapphire',
    confettiColors: ['#38bdf8', '#7dd3fc', '#e879f9', '#ffffff'],
  },
  {
    id: 'aurora',
    labelEn: 'Violet Aurora',
    labelHi: 'वायलेट ऑरोरा',
    accent: '#c084fc',
    secondary: '#22d3ee',
    glowRgb: '192, 132, 252',
    secondaryRgb: '34, 211, 238',
    swatch: 'linear-gradient(135deg, #7c3aed, #c084fc, #22d3ee)',
    baseFilter: 'hue-rotate(16deg) saturate(1.08)',
    linkedTheme: 'aurora',
    confettiColors: ['#c084fc', '#e879f9', '#22d3ee', '#ffffff'],
  },
  {
    id: 'gold',
    labelEn: 'Golden Gala',
    labelHi: 'गोल्डन गाला',
    accent: '#fbbf24',
    secondary: '#fb7185',
    glowRgb: '251, 191, 36',
    secondaryRgb: '251, 113, 133',
    swatch: 'linear-gradient(135deg, #d97706, #fbbf24, #fef3c7)',
    baseFilter: 'sepia(0.14) saturate(1.16) brightness(1.04)',
    linkedTheme: 'champagne',
    confettiColors: ['#fbbf24', '#fde68a', '#fb7185', '#ffffff'],
  },
  {
    id: 'rose',
    labelEn: 'Rose Quartz',
    labelHi: 'रोज़ क्वार्ट्ज़',
    accent: '#f472b6',
    secondary: '#fbbf24',
    glowRgb: '244, 114, 182',
    secondaryRgb: '251, 191, 36',
    swatch: 'linear-gradient(135deg, #db2777, #f472b6, #fde68a)',
    baseFilter: 'hue-rotate(-14deg) saturate(1.14)',
    confettiColors: ['#f472b6', '#fbcfe8', '#fbbf24', '#ffffff'],
  },
  {
    id: 'emerald',
    labelEn: 'Emerald Pulse',
    labelHi: 'एमरल्ड पल्स',
    accent: '#34d399',
    secondary: '#38bdf8',
    glowRgb: '52, 211, 153',
    secondaryRgb: '56, 189, 248',
    swatch: 'linear-gradient(135deg, #059669, #34d399, #7dd3fc)',
    baseFilter: 'hue-rotate(10deg) saturate(1.1)',
    confettiColors: ['#34d399', '#6ee7b7', '#38bdf8', '#ffffff'],
  },
  {
    id: 'prism',
    labelEn: 'Rainbow Prism',
    labelHi: 'इंद्रधनुष प्रिज्म',
    accent: '#a78bfa',
    secondary: '#f472b6',
    glowRgb: '167, 139, 250',
    secondaryRgb: '244, 114, 182',
    swatch: 'linear-gradient(135deg, #38bdf8, #a78bfa, #f472b6, #fbbf24)',
    baseFilter: 'saturate(1.22) contrast(1.04)',
    confettiColors: ['#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#34d399', '#ffffff'],
  },
];

const HOLO_STYLES: HoloStyleOption[] = [
  { id: 'scanlines', labelEn: 'Scanlines', labelHi: 'स्कैनलाइन', descEn: 'Classic beam projector', descHi: 'क्लासिक प्रोजेक्टर' },
  { id: 'prism', labelEn: 'Prism Lattice', labelHi: 'प्रिज्म मेश', descEn: 'Diamond rainbow refraction', descHi: 'डायमंड रेनबो ग्रिड' },
  { id: 'aurora', labelEn: 'Aurora Silk', labelHi: 'ऑरोरा सिल्क', descEn: 'Flowing northern lights', descHi: 'लहराती लाइट्स' },
  { id: 'crystal', labelEn: 'Crystal Matrix', labelHi: 'क्रिस्टल मैट्रिक्स', descEn: 'Futuristic hex grid', descHi: 'हेक्सागन पैटर्न' },
  { id: 'neon', labelEn: 'Neon Contour', labelHi: 'नियॉन आउटलाइन', descEn: 'Chromatic RGB split edge', descHi: 'डबल RGB ग्लो' },
  { id: 'stardust', labelEn: 'Golden Stardust', labelHi: 'स्टारडस्ट ग्लो', descEn: 'Shining festive bokeh', descHi: 'चमकता स्टारडस्ट' },
  { id: 'wireframe', labelEn: 'Wireframe Grid', labelHi: 'वायरफ्रेम ग्रिड', descEn: 'Sci-fi HUD framing', descHi: 'साइ-फाई फ्रेम' },
  { id: 'glitch', labelEn: 'Glitch Pulse', labelHi: 'ग्लिच पल्स', descEn: 'Digital slice distortion', descHi: 'डिजिटल ग्लिच' },
];

const CELEBRATION_MOMENTS: CelebrationMoment[] = [
  {
    id: 'finale',
    labelEn: 'Full Welcome Finale',
    labelHi: 'भव्य स्वागत उत्सव',
    bannerEn: 'Grand Welcome Celebration',
    bannerHi: 'भव्य नव वर्ष स्वागत',
  },
  {
    id: 'fireworks',
    labelEn: 'Fireworks Salute',
    labelHi: 'आतिशबाज़ी सलामी',
    bannerEn: 'Sky Fireworks Salute',
    bannerHi: 'आकाशीय आतिशबाज़ी सलामी',
  },
  {
    id: 'confetti',
    labelEn: 'Confetti Shower',
    labelHi: 'कन्फ़ेटी वर्षा',
    bannerEn: 'Holographic Confetti Shower',
    bannerHi: 'होलोग्राफिक कन्फ़ेटी वर्षा',
  },
  {
    id: 'halo',
    labelEn: 'Sparkle Halo Wave',
    labelHi: 'स्पार्कल हेलो वेव',
    bannerEn: 'Radiant Starlight Halo',
    bannerHi: 'चमकदार स्टारलाइट हेलो',
  },
];

type StudioTab = 'clothes' | 'colour' | 'style' | 'music';

export function WelcomeGirlsStudio({
  lang,
  year,
  recipient,
  activeTrack,
  isPlaying,
  audioEnergy,
  onSelectTrack,
  onTogglePlay,
  onTriggerFireworks,
  onApplyDressToStage,
  onApplyThemeToStage,
  onOpenInVR,
}: WelcomeGirlsStudioProps) {
  const isHi = lang === 'hi';
  const [selectedLookId, setSelectedLookId] = useState<string>(WELCOME_LOOKS[0].id);
  const [lookCategory, setLookCategory] = useState<WelcomeLookCategory>('all');
  const [paletteId, setPaletteId] = useState<string>('cyan');
  const [holoStyle, setHoloStyle] = useState<HoloStyleId>('aurora');
  const [hueShift, setHueShift] = useState(DEFAULT_DRESS_SHADE.hue);
  const [saturation, setSaturation] = useState(DEFAULT_DRESS_SHADE.saturation);
  const [activeTab, setActiveTab] = useState<StudioTab>('clothes');
  const [momentId, setMomentId] = useState<CelebrationMomentId>('finale');
  const [autoTour, setAutoTour] = useState(false);
  const [vrPopOut, setVrPopOut] = useState(true);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(null);
  const [lookScanKey, setLookScanKey] = useState(0);
  const confettiRef = useRef<CardConfettiOverlayHandle | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const vrStageRef = useRef<HTMLDivElement | null>(null);
  const vrTiltRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const causticRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const tiltRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });
  const targetTiltRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });
  const pointerHoverRef = useRef(false);
  const draggingRef = useRef(false);
  const gyro = useGyroTilt({ maxGamma: 24, maxBeta: 22 });

  const activeLook = WELCOME_LOOKS.find((l) => l.id === selectedLookId) ?? WELCOME_LOOKS[0];
  const activePalette = COLOR_PALETTES.find((p) => p.id === paletteId) ?? COLOR_PALETTES[0];
  const activeStyle = HOLO_STYLES.find((s) => s.id === holoStyle) ?? HOLO_STYLES[0];
  const activePaletteRef = useRef(activePalette);
  activePaletteRef.current = activePalette;

  const filteredLooks =
    lookCategory === 'all'
      ? WELCOME_LOOKS
      : WELCOME_LOOKS.filter((l) => l.category === lookCategory);

  const combinedImageFilter = buildDressImageFilter(activePalette.baseFilter, {
    hue: hueShift,
    saturation,
  });

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  // 60fps spring-damped 3D tilt loop blending drag, hands-free phone gyroscope, and pointer hover
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const tick = () => {
      if (prefersReduced) {
        tiltRef.current.yaw = 0;
        tiltRef.current.pitch = 0;
      } else {
        if (!draggingRef.current && gyro.active && gyro.tiltRef.current.hasReading && !pointerHoverRef.current) {
          targetTiltRef.current.yaw = gyro.tiltRef.current.x * 20;
          targetTiltRef.current.pitch = -gyro.tiltRef.current.y * 10;
        }
        const ease = draggingRef.current ? 0.28 : 0.11;
        tiltRef.current.yaw += (targetTiltRef.current.yaw - tiltRef.current.yaw) * ease;
        tiltRef.current.pitch += (targetTiltRef.current.pitch - tiltRef.current.pitch) * ease;
      }

      const yaw = Math.abs(tiltRef.current.yaw) < 0.01 ? 0 : tiltRef.current.yaw;
      const pitch = Math.abs(tiltRef.current.pitch) < 0.01 ? 0 : tiltRef.current.pitch;
      const nx = Math.max(-1, Math.min(1, yaw / 20));
      const ny = Math.max(-1, Math.min(1, -pitch / 10));
      const mag = Math.min(1, Math.hypot(nx, ny));
      const pal = activePaletteRef.current;

      if (vrTiltRef.current) {
        vrTiltRef.current.style.transform = `rotateY(${yaw.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg)`;
      }
      if (sheenRef.current) {
        const sx = 50 + nx * 36;
        const sy = 44 + ny * 32;
        sheenRef.current.style.opacity = prefersReduced ? '0' : (0.1 + mag * 0.34).toFixed(3);
        sheenRef.current.style.background = `radial-gradient(ellipse 60% 72% at ${sx.toFixed(1)}% ${sy.toFixed(1)}%, rgba(255,255,255,0.28) 0%, rgba(${pal.glowRgb}, 0.14) 30%, transparent 72%)`;
      }
      if (causticRef.current) {
        causticRef.current.style.transform = `translate3d(${(-nx * 14).toFixed(2)}px, ${(-ny * 6).toFixed(2)}px, -16px)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [gyro.active, gyro.tiltRef]);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    if (dragOriginRef.current) {
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      targetTiltRef.current.yaw = Math.max(-28, Math.min(28, dragOriginRef.current.yaw + dx * 0.16));
      targetTiltRef.current.pitch = Math.max(-12, Math.min(12, dragOriginRef.current.pitch - dy * 0.08));
      return;
    }
    const el = vrStageRef.current;
    if (!el) return;
    pointerHoverRef.current = true;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    targetTiltRef.current.yaw = nx * 16;
    targetTiltRef.current.pitch = -ny * 8;
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: targetTiltRef.current.yaw,
      pitch: targetTiltRef.current.pitch,
    };
    draggingRef.current = true;
    pointerHoverRef.current = true;
  };

  const handleStagePointerUp = () => {
    dragOriginRef.current = null;
    draggingRef.current = false;
  };

  const handleStagePointerLeave = () => {
    dragOriginRef.current = null;
    draggingRef.current = false;
    pointerHoverRef.current = false;
    if (!gyro.active) {
      targetTiltRef.current.yaw = 0;
      targetTiltRef.current.pitch = 0;
    }
  };

  // Optional gentle world-tour auto-cycle across India -> USA -> China -> Pakistan -> UK
  useEffect(() => {
    if (!autoTour) return;
    const tourIds = COUNTRY_SPOTLIGHT.map((c) => c.lookId);
    const id = window.setInterval(() => {
      setSelectedLookId((prev) => {
        const idx = tourIds.indexOf(prev);
        const nextId = tourIds[(idx + 1) % tourIds.length];
        const nextLook = WELCOME_LOOKS.find((l) => l.id === nextId);
        if (nextLook) {
          setPaletteId(nextLook.recommendedPalette);
          setLookScanKey((k) => k + 1);
        }
        return nextId;
      });
    }, 3600);
    return () => window.clearInterval(id);
  }, [autoTour]);

  const handleSelectLook = (look: WelcomeLook, syncPalette = false) => {
    setAutoTour(false);
    if (look.id !== selectedLookId) {
      setSelectedLookId(look.id);
      setLookScanKey((k) => k + 1);
      musicEngine.playDressChangeShimmer();
    }
    if (syncPalette) {
      setPaletteId(look.recommendedPalette);
    }
  };

  const handleStepLook = (delta: number) => {
    setAutoTour(false);
    const pool = filteredLooks.length > 0 ? filteredLooks : WELCOME_LOOKS;
    const idx = pool.findIndex((l) => l.id === selectedLookId);
    const next = pool[(idx === -1 ? 0 : idx + delta + pool.length) % pool.length];
    if (next) {
      setSelectedLookId(next.id);
      setPaletteId(next.recommendedPalette);
      setLookScanKey((k) => k + 1);
      musicEngine.playDressChangeShimmer();
    }
  };

  const handleLaunchCelebration = (overrideMoment?: CelebrationMomentId) => {
    const chosenId = overrideMoment ?? momentId;
    const chosen = CELEBRATION_MOMENTS.find((m) => m.id === chosenId) ?? CELEBRATION_MOMENTS[0];
    setMomentId(chosenId);
    setCelebrationKey((k) => k + 1);

    const who = recipient.trim();
    const bannerText = who
      ? isHi
        ? `${activeLook.nativeGreeting} · ${who}`
        : `${activeLook.nativeGreeting} · ${who}`
      : isHi
        ? `${activeLook.countryHi}: ${chosen.bannerHi} ${year}`
        : `${activeLook.countryEn}: ${chosen.bannerEn} ${year}`;
    setCelebrationBanner(bannerText);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setCelebrationBanner(null);
    }, 3200);

    if (chosenId === 'finale') {
      if (!isPlaying) onTogglePlay();
      musicEngine.playMidnightChime();
      musicEngine.playDressChangeShimmer();
      confettiRef.current?.burst(activePalette.confettiColors);
      onTriggerFireworks(5);
    } else if (chosenId === 'fireworks') {
      musicEngine.playMidnightChime();
      onTriggerFireworks(6);
    } else if (chosenId === 'confetti') {
      musicEngine.playShockwavePop();
      confettiRef.current?.burst(activePalette.confettiColors);
    } else {
      musicEngine.playDressChangeShimmer();
    }
  };

  const handleSyncToMainStage = () => {
    if (activeLook.linkedDressId && onApplyDressToStage) {
      onApplyDressToStage(activeLook.linkedDressId);
    }
    if (activePalette.linkedTheme && onApplyThemeToStage) {
      onApplyThemeToStage(activePalette.linkedTheme);
    }
    musicEngine.playMidnightChime();
    onTriggerFireworks(3);
    const stageEl = document.getElementById('stage');
    stageEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="welcome-girls"
      className="relative mx-auto w-full max-w-[1200px] border-t border-white/[0.08] px-4 py-14 sm:px-6 sm:py-16 lg:px-10 lg:py-20"
    >
      {/* Responsive Header + World Tour Action */}
      <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-slate-400">
            <Globe className="h-3.5 w-3.5" style={{ color: activePalette.accent }} />
            <span>
              {isHi
                ? '03. विश्व होलोग्राफिक स्वागत मंच'
                : '03. Global Holographic Welcome Hosts'}
            </span>
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {isHi ? 'होलोग्राफिक वेलकम गर्ल्स स्टूडियो' : 'Holographic Welcome Girls Studio'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoTour((v) => !v)}
            aria-pressed={autoTour}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
            style={{
              borderColor: autoTour ? `${activePalette.accent}aa` : 'rgba(255,255,255,0.16)',
              backgroundColor: autoTour ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)',
              color: autoTour ? '#ffffff' : '#cbd5e1',
            }}
          >
            {autoTour ? (
              <Pause className="h-3.5 w-3.5" style={{ color: activePalette.accent }} />
            ) : (
              <Play className="h-3.5 w-3.5" style={{ color: activePalette.accent }} />
            )}
            <span>{autoTour ? (isHi ? 'टूर रोकें' : 'Pause Tour') : isHi ? 'वर्ल्ड टूर' : 'World Tour'}</span>
          </button>
        </div>
      </div>

      {/* Responsive One-Tap Country Quick Selector Strip (India · America · China · Pakistan · UK) */}
      <div
        className="mb-8 flex items-center gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label={isHi ? 'देश के अनुसार स्वागत होस्ट चुनें' : 'Choose welcome host by country'}
      >
        {COUNTRY_SPOTLIGHT.map((country) => {
          const isCurrent = activeLook.countryCode === country.code;
          const targetLook = WELCOME_LOOKS.find((l) => l.id === country.lookId);
          return (
            <button
              key={country.code}
              type="button"
              onClick={() => {
                if (targetLook) {
                  setLookCategory('all');
                  handleSelectLook(targetLook, true);
                }
              }}
              aria-pressed={isCurrent}
              className={`dress-gallery-card flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap ${
                isCurrent
                  ? 'bg-white/14 text-white'
                  : 'border-white/12 bg-[#070e1d]/80 text-slate-300 hover:border-white/35 hover:text-white'
              }`}
              style={
                {
                  '--card-accent': targetLook?.accentHex ?? activePalette.accent,
                  borderColor: isCurrent ? `${activePalette.accent}cc` : undefined,
                } as React.CSSProperties
              }
            >
              {targetLook && (
                <img
                  src={targetLook.imagePath}
                  alt=""
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full border border-white/25 object-cover object-top"
                />
              )}
              <span className="font-mono text-[10px] text-slate-400">{country.flag}</span>
              <span>{isHi ? country.labelHi : country.labelEn}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Frameless Open-Air Volumetric 3D VR Pop-Out Hologram Stage */}
        <div className="mx-auto w-full max-w-[390px] sm:max-w-[460px] lg:sticky lg:top-16 lg:col-span-5 lg:max-w-none">
          <div
            ref={vrStageRef}
            onPointerMove={handleStagePointerMove}
            onPointerDown={handleStagePointerDown}
            onPointerUp={handleStagePointerUp}
            onPointerLeave={handleStagePointerLeave}
            onDoubleClick={() => handleLaunchCelebration('confetti')}
            aria-label={
              isHi
                ? '3D VR पॉप-आउट होलोग्राम — घुमाने के लिए ड्रैग करें'
                : '3D VR pop-out hologram — move or drag to inspect in 3D space'
            }
            className="relative flex aspect-[3/4] w-full cursor-grab select-none flex-col items-center justify-end overflow-visible pt-4 pb-6 active:cursor-grabbing"
            style={{
              perspective: '1100px',
            }}
          >
            {/* Multi-plane 3D tilted volumetric container — NO outer box, girl emerges freely into open space */}
            <div
              ref={vrTiltRef}
              className="relative flex h-full w-full items-center justify-center overflow-visible will-change-transform"
              style={{
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Dynamic tilt-reactive floor caustic reflection pool */}
              <div
                ref={causticRef}
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-[2%] left-[8%] right-[8%] h-24 rounded-full blur-2xl will-change-transform"
                style={{
                  background: `radial-gradient(ellipse at center, rgba(${activePalette.glowRgb}, ${0.32 + audioEnergy * 0.25}) 0%, rgba(${activePalette.secondaryRgb}, 0.14) 48%, transparent 78%)`,
                }}
              />
              {/* Layer 1: Deep Open-Air Atmospheric Bloom (far back Z plane) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -top-8 bottom-8 rounded-full blur-3xl"
                style={{
                  transform: `translateZ(${vrPopOut ? '-90px' : '-20px'})`,
                  background: `radial-gradient(ellipse 68% 64% at 50% 48%, rgba(${activePalette.glowRgb}, ${vrPopOut ? 0.42 : 0.25}) 0%, rgba(${activePalette.secondaryRgb}, 0.16) 44%, rgba(2,5,12,0) 76%)`,
                }}
              />

              {/* Layer 2: Volumetric Upward Projector Light Cone rising from the emitter base */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[6%] left-1/2 h-[88%] w-[94%] -translate-x-1/2"
                style={{
                  transform: `translateZ(${vrPopOut ? '-28px' : '-8px'})`,
                  clipPath: 'polygon(6% 0%, 94% 0%, 74% 100%, 26% 100%)',
                  background: `linear-gradient(to top, rgba(${activePalette.glowRgb}, ${vrPopOut ? 0.34 : 0.16}) 0%, rgba(${activePalette.secondaryRgb}, 0.1) 42%, rgba(${activePalette.glowRgb}, 0.03) 78%, transparent 100%)`,
                }}
              />

              {/* Style Overlay inside open air behind/around hologram */}
              {holoStyle === 'aurora' && (
                <div
                  aria-hidden="true"
                  className="animate-holo-aurora pointer-events-none absolute inset-x-0 top-0 bottom-8 opacity-45 blur-xl"
                  style={{
                    transform: 'translateZ(-55px)',
                    backgroundImage: `linear-gradient(125deg, rgba(${activePalette.glowRgb}, 0.42), rgba(2,5,12,0) 35%, rgba(${activePalette.secondaryRgb}, 0.38) 68%, rgba(${activePalette.glowRgb}, 0.26))`,
                  }}
                />
              )}
              {holoStyle === 'prism' && (
                <div
                  aria-hidden="true"
                  className="animate-holo-prism pointer-events-none absolute inset-4 rounded-full opacity-35"
                  style={{
                    transform: 'translateZ(-40px)',
                    backgroundImage: `repeating-linear-gradient(45deg, rgba(${activePalette.glowRgb}, 0.28) 0px, rgba(${activePalette.glowRgb}, 0.28) 1px, transparent 1px, transparent 20px), repeating-linear-gradient(-45deg, rgba(${activePalette.secondaryRgb}, 0.22) 0px, rgba(${activePalette.secondaryRgb}, 0.22) 1px, transparent 1px, transparent 20px)`,
                    maskImage: 'radial-gradient(ellipse 68% 72% at 50% 48%, black 35%, transparent 90%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 68% 72% at 50% 48%, black 35%, transparent 90%)',
                  }}
                />
              )}
              {holoStyle === 'crystal' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 opacity-40"
                  style={{
                    transform: 'translateZ(-40px)',
                    backgroundImage: `radial-gradient(rgba(${activePalette.glowRgb}, 0.65) 1.2px, transparent 1.2px), radial-gradient(rgba(${activePalette.secondaryRgb}, 0.55) 1px, transparent 1px)`,
                    backgroundSize: '22px 22px',
                    backgroundPosition: '0 0, 11px 11px',
                    maskImage: 'radial-gradient(ellipse 68% 72% at 50% 48%, black 40%, transparent 92%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 68% 72% at 50% 48%, black 40%, transparent 92%)',
                  }}
                />
              )}
              {holoStyle === 'wireframe' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2 opacity-35"
                  style={{
                    transform: 'translateZ(-36px)',
                    backgroundImage: `linear-gradient(to right, rgba(${activePalette.glowRgb}, 0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(${activePalette.glowRgb}, 0.24) 1px, transparent 1px)`,
                    backgroundSize: '34px 34px',
                    maskImage: 'radial-gradient(ellipse 68% 72% at 50% 48%, black 38%, transparent 90%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 68% 72% at 50% 48%, black 38%, transparent 90%)',
                  }}
                />
              )}

              {/* Layer 3: Glowing 3D VR Floor Emitter Pedestal (perspective base) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[2%] left-1/2 h-28 w-[90%] -translate-x-1/2"
                style={{
                  transform: `translateZ(${vrPopOut ? '-12px' : '0px'}) rotateX(75deg)`,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Solid glowing emitter disc core */}
                <div
                  className="absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    background: `radial-gradient(circle, rgba(255,255,255,0.65) 0%, rgba(${activePalette.glowRgb}, 0.65) 32%, rgba(${activePalette.glowRgb}, 0.08) 72%, transparent 100%)`,
                    boxShadow: `0 0 60px rgba(${activePalette.glowRgb}, 0.68)`,
                  }}
                />
                {/* Outer projector ring */}
                <div
                  className="animate-ring-pulse absolute left-1/2 top-1/2 h-full w-full rounded-full border-2"
                  style={{
                    borderColor: `rgba(${activePalette.glowRgb}, 0.85)`,
                    boxShadow: `0 0 36px rgba(${activePalette.glowRgb}, 0.55), inset 0 0 24px rgba(${activePalette.secondaryRgb}, 0.35)`,
                  }}
                />
                {/* Counter-rotating dashed holographic ring */}
                <div
                  className="absolute left-1/2 top-1/2 h-[82%] w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed"
                  style={{ borderColor: `rgba(${activePalette.secondaryRgb}, 0.78)` }}
                />
              </div>

              {/* Layer 4: BACK Half of Tilted 3D Depth Ring (passes BEHIND the girl's shoulders) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[60%] h-28 w-[96%] -translate-x-1/2 -translate-y-1/2"
                style={{
                  transform: `translateZ(${vrPopOut ? '-26px' : '0px'}) rotateX(74deg)`,
                  clipPath: 'inset(0 0 50% 0)',
                }}
              >
                <div
                  className="h-full w-full rounded-full border-2"
                  style={{
                    borderColor: `rgba(${activePalette.secondaryRgb}, 0.72)`,
                    boxShadow: `0 0 24px rgba(${activePalette.secondaryRgb}, 0.45)`,
                  }}
                />
              </div>

              {/* Celebration Halo Burst Effect */}
              {celebrationKey > 0 && (
                <div
                  key={`halo-${celebrationKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ transform: 'translateZ(30px)' }}
                >
                  <div
                    className="animate-welcome-halo absolute left-1/2 top-[48%] h-64 w-64 rounded-full border-2"
                    style={{
                      borderColor: activePalette.accent,
                      boxShadow: `0 0 42px ${activePalette.accent}, inset 0 0 36px rgba(${activePalette.secondaryRgb}, 0.45)`,
                    }}
                  />
                </div>
              )}

              {/* Layer 5: POP-OUT VOLUMETRIC GIRL emerging straight out of the projector beam */}
              <div
                className="pointer-events-none relative h-[106%] w-full -translate-y-4 overflow-visible"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: vrPopOut ? 'translateZ(84px) scale(1.06)' : 'translateZ(0px) scale(1)',
                  transition: 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <div
                  className="animate-holo-float relative h-full w-full overflow-visible"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                {(holoStyle === 'neon' || holoStyle === 'glitch') && (
                  <>
                    <img
                      src={activeLook.imagePath}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className={`holo-image-mask pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom opacity-60 ${
                        holoStyle === 'glitch' ? 'animate-holo-glitch-slice-a' : ''
                      }`}
                      style={{
                        transform: 'translate3d(-7px, 0, -10px)',
                        filter: 'hue-rotate(155deg) saturate(2.3) contrast(1.12)',
                        mixBlendMode: 'screen',
                      }}
                    />
                    <img
                      src={activeLook.imagePath}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className={`holo-image-mask pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom opacity-60 ${
                        holoStyle === 'glitch' ? 'animate-holo-glitch-slice-b' : ''
                      }`}
                      style={{
                        transform: 'translate3d(7px, 0, -10px)',
                        filter: 'hue-rotate(-145deg) saturate(2.3) contrast(1.12)',
                        mixBlendMode: 'screen',
                      }}
                    />
                  </>
                )}

                <img
                  key={activeLook.id}
                  src={activeLook.imagePath}
                  alt={isHi ? activeLook.nameHi : activeLook.nameEn}
                  draggable={false}
                  className={`holo-image-mask h-full w-full object-contain object-bottom transition-[filter] duration-300 ${
                    lookScanKey > 0 ? 'animate-dress-reveal' : ''
                  } ${holoStyle === 'glitch' ? 'animate-holo-glitch' : 'animate-holo-flicker'}`}
                  style={{
                    filter: `${combinedImageFilter} drop-shadow(0 0 ${Math.round(
                      22 + audioEnergy * 28
                    )}px rgba(${activePalette.glowRgb}, ${vrPopOut ? 0.68 : 0.45})) drop-shadow(0 12px 32px rgba(${activePalette.secondaryRgb}, 0.24))`,
                    mixBlendMode: 'screen',
                  }}
                />

                {/* Scanline sweep overlay for Scanlines & Prism styles */}
                {(holoStyle === 'scanlines' || holoStyle === 'prism') && (
                  <>
                    <div
                      aria-hidden="true"
                      className="holo-scanlines holo-image-mask pointer-events-none absolute inset-0 opacity-65"
                    />
                    <div
                      aria-hidden="true"
                      className="holo-image-mask pointer-events-none absolute inset-0 overflow-hidden"
                    >
                      <div
                        className="animate-holo-sweep absolute inset-x-0 top-0 h-24"
                        style={{
                          background: `linear-gradient(to bottom, transparent 0%, rgba(${activePalette.glowRgb}, 0.22) 48%, rgba(255,255,255,0.34) 52%, transparent 100%)`,
                        }}
                      />
                    </div>
                  </>
                )}

                {/* Golden Stardust Bokeh overlay */}
                {holoStyle === 'stardust' && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                    {[
                      { left: '12%', top: '18%', s: 7 },
                      { left: '86%', top: '22%', s: 9 },
                      { left: '20%', top: '60%', s: 6 },
                      { left: '82%', top: '56%', s: 8 },
                      { left: '50%', top: '8%', s: 6 },
                      { left: '16%', top: '40%', s: 5 },
                      { left: '84%', top: '42%', s: 6 },
                    ].map((dot, i) => (
                      <span
                        key={i}
                        className="animate-holo-flicker absolute rounded-full"
                        style={{
                          left: dot.left,
                          top: dot.top,
                          width: dot.s,
                          height: dot.s,
                          backgroundColor: i % 2 === 0 ? '#fde68a' : activePalette.accent,
                          boxShadow: `0 0 14px ${i % 2 === 0 ? '#fbbf24' : activePalette.accent}`,
                        }}
                      />
                    ))}
                  </div>
                )}
                {/* Tilt-reactive specular holographic glass sheen sweeping across the figure */}
                <div
                  ref={sheenRef}
                  aria-hidden="true"
                  className="holo-image-mask pointer-events-none absolute inset-0"
                  style={{ opacity: 0, mixBlendMode: 'screen' }}
                />
                </div>
              </div>

              {/* Layer 6: FRONT Half of Tilted 3D Depth Ring (passes IN FRONT of the girl -> true VR pop-out occlusion!) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[60%] h-28 w-[96%] -translate-x-1/2 -translate-y-1/2"
                style={{
                  transform: `translateZ(${vrPopOut ? '138px' : '12px'}) rotateX(74deg)`,
                  clipPath: 'inset(50% 0 0 0)',
                }}
              >
                <div
                  className="h-full w-full rounded-full border-2"
                  style={{
                    borderColor: activePalette.accent,
                    boxShadow: `0 0 28px ${activePalette.accent}, inset 0 0 12px rgba(255,255,255,0.45)`,
                  }}
                />
              </div>

              {/* Layer 7: Foreground Floating VR Stardust Particles closer than the girl */}
              {vrPopOut && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ transform: 'translateZ(155px)' }}
                >
                  {[
                    { left: '10%', top: '34%', s: 4 },
                    { left: '88%', top: '28%', s: 5 },
                    { left: '18%', top: '70%', s: 3.5 },
                    { left: '82%', top: '66%', s: 4.5 },
                    { left: '72%', top: '16%', s: 3 },
                  ].map((p, i) => (
                    <span
                      key={i}
                      className="animate-holo-flicker absolute rounded-full bg-white"
                      style={{
                        left: p.left,
                        top: p.top,
                        width: p.s,
                        height: p.s,
                        boxShadow: `0 0 10px ${i % 2 === 0 ? activePalette.accent : activePalette.secondary}`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Layer 8: Floating 3D Hologram Nameplate hovering forward in open space */}
              {vrPopOut && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[12%] left-1/2 -translate-x-1/2 whitespace-nowrap text-center"
                  style={{ transform: 'translateZ(124px)' }}
                >
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border bg-[#02050c]/65 px-3 py-1 text-[11px] font-medium tracking-wide text-white"
                    style={{
                      borderColor: `${activePalette.accent}aa`,
                      boxShadow: `0 0 18px -4px ${activePalette.accent}`,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: activePalette.accent }}
                    />
                    <span>{activeLook.nativeGreeting}</span>
                    <span className="text-slate-400">·</span>
                    <span style={{ color: activePalette.accent }}>
                      {isHi ? activeLook.countryHi : activeLook.countryEn}
                    </span>
                  </span>
                </div>
              )}
            </div>

            {/* Celebration Confetti Overlay */}
            <CardConfettiOverlay ref={confettiRef} />

            {/* Transient Welcome Celebration Banner */}
            {celebrationBanner && (
              <div
                className="animate-dress-reveal pointer-events-none absolute inset-x-4 top-2 z-30 rounded-xl border px-3.5 py-2 text-center text-xs font-semibold text-white"
                style={{
                  backgroundColor: 'rgba(2, 5, 12, 0.9)',
                  borderColor: `${activePalette.accent}cc`,
                  boxShadow: `0 0 24px -6px ${activePalette.accent}`,
                }}
              >
                {celebrationBanner}
              </div>
            )}

            {/* Touch-friendly Floating Prev / Next Chevrons */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStepLook(-1);
              }}
              aria-label={isHi ? 'पिछली होस्ट' : 'Previous welcome girl'}
              className="absolute left-1 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-[#02050c]/82 text-white transition-colors hover:border-white/45 sm:left-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStepLook(1);
              }}
              aria-label={isHi ? 'अगली होस्ट' : 'Next welcome girl'}
              className="absolute right-1 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-[#02050c]/82 text-white transition-colors hover:border-white/45 sm:right-0"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Minimal Floating Pedestal Caption (sits below the 3D hologram, never boxing her in) */}
          <div className="mt-1 text-center">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium" style={{ color: activePalette.accent }}>
              <span>{activeLook.nativeGreeting}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300">{isHi ? activeLook.countryHi : activeLook.countryEn}</span>
              {isPlaying && (
                <span className="ml-1 inline-flex items-end gap-0.5" aria-hidden="true">
                  {[0.55, 1, 0.7].map((mult, idx) => (
                    <span
                      key={idx}
                      className="w-1 rounded-full transition-[height] duration-100"
                      style={{
                        height: `${Math.round(4 + audioEnergy * 10 * mult)}px`,
                        backgroundColor: activePalette.accent,
                      }}
                    />
                  ))}
                </span>
              )}
            </div>
            <p className="mt-0.5 font-display text-xl font-semibold text-white">
              {isHi ? activeLook.nameHi : activeLook.nameEn}
            </p>
            <p className="mx-auto mt-0.5 max-w-xs text-xs text-slate-300/85">
              {isHi ? activeLook.greetingHi : activeLook.greetingEn}
            </p>
          </div>

          {/* Action Row: Open in True 3D VR/AR + Celebrate + Depth Toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {onOpenInVR && (
              <button
                type="button"
                onClick={() => onOpenInVR(activeLook.imagePath)}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#02050c] whitespace-nowrap transition-transform hover:opacity-95 active:scale-[0.98]"
                style={{ backgroundColor: activePalette.accent }}
              >
                <Glasses className="h-4 w-4 shrink-0" />
                <span>{isHi ? 'असली 3D VR / AR में देखें' : 'Open in 3D VR / AR'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleLaunchCelebration()}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/18 bg-white/[0.06] px-3.5 py-2.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-white/40"
            >
              <PartyPopper className="h-3.5 w-3.5 shrink-0" style={{ color: activePalette.accent }} />
              <span>{isHi ? 'जश्न' : 'Celebrate'}</span>
            </button>

            <button
              type="button"
              aria-pressed={vrPopOut}
              onClick={() => setVrPopOut((v) => !v)}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                borderColor: vrPopOut ? `${activePalette.accent}99` : 'rgba(255,255,255,0.16)',
                color: vrPopOut ? '#ffffff' : '#94a3b8',
              }}
              title={isHi ? '3D पॉप-आउट गहराई टॉगल करें' : 'Toggle 3D pop-out depth'}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" style={vrPopOut ? { color: activePalette.accent } : undefined} />
              <span>{vrPopOut ? '3D Pop' : 'Flat'}</span>
            </button>

            <button
              type="button"
              aria-pressed={gyro.active}
              onClick={() => void gyro.toggle(isHi)}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                borderColor: gyro.active ? `${activePalette.accent}bb` : 'rgba(255,255,255,0.16)',
                color: gyro.active ? '#ffffff' : '#94a3b8',
              }}
              title={isHi ? 'फ़ोन झुकाकर 3D होलोग्राम घुमाएँ' : 'Tilt phone hands-free for 3D depth'}
            >
              <Compass className="h-3.5 w-3.5 shrink-0" style={gyro.active ? { color: activePalette.accent } : undefined} />
              <span>{isHi ? 'गायरो' : 'Gyro'}</span>
            </button>

            <button
              type="button"
              onClick={handleSyncToMainStage}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.03] px-3 py-2.5 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:border-white/35 hover:text-white"
            >
              <Wand2 className="h-3.5 w-3.5 shrink-0" style={{ color: activePalette.accent }} />
              <span>{isHi ? 'मंच' : 'Stage'}</span>
            </button>
          </div>
          {gyro.notice && (
            <p className="mt-2 text-center text-[11px] text-amber-200/85">{gyro.notice}</p>
          )}
        </div>

        {/* Right: Responsive Multi-Panel Customizer */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          {/* Smooth horizontally-scrollable tabs on phones */}
          <div
            role="tablist"
            aria-label={isHi ? 'वेलकम गर्ल कस्टमाइज़ेशन' : 'Welcome Girls customization'}
            className="flex items-center gap-5 overflow-x-auto border-b border-white/12 pb-px"
          >
            {(
              [
                { id: 'clothes', labelEn: 'Girls & Clothes', labelHi: 'गर्ल्स व पोशाक', Icon: Shirt },
                { id: 'colour', labelEn: 'Colours & Glow', labelHi: 'रंग और ग्लो', Icon: Palette },
                { id: 'style', labelEn: 'Holo Styles (8)', labelHi: 'होलो स्टाइल्स (8)', Icon: Layers },
                { id: 'music', labelEn: 'Music & Moment', labelHi: 'संगीत व उत्सव', Icon: Music },
              ] as const
            ).map(({ id, labelEn, labelHi, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`relative -mb-px flex shrink-0 cursor-pointer items-center gap-2 border-b-2 pb-3 text-sm font-medium whitespace-nowrap transition-colors ${
                    active ? 'text-white' : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                  style={active ? { borderBottomColor: activePalette.accent } : undefined}
                >
                  <Icon
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: active ? activePalette.accent : '#64748b' }}
                  />
                  <span>{isHi ? labelHi : labelEn}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Welcome Girls by Country & Outfits */}
          {activeTab === 'clothes' && (
            <div className="animate-dress-reveal flex flex-col gap-4">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'all', en: `All (${WELCOME_LOOKS.length})`, hi: `सभी (${WELCOME_LOOKS.length})` },
                    { id: 'india', en: 'India', hi: 'भारत' },
                    { id: 'usa', en: 'America', hi: 'अमेरिका' },
                    { id: 'china', en: 'China', hi: 'चीन' },
                    { id: 'pakistan', en: 'Pakistan', hi: 'पाकिस्तान' },
                    { id: 'uk', en: 'UK', hi: 'यूके' },
                    { id: 'couture', en: 'Couture', hi: 'कौचर' },
                  ] as const
                ).map((cat) => {
                  const active = lookCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setLookCategory(cat.id)}
                      className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'border-white/30 bg-white/14 text-white'
                          : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isHi ? cat.hi : cat.en}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                {filteredLooks.map((look) => {
                  const active = look.id === selectedLookId;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => handleSelectLook(look, true)}
                      aria-pressed={active}
                      className={`dress-gallery-card group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-[#070e1d]/90 text-left ${
                        active ? 'text-white' : 'border-white/12 text-slate-300 hover:border-white/35'
                      }`}
                      style={
                        {
                          '--card-accent': active ? activePalette.accent : look.accentHex,
                          borderColor: active ? `${activePalette.accent}cc` : undefined,
                        } as React.CSSProperties
                      }
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#02050c]">
                        <img
                          src={look.imagePath}
                          alt={isHi ? look.nameHi : look.nameEn}
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          style={
                            active && combinedImageFilter !== 'none'
                              ? { filter: combinedImageFilter }
                              : undefined
                          }
                        />
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-[#02050c]/82 px-1.5 py-0.5 text-[9px] font-medium text-slate-200">
                          {isHi ? look.countryHi : look.countryEn}
                        </span>
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11px] font-semibold text-white">
                          {isHi ? look.nameHi : look.nameEn}
                        </p>
                        <p className="truncate text-[10px] text-slate-400">
                          {isHi ? look.outfitHi : look.outfitEn}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 2: Colours & Fine-Tuning */}
          {activeTab === 'colour' && (
            <div className="animate-dress-reveal flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {COLOR_PALETTES.map((pal) => {
                  const active = pal.id === paletteId;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => setPaletteId(pal.id)}
                      aria-pressed={active}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                        active
                          ? 'bg-white/12 text-white'
                          : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/30'
                      }`}
                      style={active ? { borderColor: `${pal.accent}cc` } : undefined}
                    >
                      <span
                        aria-hidden="true"
                        className="h-7 w-7 shrink-0 rounded-full border border-white/35"
                        style={{ background: pal.swatch }}
                      />
                      <span className="text-xs font-semibold">
                        {isHi ? pal.labelHi : pal.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-4 rounded-xl border border-white/12 bg-[#070e1d]/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-200">
                    {isHi ? 'बारीक रंग नियंत्रण (Hue & Saturation)' : 'Fine-Tune Shade (Hue & Saturation)'}
                  </span>
                  <button
                    type="button"
                    disabled={hueShift === 0 && saturation === 100}
                    onClick={() => {
                      setHueShift(0);
                      setSaturation(100);
                    }}
                    className="flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-white/35 disabled:opacity-40"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{isHi ? 'रीसेट' : 'Reset'}</span>
                  </button>
                </div>

                <label className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="w-16 shrink-0 sm:w-20">{isHi ? 'ह्यू' : 'Hue'}</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={hueShift}
                    onChange={(e) => setHueShift(Number(e.target.value))}
                    className="holo-hue-range min-w-0 flex-1 cursor-pointer"
                  />
                  <span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-white">
                    {hueShift > 0 ? `+${hueShift}°` : `${hueShift}°`}
                  </span>
                </label>

                <label className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="w-16 shrink-0 sm:w-20">{isHi ? 'सैचुरेशन' : 'Saturation'}</span>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={1}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="holo-sat-range min-w-0 flex-1 cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #64748b 0%, ${activePalette.accent} 60%, ${activePalette.secondary} 100%)`,
                    }}
                  />
                  <span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-white">
                    {saturation}%
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Tab 3: 8 Holographic Styles & Designs */}
          {activeTab === 'style' && (
            <div className="animate-dress-reveal grid grid-cols-2 gap-3 sm:grid-cols-4">
              {HOLO_STYLES.map((styleOpt) => {
                const active = styleOpt.id === holoStyle;
                const Icon =
                  styleOpt.id === 'scanlines'
                    ? ScanLine
                    : styleOpt.id === 'prism'
                      ? Sparkles
                      : styleOpt.id === 'aurora'
                        ? Wand2
                        : styleOpt.id === 'crystal'
                          ? Grid3X3
                          : styleOpt.id === 'neon'
                            ? Zap
                            : styleOpt.id === 'stardust'
                              ? Stars
                              : styleOpt.id === 'wireframe'
                                ? Layers
                                : Zap;
                return (
                  <button
                    key={styleOpt.id}
                    type="button"
                    onClick={() => setHoloStyle(styleOpt.id)}
                    aria-pressed={active}
                    className={`flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? 'bg-white/12 text-white'
                        : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/30'
                    }`}
                    style={active ? { borderColor: `${activePalette.accent}cc` } : undefined}
                  >
                    <Icon
                      className="h-4 w-4"
                      style={{ color: active ? activePalette.accent : '#94a3b8' }}
                    />
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {isHi ? styleOpt.labelHi : styleOpt.labelEn}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                        {isHi ? styleOpt.descHi : styleOpt.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab 4: Music Vibe & Welcome Celebration Moments */}
          {activeTab === 'music' && (
            <div className="animate-dress-reveal flex flex-col gap-5">
              <div className="rounded-xl border border-white/12 bg-[#070e1d]/80 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Volume2 className="h-3.5 w-3.5" style={{ color: activePalette.accent }} />
                    <span>{isHi ? 'उत्सव संगीत चुनें' : 'Welcome Music Soundtrack'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/18 bg-white/[0.06] px-3 py-1 text-xs font-medium text-white hover:border-white/35"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" style={{ color: activePalette.accent }} />
                    ) : (
                      <Play className="h-3.5 w-3.5" style={{ color: activePalette.accent }} />
                    )}
                    <span>
                      {isPlaying ? (isHi ? 'रोकें' : 'Pause') : isHi ? 'चलाएँ' : 'Play'}
                    </span>
                  </button>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {TRACKS.map((track) => {
                    const active = activeTrack === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => onSelectTrack(track.id)}
                        className={`flex cursor-pointer flex-col items-start rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'bg-white/12 text-white'
                            : 'border-white/10 bg-[#02050c]/60 text-slate-300 hover:border-white/30'
                        }`}
                        style={active ? { borderColor: `${activePalette.accent}cc` } : undefined}
                      >
                        <p className="text-xs font-semibold text-white">
                          {isHi ? track.titleHi : track.titleEn}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {isHi ? track.moodHi : track.moodEn} · {track.bpm} BPM
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-white/12 bg-[#070e1d]/80 p-4">
                <p className="mb-3 text-xs font-semibold text-white">
                  {isHi ? 'स्वागत उत्सव पल चलाएँ' : 'Launch a Celebration Moment'}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {CELEBRATION_MOMENTS.map((moment) => {
                    const active = moment.id === momentId;
                    return (
                      <button
                        key={moment.id}
                        type="button"
                        onClick={() => handleLaunchCelebration(moment.id)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'bg-white/12 text-white'
                            : 'border-white/10 bg-[#02050c]/60 text-slate-300 hover:border-white/30 hover:text-white'
                        }`}
                        style={active ? { borderColor: `${activePalette.accent}cc` } : undefined}
                      >
                        <span>{isHi ? moment.labelHi : moment.labelEn}</span>
                        <Sparkles
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: activePalette.accent }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Responsive Summary & Quick Celebrate Bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#070e1d]/65 px-4 py-3 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <strong className="text-white">{isHi ? 'देश:' : 'Host:'}</strong>{' '}
                {isHi ? activeLook.countryHi : activeLook.countryEn}
              </span>
              <span>
                <strong className="text-white">{isHi ? 'रंग:' : 'Colour:'}</strong>{' '}
                {isHi ? activePalette.labelHi : activePalette.labelEn}
              </span>
              <span>
                <strong className="text-white">{isHi ? 'स्टाइल:' : 'Style:'}</strong>{' '}
                {isHi ? activeStyle.labelHi : activeStyle.labelEn}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleLaunchCelebration('finale')}
              className="w-fit cursor-pointer font-semibold whitespace-nowrap transition-opacity hover:opacity-85"
              style={{ color: activePalette.accent }}
            >
              {isHi ? 'उत्सव शुरू करें →' : 'Celebrate Now →'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
