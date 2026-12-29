import dressCrimsonVelvet from './assets/images/dress_crimson_velvet_1798478549287.jpg';
import dressDiamondSilver from './assets/images/dress_diamond_silver_1798478553488.jpg';
import dressEmeraldGown from './assets/images/dress_emerald_gown_1798478551152.jpg';
import dressGoldenSaree from './assets/images/dress_golden_saree_1798478553864.jpg';
import dressRoseGoldLehenga from './assets/images/dress_rosegold_lehenga_1798478552668.jpg';

export type Language = 'en' | 'hi';

export type HoloThemeId = 'sapphire' | 'aurora' | 'champagne';

export type DressId =
  | 'sapphire'
  | 'crimson'
  | 'golden-saree'
  | 'emerald'
  | 'rosegold-lehenga'
  | 'diamond';

export type DressCategory = 'all' | 'western' | 'traditional';

export type TrackId = 'auld' | 'midnight' | 'pulse' | 'custom';

export type AuraIntensity = 'subtle' | 'balanced' | 'radiant';

export type FestiveSymbolMode = 'all' | 'stars' | 'hearts' | 'music' | 'none';

export type TrailShape = 'stars' | 'hearts' | 'sparks';

export type NeonBorderStyle = 'off' | 'pulse' | 'prism' | 'corners';

export type NeonBorderColor = 'theme' | 'cyan' | 'magenta' | 'gold' | 'emerald';

export type NeonBorderIntensity = 'soft' | 'bright' | 'ultra';

export interface NeonBorderConfig {
  style: NeonBorderStyle;
  color: NeonBorderColor;
  intensity: NeonBorderIntensity;
}

export interface NeonBorderColorPreset {
  id: NeonBorderColor;
  labelEn: string;
  labelHi: string;
  swatchHex: string;
  primaryRgb?: string;
  secondaryRgb?: string;
  primaryHex?: string;
  secondaryHex?: string;
}

export const NEON_BORDER_COLORS: NeonBorderColorPreset[] = [
  {
    id: 'theme',
    labelEn: 'Theme',
    labelHi: 'थीम',
    swatchHex: 'linear-gradient(135deg, var(--holo-accent), var(--holo-secondary))',
  },
  {
    id: 'cyan',
    labelEn: 'Cyan',
    labelHi: 'सियान',
    swatchHex: '#22d3ee',
    primaryRgb: '34, 211, 238',
    secondaryRgb: '56, 189, 248',
    primaryHex: '#22d3ee',
    secondaryHex: '#38bdf8',
  },
  {
    id: 'magenta',
    labelEn: 'Magenta',
    labelHi: 'मैजेंटा',
    swatchHex: '#f472b6',
    primaryRgb: '244, 114, 182',
    secondaryRgb: '192, 132, 252',
    primaryHex: '#f472b6',
    secondaryHex: '#c084fc',
  },
  {
    id: 'gold',
    labelEn: 'Gold',
    labelHi: 'सुनहरा',
    swatchHex: '#fbbf24',
    primaryRgb: '251, 191, 36',
    secondaryRgb: '251, 146, 60',
    primaryHex: '#fbbf24',
    secondaryHex: '#fb923c',
  },
  {
    id: 'emerald',
    labelEn: 'Emerald',
    labelHi: 'हरा नियॉन',
    swatchHex: '#34d399',
    primaryRgb: '52, 211, 153',
    secondaryRgb: '34, 211, 238',
    primaryHex: '#34d399',
    secondaryHex: '#22d3ee',
  },
];

export const HOLOGRAM_IMAGE_PATH =
  '/assets/aistudio/6292f7b9-8afe-4fe4-bb93-c55920c96f6f_2fd3d9a8.png';

export interface DressPreset {
  id: DressId;
  imagePath: string;
  labelEn: string;
  labelHi: string;
  styleEn: string;
  styleHi: string;
  category: Exclude<DressCategory, 'all'>;
  accentHex: string;
  swatch: string;
  recommendedTheme: HoloThemeId;
}

