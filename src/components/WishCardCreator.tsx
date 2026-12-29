import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Gift,
  Link2,
  MessageCircle,
  PartyPopper,
  QrCode,
  Rotate3d,
  Smartphone,
} from 'lucide-react';
import {
  buildDressImageFilter,
  clampDressShade,
  DRESS_PRESETS,
  getDressById,
  HOLO_THEMES,
  WISH_PRESETS,
  type GreetingCardData,
  type HoloThemeId,
} from '../types';
import {
  capturePreviewCardPng,
  downloadGreetingPoster,
  type PosterFormat,
} from '../utils/posterExport';
import { CardConfettiOverlay, type CardConfettiOverlayHandle } from './CardConfettiOverlay';
import { QrShareModal } from './QrShareModal';

interface WishCardCreatorProps {
  card: GreetingCardData;
  year: number;
  onChange: (next: GreetingCardData) => void;
  onCelebrate: () => void;
  onPreviewGift: () => void;
  onOpenDressGallery?: () => void;
}

export function WishCardCreator({
  card,
  year,
  onChange,
  onCelebrate,
  onPreviewGift,
  onOpenDressGallery,
}: WishCardCreatorProps) {
  const [copied, setCopied] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<PosterFormat | null>(null);
  const [includeGiftIntro, setIncludeGiftIntro] = useState(true);
  const [showQrModal, setShowQrModal] = useState(false);
  const [confettiFlash, setConfettiFlash] = useState(false);
  const [capturingPreview, setCapturingPreview] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState(false);
  const confettiRef = useRef<CardConfettiOverlayHandle | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const capturedTimerRef = useRef<number | null>(null);

  const theme = HOLO_THEMES[card.theme];
  const activeDress = getDressById(card.dress);
  const effectiveImageFilter = buildDressImageFilter(
    activeDress.id === 'sapphire' ? theme.imageFilter : 'none',
    card.dressShade
  );
  const isHi = card.lang === 'hi';

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      if (capturedTimerRef.current !== null) {
        window.clearTimeout(capturedTimerRef.current);
      }
    };
  }, []);

  const handleCapturePreview = async () => {
    if (capturingPreview) return;
    setCapturingPreview(true);
    try {
      await capturePreviewCardPng(card, year, confettiRef.current?.getCanvas());
      setCapturedPreview(true);
      onCelebrate();
      if (capturedTimerRef.current !== null) {
        window.clearTimeout(capturedTimerRef.current);
      }
      capturedTimerRef.current = window.setTimeout(() => {
        setCapturedPreview(false);
      }, 2200);
    } finally {
      setCapturingPreview(false);
    }
  };

  const handleConfettiBurst = () => {
    confettiRef.current?.burst(theme.fireworkColors);
    setConfettiFlash(true);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setConfettiFlash(false);
    }, 620);
  };

  const shareQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (card.recipient.trim()) params.set('to', card.recipient.trim());
    if (card.sender.trim()) params.set('from', card.sender.trim());
    if (card.message.trim()) params.set('msg', card.message.trim());
    params.set('theme', card.theme);
    params.set('lang', card.lang);
    if (card.dress && card.dress !== 'sapphire') params.set('dress', card.dress);
    const shade = clampDressShade(card.dressShade);
    if (shade.hue !== 0) params.set('hue', String(shade.hue));
    if (shade.saturation !== 100) params.set('sat', String(shade.saturation));
    if (includeGiftIntro) params.set('gift', '1');
    return params.toString();
  }, [card, includeGiftIntro]);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}${window.location.pathname}?${shareQuery}`;
  }, [shareQuery]);

  const whatsappUrl = useMemo(() => {
    const greetingLine = card.recipient.trim()
      ? isHi
        ? `प्रिय ${card.recipient.trim()}, नया साल ${year} मुबारक!`
        : `Happy New Year ${year}, ${card.recipient.trim()}!`
      : isHi
        ? `नव वर्ष ${year} की हार्दिक शुभकामनाएँ!`
        : `Happy New Year ${year}!`;
    const wishLine = card.message.trim() || (isHi ? WISH_PRESETS[0].bodyHi : WISH_PRESETS[0].bodyEn);
    const fromLine = card.sender.trim()
      ? isHi
        ? `\n— सप्रेम, ${card.sender.trim()}`
        : `\n— With warm wishes, ${card.sender.trim()}`
      : '';
    const ctaLine = isHi
      ? `\n\nअपना होलोग्राफिक सरप्राइज़ देखें:\n${shareUrl}`
      : `\n\nOpen your live holographic surprise:\n${shareUrl}`;
    return `https://wa.me/?text=${encodeURIComponent(`${greetingLine}\n${wishLine}${fromLine}${ctaLine}`)}`;
  }, [card, isHi, year, shareUrl]);

  const handleCopyLink = async () => {
    window.history.replaceState(null, '', `?${shareQuery}`);

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onCelebrate();
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleDownload = async (format: PosterFormat) => {
    setDownloadingFormat(format);
    try {
      await downloadGreetingPoster(card, year, format);
      onCelebrate();
    } finally {
      setDownloadingFormat(null);
    }
  };

  const previewHeading = card.recipient.trim()
    ? isHi
      ? `प्रिय ${card.recipient.trim()}, नया साल ${year} मुबारक`
      : `Happy New Year ${year}, ${card.recipient.trim()}`
    : isHi
      ? `नव वर्ष ${year} की हार्दिक शुभकामनाएँ`
      : `Happy New Year ${year}`;

  return (
    <section
      id="create"
      className="relative mx-auto w-full max-w-[1160px] px-6 py-20 lg:px-10"
    >
      <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-400">
            {isHi ? '03. व्यक्तिगत शुभकामना कार्ड' : '03. Personalized Greeting Card'}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {isHi ? 'अपना होलोग्राफिक कार्ड बनाएँ और साझा करें' : 'Create & Share Your Holographic Wish'}
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-slate-300/85">
          {isHi
            ? 'नाम और संदेश जोड़ें, पोस्टर डाउनलोड करें या सीधा होलोग्राफिक लिंक भेजें।'
            : 'Add a name and personal wish, download a high-resolution PNG card, or share a live holographic link.'}
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
        {/* Form controls */}
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-[#070e1d]/80 p-6 md:p-8 lg:col-span-6">
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-xs font-medium text-slate-300">
                  {isHi ? 'किसे भेजना है (नाम)' : 'Recipient Name'}
                </span>
                <input
                  type="text"
                  maxLength={48}
                  value={card.recipient}
                  onChange={(e) => onChange({ ...card, recipient: e.target.value })}
                  placeholder={isHi ? 'जैसे: प्रिय मित्र' : 'e.g. Aarav & Family'}
                  className="rounded-lg border border-white/15 bg-[#02050c]/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs font-medium text-slate-300">
                  {isHi ? 'आपका नाम' : 'From (Your Name)'}
                </span>
                <input
                  type="text"
                  maxLength={48}
                  value={card.sender}
                  onChange={(e) => onChange({ ...card, sender: e.target.value })}
                  placeholder={isHi ? 'जैसे: गौतम' : 'e.g. Gautam'}
                  className="rounded-lg border border-white/15 bg-[#02050c]/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-slate-300">
                {isHi ? 'त्वरित शुभकामना चुनें' : 'Quick Wish Presets'}
              </span>
              <div className="flex flex-wrap gap-2">
                {WISH_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...card,
                        message: isHi ? preset.bodyHi : preset.bodyEn,
                      })
                    }
                    className="cursor-pointer rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-white/30 hover:bg-white/[0.09] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                  >
                    {isHi ? preset.titleHi : preset.titleEn}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-xs font-medium text-slate-300">
                {isHi ? 'आपका संदेश' : 'Greeting Message'}
              </span>
              <textarea
                rows={4}
                maxLength={240}
                value={card.message}
                onChange={(e) => onChange({ ...card, message: e.target.value })}
                placeholder={
                  isHi
                    ? 'अपनी हार्दिक शुभकामनाएँ यहाँ लिखें...'
                    : 'Write your heartfelt New Year message...'
                }
                className="resize-none rounded-lg border border-white/15 bg-[#02050c]/70 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-slate-300">
                {isHi ? 'होलोग्राम रंग थीम' : 'Hologram Color Theme'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {(Object.keys(HOLO_THEMES) as HoloThemeId[]).map((id) => {
                  const t = HOLO_THEMES[id];
                  const active = card.theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...card, theme: id })}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                        active
                          ? 'border-white/40 bg-white/12 text-white'
                          : 'border-white/10 bg-transparent text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${t.swatchClass}`} aria-hidden="true" />
                      <span>{isHi ? t.labelHi : t.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">
                  {isHi ? 'ड्रेस चुनें (होलोग्राफिक वॉर्डरोब)' : 'Choose Dress Outfit'}
                </span>
                {onOpenDressGallery && (
                  <button
                    type="button"
                    onClick={onOpenDressGallery}
                    className="flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-white whitespace-nowrap transition-colors hover:border-white/35 hover:bg-white/[0.12]"
                  >
                    <Rotate3d className="h-3 w-3" style={{ color: activeDress.accentHex }} />
                    <span>{isHi ? '3D शोकेस देखें' : '3D Showcase'}</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {DRESS_PRESETS.map((dress) => {
                  const active = activeDress.id === dress.id;
                  return (
                    <button
                      key={dress.id}
                      type="button"
                      onClick={() => onChange({ ...card, dress: dress.id })}
                      aria-pressed={active}
                      title={isHi ? dress.labelHi : dress.labelEn}
                      className={`group flex cursor-pointer flex-col items-center gap-1 rounded-lg border p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                        active
                          ? 'bg-white/12 text-white'
                          : 'border-white/10 bg-[#02050c]/60 text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                      style={
                        active
                          ? {
                              borderColor: `${dress.accentHex}cc`,
                              boxShadow: `0 0 14px -5px ${dress.accentHex}`,
                            }
                          : undefined
                      }
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden rounded bg-[#02050c]">
                        <img
                          src={dress.imagePath}
                          alt={isHi ? dress.labelHi : dress.labelEn}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          style={{ objectPosition: '36% 18%' }}
                        />
                      </div>
                      <span className="w-full truncate text-center text-[10px] font-medium leading-tight">
                        {isHi ? dress.labelHi : dress.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-white/10 pt-5">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={includeGiftIntro}
                onChange={(e) => setIncludeGiftIntro(e.target.checked)}
                className="h-4 w-4 rounded border-white/25 bg-[#02050c] accent-sky-400"
              />
              <span>
                {isHi
                  ? 'लिंक खोलने पर पहले सरप्राइज़ गिफ़्ट बॉक्स दिखाएँ'
                  : 'Open shared link as a Surprise Gift Box reveal'}
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onCelebrate}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-[#04140a] whitespace-nowrap transition-transform duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 active:scale-[0.98]"
              >
                <MessageCircle className="h-4 w-4 fill-current" />
                <span>{isHi ? 'WhatsApp पर भेजें' : 'Share on WhatsApp'}</span>
              </a>

              <button
                type="button"
                onClick={() => handleDownload('story')}
                disabled={downloadingFormat !== null}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-[#02050c] whitespace-nowrap transition-transform duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 active:scale-[0.98] disabled:opacity-60"
                style={{
                  backgroundColor: theme.accent,
                  boxShadow: `0 0 24px -6px rgba(${theme.glowRgb}, 0.6)`,
                }}
              >
                <Smartphone className="h-4 w-4" />
                <span>
                  {downloadingFormat === 'story'
                    ? isHi
                      ? 'तैयार हो रहा है...'
                      : 'Creating...'
                    : isHi
                      ? 'स्टोरी / स्टेटस (9:16)'
                      : 'Story / Status (9:16)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDownload('feed')}
                disabled={downloadingFormat !== null}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors hover:border-white/35 hover:bg-white/[0.09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                <span>
                  {downloadingFormat === 'feed'
                    ? isHi
                      ? 'तैयार हो रहा है...'
                      : 'Creating...'
                    : isHi
                      ? 'पोस्टर (4:5)'
                      : 'Feed Poster (4:5)'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-white/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Link2 className="h-4 w-4" />}
                <span>
                  {copied
                    ? isHi
                      ? 'लिंक कॉपी हुआ!'
                      : 'Link Copied'
                    : isHi
                      ? 'लिंक कॉपी करें'
                      : 'Copy Link'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  window.history.replaceState(null, '', `?${shareQuery}`);
                  setShowQrModal(true);
                  onCelebrate();
                }}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors hover:border-white/35 hover:bg-white/[0.09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <QrCode className="h-4 w-4" style={{ color: theme.accent }} />
                <span>{isHi ? 'QR कोड' : 'QR Code'}</span>
              </button>

              <button
                type="button"
                onClick={onPreviewGift}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-white/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <Gift className="h-4 w-4" style={{ color: theme.accentSoft }} />
                <span>{isHi ? 'गिफ़्ट प्रीव्यू' : 'Preview Gift'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Holographic Card Preview */}
        <div
          className="relative flex flex-col items-center justify-between overflow-hidden rounded-2xl border bg-[#02050c] p-6 text-center transition-[border-color,box-shadow] duration-300 lg:col-span-6"
          style={{
            borderColor: confettiFlash ? `rgba(${theme.glowRgb}, 0.75)` : 'rgba(255, 255, 255, 0.15)',
            boxShadow: confettiFlash
              ? `0 0 84px -18px rgba(${theme.glowRgb}, 0.7), inset 0 0 38px -12px rgba(${theme.secondaryRgb}, 0.45)`
              : `0 0 70px -28px rgba(${theme.glowRgb}, 0.35)`,
          }}
        >
          {/* Direct preview action toolbar: High-res PNG capture + Instant Confetti burst */}
          <div className="absolute right-3.5 top-3.5 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={handleCapturePreview}
              disabled={capturingPreview}
              aria-label={isHi ? 'प्रीव्यू कार्ड PNG डाउनलोड करें' : 'Download card preview as high-resolution PNG'}
              title={isHi ? 'हाई-रेज़ PNG सेव करें' : 'Save High-Res PNG'}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-[#070e1d]/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm whitespace-nowrap transition-all duration-150 hover:border-white/45 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 active:scale-95 disabled:opacity-60"
            >
              {capturedPreview ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Download className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              )}
              <span>
                {capturingPreview
                  ? isHi
                    ? 'सेव हो रहा...'
                    : 'Saving...'
                  : capturedPreview
                    ? isHi
                      ? 'PNG सेव हुआ'
                      : 'Saved PNG'
                    : isHi
                      ? 'PNG सेव करें'
                      : 'Save PNG'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleConfettiBurst}
              aria-label={isHi ? 'होलोग्राफिक कन्फ़ेटी बर्स्ट चलाएँ' : 'Trigger holographic confetti burst'}
              title={isHi ? 'कन्फ़ेटी बर्स्ट चलाएँ' : 'Burst Confetti'}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-[#070e1d]/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm whitespace-nowrap transition-all duration-150 hover:border-white/45 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 active:scale-95"
              style={{
                boxShadow: confettiFlash
                  ? `0 0 22px rgba(${theme.glowRgb}, 0.65)`
                  : `0 0 18px -6px rgba(${theme.glowRgb}, 0.45)`,
              }}
            >
              <PartyPopper className="h-3.5 w-3.5" style={{ color: theme.accentSoft }} />
              <span>{isHi ? 'कन्फ़ेटी' : 'Confetti'}</span>
            </button>
          </div>

          {/* Direct multi-colored holographic confetti overlay canvas */}
          <CardConfettiOverlay ref={confettiRef} />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 34%, rgba(${theme.glowRgb}, 0.2), rgba(${theme.secondaryRgb}, 0.06) 48%, rgba(2,5,12,0) 76%)`,
            }}
          />

          <div className="relative w-full max-w-[300px]">
            <img
              key={activeDress.id}
              src={activeDress.imagePath}
              alt={
                isHi
                  ? `होलोग्राफिक कार्ड पूर्वावलोकन — ${activeDress.labelHi}`
                  : `Holographic greeting card preview — ${activeDress.labelEn}`
              }
              referrerPolicy="no-referrer"
              className="holo-image-mask animate-dress-reveal mx-auto aspect-square w-full object-contain transition-[filter] duration-500"
              style={{
                filter: effectiveImageFilter,
                mixBlendMode: 'screen',
              }}
            />
          </div>

          <div className="relative mt-2 max-w-md space-y-3 pb-2">
            <h3 className="font-display text-2xl font-semibold text-white sm:text-3xl" style={{ textWrap: 'balance' }}>
              {previewHeading}
            </h3>
            <div
              className="mx-auto h-px w-20"
              style={{ backgroundColor: `rgba(${theme.glowRgb}, 0.6)` }}
            />
            <p className="text-sm leading-relaxed text-sky-100/85">
              {card.message || (isHi ? WISH_PRESETS[0].bodyHi : WISH_PRESETS[0].bodyEn)}
            </p>
            {card.sender.trim() && (
              <p className="pt-1 text-xs font-medium" style={{ color: theme.accentSoft }}>
                {isHi ? `सप्रेम, ${card.sender.trim()}` : `With warm wishes, ${card.sender.trim()}`}
              </p>
            )}
          </div>
        </div>
      </div>

      {showQrModal && (
        <QrShareModal
          url={shareUrl}
          theme={theme}
          year={year}
          recipient={card.recipient}
          sender={card.sender}
          lang={card.lang}
          onClose={() => setShowQrModal(false)}
          onCelebrate={onCelebrate}
        />
      )}
    </section>
  );
}
