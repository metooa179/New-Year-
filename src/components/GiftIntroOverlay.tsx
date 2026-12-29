import { useState } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import type { HoloTheme, Language } from '../types';

interface GiftIntroOverlayProps {
  theme: HoloTheme;
  year: number;
  recipient: string;
  sender: string;
  lang: Language;
  onUnlock: () => void;
}

/**
 * Cinematic holographic surprise capsule reveal shown when opening a `?gift=1` link
 * or clicking "Preview Gift Intro". Unlocks with a laser scan flash, power-on chime,
 * sky name fireworks, and confetti burst.
 */
export function GiftIntroOverlay({
  theme,
  year,
  recipient,
  sender,
  lang,
  onUnlock,
}: GiftIntroOverlayProps) {
  const [unlocking, setUnlocking] = useState(false);
  const isHi = lang === 'hi';

  const handleOpen = () => {
    if (unlocking) return;
    setUnlocking(true);
    onUnlock();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#02050c] px-6 text-center transition-opacity duration-700 ${
        unlocking ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Ambient midnight halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle, rgba(${theme.glowRgb}, 0.28) 0%, rgba(${theme.secondaryRgb}, 0.12) 45%, rgba(2,5,12,0) 75%)`,
        }}
      />

      {/* Laser horizontal unlock sweep */}
      {unlocking && (
        <div
          aria-hidden="true"
          className="animate-holo-sweep pointer-events-none absolute inset-x-0 top-0 h-32"
          style={{
            background: `linear-gradient(to bottom, transparent, rgba(${theme.glowRgb}, 0.65), #ffffff, rgba(${theme.secondaryRgb}, 0.55), transparent)`,
          }}
        />
      )}

      {/* Glowing interactive holographic gift capsule */}
      <button
        type="button"
        onClick={handleOpen}
        className="group relative flex h-44 w-44 cursor-pointer items-center justify-center rounded-full transition-transform duration-300 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 active:scale-95 sm:h-52 sm:w-52"
        aria-label={isHi ? 'सरप्राइज़ गिफ़्ट खोलें' : 'Open surprise gift'}
      >
        {/* Outer rotating orbit ring */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-dashed transition-transform duration-700 group-hover:rotate-45"
          style={{
            borderColor: `rgba(${theme.glowRgb}, 0.65)`,
            animation: 'spin 14s linear infinite',
          }}
        />
        {/* Inner glowing halo */}
        <span
          aria-hidden="true"
          className="animate-ring-pulse absolute left-1/2 top-1/2 h-[82%] w-[82%] rounded-full border"
          style={{
            borderColor: `rgba(${theme.secondaryRgb}, 0.7)`,
            boxShadow: `0 0 60px rgba(${theme.glowRgb}, 0.45), inset 0 0 36px rgba(${theme.glowRgb}, 0.25)`,
          }}
        />
        <span
          className="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-[#071022]/90 backdrop-blur-md"
          style={{
            boxShadow: `0 0 40px rgba(${theme.glowRgb}, 0.5)`,
          }}
        >
          <Gift className="h-11 w-11 transition-transform duration-300 group-hover:scale-110" style={{ color: theme.accentSoft }} />
        </span>
      </button>

      <div className="relative mt-10 max-w-md space-y-3">
        <p className="text-xs font-medium tracking-wide text-slate-400">
          {sender.trim()
            ? isHi
              ? `${sender.trim()} की ओर से खास उपहार`
              : `A special surprise from ${sender.trim()}`
            : isHi
              ? `होलोग्राफिक नव वर्ष ${year}`
              : `Holographic New Year ${year}`}
        </p>

        <h2 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          {recipient.trim()
            ? isHi
              ? `${recipient.trim()}, तैयार हैं?`
              : `For ${recipient.trim()}`
            : isHi
              ? `नव वर्ष ${year} का सरप्राइज़`
              : `Open Your ${year} Surprise`}
        </h2>

        <p className="text-sm leading-relaxed text-slate-300/85">
          {isHi
            ? 'होलोग्राम, आतिशबाज़ी और संगीत शुरू करने के लिए टैप करें।'
            : 'Tap to power up the hologram, launch sky fireworks, and start the celebration music.'}
        </p>

        <div className="pt-4">
          <button
            type="button"
            onClick={handleOpen}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-7 py-3 text-sm font-semibold text-[#02050c] whitespace-nowrap transition-transform duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 active:scale-95"
            style={{
              backgroundColor: theme.accent,
              boxShadow: `0 0 36px -4px rgba(${theme.glowRgb}, 0.65)`,
            }}
          >
            <Sparkles className="h-4 w-4" />
            <span>{isHi ? 'सरप्राइज़ खोलें' : 'Unlock 2027 Surprise'}</span>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