export const DRESS_PRESETS: DressPreset[] = [
  {
    id: 'sapphire',
    imagePath: HOLOGRAM_IMAGE_PATH,
    labelEn: 'Electric Blue',
    labelHi: 'इलेक्ट्रिक ब्लू',
    styleEn: 'Sequins Dress',
    styleHi: 'सीक्विन ड्रेस',
    category: 'western',
    accentHex: '#38bdf8',
    swatch: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    recommendedTheme: 'sapphire',
  },
  {
    id: 'crimson',
    imagePath: dressCrimsonVelvet,
    labelEn: 'Crimson Velvet',
    labelHi: 'रूबी वेलवेट',
    styleEn: 'Gala Dress',
    styleHi: 'गाला ड्रेस',
    category: 'western',
    accentHex: '#f43f5e',
    swatch: 'linear-gradient(135deg, #881337, #e11d48)',
    recommendedTheme: 'aurora',
  },
  {
    id: 'golden-saree',
    imagePath: dressGoldenSaree,
    labelEn: 'Golden Saree',
    labelHi: 'गोल्डन साड़ी',
    styleEn: 'Festive Saree',
    styleHi: 'रॉयल साड़ी',
    category: 'traditional',
    accentHex: '#fbbf24',
    swatch: 'linear-gradient(135deg, #b45309, #fde68a)',
    recommendedTheme: 'champagne',
  },
  {
    id: 'emerald',
    imagePath: dressEmeraldGown,
    labelEn: 'Emerald Gala',
    labelHi: 'एमरल्ड गाउन',
    styleEn: 'Starlight Gown',
    styleHi: 'स्टारलाइट गाउन',
    category: 'western',
    accentHex: '#10b981',
    swatch: 'linear-gradient(135deg, #065f46, #34d399)',
    recommendedTheme: 'sapphire',
  },
  {
    id: 'rosegold-lehenga',
    imagePath: dressRoseGoldLehenga,
    labelEn: 'Rose Gold',
    labelHi: 'रोज़ गोल्ड लहंगा',
    styleEn: 'Festive Lehenga',
    styleHi: 'फेस्टिव लहंगा',
    category: 'traditional',
    accentHex: '#f4a29e',
    swatch: 'linear-gradient(135deg, #be185d, #fbcfe8)',
    recommendedTheme: 'aurora',
  },
  {
    id: 'diamond',
    imagePath: dressDiamondSilver,
    labelEn: 'Diamond Pearl',
    labelHi: 'डायमंड पर्ल',
    styleEn: 'Platinum Dress',
    styleHi: 'प्लैटिनम ड्रेस',
    category: 'western',
    accentHex: '#e2e8f0',
    swatch: 'linear-gradient(135deg, #64748b, #f8fafc)',
    recommendedTheme: 'sapphire',
  },
];

export function getDressById(id?: string | null): DressPreset {
  return DRESS_PRESETS.find((d) => d.id === id) ?? DRESS_PRESETS[0];
}

export interface DressShadeConfig {
  /** Hue rotation in degrees (-180 to 180) */
  hue: number;
  /** Saturation multiplier percentage (0 to 200) */
  saturation: number;
}

export const DEFAULT_DRESS_SHADE: DressShadeConfig = {
  hue: 0,
  saturation: 100,
};

export function clampDressShade(shade?: Partial<DressShadeConfig> | null): DressShadeConfig {
  const hueRaw = Number(shade?.hue);
  const satRaw = Number(shade?.saturation);
  return {
    hue: Number.isFinite(hueRaw) ? Math.max(-180, Math.min(180, Math.round(hueRaw))) : 0,
    saturation: Number.isFinite(satRaw) ? Math.max(0, Math.min(200, Math.round(satRaw))) : 100,
  };
}

export function buildDressImageFilter(baseFilter: string, shade?: DressShadeConfig | null): string {
  const parts: string[] = [];
  if (baseFilter && baseFilter !== 'none') {
    parts.push(baseFilter);
  }
  const s = clampDressShade(shade);
  if (s.hue !== 0) {
    parts.push(`hue-rotate(${s.hue}deg)`);
  }
  if (s.saturation !== 100) {
    parts.push(`saturate(${(s.saturation / 100).toFixed(2)})`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export interface HoloTheme {
  id: HoloThemeId;
  labelEn: string;
  labelHi: string;
  accent: string;
  accentSoft: string;
  secondary: string;
  glowRgb: string;
  secondaryRgb: string;
  /** CSS filter applied subtly to harmonize the holographic image with the chosen theme */
  imageFilter: string;
  fireworkColors: string[];
  swatchClass: string;
}

export const HOLO_THEMES: Record<HoloThemeId, HoloTheme> = {
  sapphire: {
    id: 'sapphire',
    labelEn: 'Electric Blue',
    labelHi: 'इलेक्ट्रिक ब्लू',
    accent: '#38bdf8',
    accentSoft: '#7dd3fc',
    secondary: '#e879f9',
    glowRgb: '56, 189, 248',
    secondaryRgb: '232, 121, 249',
    imageFilter: 'none',
    fireworkColors: ['#38bdf8', '#7dd3fc', '#60a5fa', '#e879f9', '#f0abfc', '#ffffff'],
    swatchClass: 'bg-sky-400',
  },
  aurora: {
    id: 'aurora',
    labelEn: 'Violet Aurora',
    labelHi: 'वायलेट ऑरोरा',
    accent: '#c084fc',
    accentSoft: '#e9d5ff',
    secondary: '#22d3ee',
    glowRgb: '192, 132, 252',
    secondaryRgb: '34, 211, 238',
    imageFilter: 'hue-rotate(38deg) saturate(1.12)',
    fireworkColors: ['#c084fc', '#e879f9', '#818cf8', '#22d3ee', '#f5d0fe', '#ffffff'],
    swatchClass: 'bg-purple-400',
  },
  champagne: {
    id: 'champagne',
    labelEn: 'Golden Gala',
    labelHi: 'गोल्डन गाला',
    accent: '#fbbf24',
    accentSoft: '#fde68a',
    secondary: '#38bdf8',
    glowRgb: '251, 191, 36',
    secondaryRgb: '56, 189, 248',
    imageFilter: 'hue-rotate(155deg) saturate(0.92) brightness(1.06)',
    fireworkColors: ['#fbbf24', '#fde68a', '#f59e0b', '#fb7185', '#fef3c7', '#ffffff'],
    swatchClass: 'bg-amber-400',
  },
};

export interface TrackMeta {
  id: TrackId;
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
  bpm: number;
  moodEn: string;
  moodHi: string;
}

export const TRACKS: TrackMeta[] = [
  {
    id: 'auld',
    titleEn: 'Auld Lang Syne',
    titleHi: 'ऑल्ड लैंग साइन',
    subtitleEn: 'Music Box & Shimmer Strings',
    subtitleHi: 'म्यूज़िक बॉक्स और शिमर स्ट्रिंग्स',
    bpm: 84,
    moodEn: 'Nostalgic',
    moodHi: 'मधुर यादें',
  },
  {
    id: 'midnight',
    titleEn: 'Midnight Celebration',
    titleHi: 'मिडनाइट सेलिब्रेशन',
    subtitleEn: 'Festive Chimes & Arpeggios',
    subtitleHi: 'उत्सव की धुन और चाइम्स',
    bpm: 112,
    moodEn: 'Uplifting',
    moodHi: 'उत्साहपूर्ण',
  },
  {
    id: 'pulse',
    titleEn: 'Holographic Pulse',
    titleHi: 'होलोग्राफिक पल्स',
    subtitleEn: 'Ambient Glow & Synth Plucks',
    subtitleHi: 'एम्बिएंट ग्लो और सिंथ बीट्स',
    bpm: 94,
    moodEn: 'Dreamy',
    moodHi: 'स्वप्निल',
  },
];

export type WishCategory = 'all' | 'love' | 'prosperity' | 'wisdom';

export interface WishPreset {
  id: string;
  category: Exclude<WishCategory, 'all'>;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
}

export const WISH_PRESETS: WishPreset[] = [
  {
    id: 'radiant',
    category: 'love',
    titleEn: 'Happiness, Success & Love',
    titleHi: 'खुशियाँ, सफलता और प्रेम',
    bodyEn:
      'May this New Year bring boundless happiness, bright success, and heartfelt love into every moment of your life.',
    bodyHi:
      'यह नया साल आपके जीवन के हर पल में अपार खुशियाँ, उज्ज्वल सफलता और सच्चा प्रेम लेकर आए।',
  },
  {
    id: 'dreams',
    category: 'prosperity',
    titleEn: 'New Dreams & Horizons',
    titleHi: 'नए सपने और ऊँचाइयाँ',
    bodyEn:
      'Step into the new year with courage in your heart, clarity in your vision, and a sky full of stars lighting every path you choose.',
    bodyHi:
      'नए साल में दिल में हौसला, स्पष्ट लक्ष्य और चमकते सितारों की तरह रोशन भविष्य के साथ कदम रखें।',
  },
  {
    id: 'peace',
    category: 'wisdom',
    titleEn: 'Warmth & Peace',
    titleHi: 'शांति और सद्भाव',
    bodyEn:
      'Wishing you calm mornings, joyful evenings, good health, and cherished moments surrounded by the people who mean the most.',
    bodyHi:
      'आपको सुकून भरी सुबह, खुशनुमा शाम, उत्तम स्वास्थ्य और अपनों के साथ बिताए अनमोल पलों की शुभकामनाएँ।',
  },
  {
    id: 'bond',
    category: 'love',
    titleEn: 'Cherished Bonds',
    titleHi: 'अपनों का साथ',
    bodyEn:
      'May every gathering glow with laughter, deep affection, and memories that stay warm in your heart all year long.',
    bodyHi:
      'हर मुलाकात हँसी, अपनापन और ऐसी खूबसूरत यादों से भर जाए जो पूरे साल आपके दिल को रोशन रखे।',
  },
  {
    id: 'grace',
    category: 'love',
    titleEn: 'Kindness & Joy',
    titleHi: 'स्नेह और मुस्कान',
    bodyEn:
      'Here is to gentle days filled with gratitude, unexpected kindness, and the quiet magic of being deeply loved.',
    bodyHi:
      'आपका आने वाला हर दिन आभार, सच्ची मुस्कान और अपनों के निश्छल प्रेम की गर्माहट से सजा रहे।',
  },
  {
    id: 'abundance',
    category: 'prosperity',
    titleEn: 'Golden Abundance',
    titleHi: 'समृद्धि और वैभव',
    bodyEn:
      'May fresh opportunities unfold at every turn, rewarding your dedication with lasting growth, good fortune, and flourishing joy.',
    bodyHi:
      'आपकी मेहनत रंग लाए और नया साल आपके जीवन में नए अवसर, निरंतर प्रगति और अपार समृद्धि लेकर आए।',
  },
  {
    id: 'breakthrough',
    category: 'prosperity',
    titleEn: 'Bold Milestones',
    titleHi: 'नई उपलब्धियाँ',
    bodyEn:
      'May this year spark bold ambitions, effortless breakthroughs, and proud celebrations of everything you build.',
    bodyHi:
      'यह वर्ष आपके हर प्रयास को सफलता के शिखर तक पहुँचाए और हर दिन नई उपलब्धियों का उत्सव मनाएँ।',
  },
  {
    id: 'clarity',
    category: 'wisdom',
    titleEn: 'Clarity & Insight',
    titleHi: 'स्पष्टता और ज्ञान',
    bodyEn:
      'May quiet reflection guide every decision, bringing steady perspective, creative spark, and renewed purpose to each chapter.',
    bodyHi:
      'हर निर्णय में सही दृष्टि, आत्मिक शांति और जीवन के हर नए अध्याय में सकारात्मक ऊर्जा आपका मार्गदर्शन करे।',
  },
  {
    id: 'courage',
    category: 'wisdom',
    titleEn: 'Strength & Grace',
    titleHi: 'विवेक और साहस',
    bodyEn:
      'May you meet every turning point with grounded wisdom, patient grace, and the quiet confidence to grow beyond old limits.',
    bodyHi:
      'जीवन के हर मोड़ पर विवेक, धैर्य और आत्मविश्वास आपका साथ दे ताकि आप हर चुनौती को अवसर बना सकें।',
  },
];

export interface GreetingCardData {
  recipient: string;
  sender: string;
  message: string;
  theme: HoloThemeId;
  lang: Language;
  dress?: DressId;
  dressShade?: DressShadeConfig;
}
