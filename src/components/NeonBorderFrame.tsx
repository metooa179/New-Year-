import type { CSSProperties } from 'react';
import {
  NEON_BORDER_COLORS,
  type HoloTheme,
  type NeonBorderConfig,
  type NeonBorderIntensity,
} from '../types';

interface NeonBorderFrameProps {
  config: NeonBorderConfig;
  theme: HoloTheme;
  energy: number;
}

const INTENSITY_METRICS: Record<
  NeonBorderIntensity,
  { opacity: number; outerBlur: number; innerBlur: number; thickness: number }
> = {
  soft: { opacity: 0.58, outerBlur: 18, innerBlur: 10, thickness: 1.5 },
  bright: { opacity: 0.84, outerBlur: 32, innerBlur: 18, thickness: 2 },
  ultra: { opacity: 1, outerBlur: 48, innerBlur: 28, thickness: 2.5 },
};

/**
 * Decorative pointer-events-none neon glow border framing the holographic stage container.
 * Supports three live styles (Pulse, Prism Flow, Cyber Corners), 5 color options,
 * 3 intensity tiers, and smooth audio/voice beat reactivity.
 */
export function NeonBorderFrame({ config, theme, energy }: NeonBorderFrameProps) {
  if (config.style === 'off') return null;

  const preset = NEON_BORDER_COLORS.find((c) => c.id === config.color);
  const primaryRgb = preset?.primaryRgb ?? theme.glowRgb;
  const secondaryRgb = preset?.secondaryRgb ?? theme.secondaryRgb;
  const primaryHex = preset?.primaryHex ?? theme.accent;
  const secondaryHex = preset?.secondaryHex ?? theme.secondary;

  const metrics = INTENSITY_METRICS[config.intensity];
  const pulse = Math.min(1, Math.max(0, energy));
  const outerBlur = Math.round(metrics.outerBlur + pulse * 26);
  const innerBlur = Math.round(metrics.innerBlur + pulse * 14);
  const baseAlpha = Math.min(0.95, metrics.opacity * (0.72 + pulse * 0.32));
  const glowAlpha = Math.min(0.75, metrics.opacity * (0.4 + pulse * 0.34));

  if (config.style === 'pulse') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2.5 z-20 rounded-[28px] sm:-inset-3.5"
      >
        <div
          className="animate-neon-breathe h-full w-full rounded-[28px] transition-shadow duration-150"
          style={{
            border: `${metrics.thickness}px solid rgba(${primaryRgb}, ${baseAlpha.toFixed(3)})`,
            boxShadow: [
              `0 0 ${outerBlur}px rgba(${primaryRgb}, ${glowAlpha.toFixed(3)})`,
              `0 0 ${Math.round(outerBlur * 0.45)}px rgba(${secondaryRgb}, ${(glowAlpha * 0.72).toFixed(3)})`,
              `inset 0 0 ${innerBlur}px rgba(${primaryRgb}, ${(glowAlpha * 0.62).toFixed(3)})`,
              `inset 0 0 ${Math.round(innerBlur * 0.5)}px rgba(${secondaryRgb}, ${(glowAlpha * 0.4).toFixed(3)})`,
            ].join(', '),
          }}
        />
      </div>
    );
  }

  if (config.style === 'prism') {
    const vars = {
      '--neon-c1': primaryHex,
      '--neon-c2': secondaryHex,
      '--neon-thickness': `${metrics.thickness}px`,
    } as CSSProperties;

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2.5 z-20 rounded-[28px] sm:-inset-3.5"
      >
        {/* Soft blurred halo ring behind the crisp rotating prism stroke */}
        <div
          className="neon-prism-ring absolute inset-0 rounded-[28px]"
          style={{
            ...vars,
            filter: `blur(${Math.round(metrics.outerBlur * 0.42 + pulse * 10)}px)`,
            opacity: Math.min(0.95, metrics.opacity * (0.62 + pulse * 0.34)),
          }}
        />
        {/* Crisp razor-sharp rotating neon border */}
        <div
          className="neon-prism-ring absolute inset-0 rounded-[28px]"
          style={{
            ...vars,
            opacity: Math.min(1, metrics.opacity * (0.85 + pulse * 0.15)),
          }}
        />
        {/* Subtle inner rim bloom unifying the stage portrait with the border */}
        <div
          className="absolute inset-0 rounded-[28px]"
          style={{
            boxShadow: `inset 0 0 ${innerBlur}px rgba(${primaryRgb}, ${(glowAlpha * 0.35).toFixed(3)})`,
          }}
        />
      </div>
    );
  }

  // 'corners' — sleek cyber HUD glowing corner brackets
  const armSize = 'clamp(34px, 9%, 56px)';
  const strokeWidth = Math.max(2, metrics.thickness + 0.5);
  const bracketGlow = `0 0 ${Math.round(outerBlur * 0.55)}px rgba(${primaryRgb}, ${(glowAlpha * 0.95).toFixed(3)}), 0 0 ${Math.round(outerBlur * 0.25)}px rgba(${secondaryRgb}, ${(glowAlpha * 0.65).toFixed(3)})`;
  const cornerColor = `rgba(${primaryRgb}, ${baseAlpha.toFixed(3)})`;
  const cornerSecondary = `rgba(${secondaryRgb}, ${baseAlpha.toFixed(3)})`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-2.5 z-20 rounded-[24px] sm:-inset-3.5"
    >
      {/* Quiet hairline perimeter tying the 4 glowing corners together */}
      <div
        className="absolute inset-0 rounded-[24px] transition-opacity duration-200"
        style={{
          border: `1px solid rgba(${primaryRgb}, ${(metrics.opacity * 0.18 + pulse * 0.12).toFixed(3)})`,
          boxShadow: `inset 0 0 ${innerBlur}px rgba(${primaryRgb}, ${(glowAlpha * 0.28).toFixed(3)})`,
        }}
      />

      {/* Top-Left Bracket */}
      <div
        className="animate-neon-breathe absolute left-0 top-0 rounded-tl-[24px]"
        style={{
          width: armSize,
          height: armSize,
          borderTop: `${strokeWidth}px solid ${cornerColor}`,
          borderLeft: `${strokeWidth}px solid ${cornerColor}`,
          boxShadow: bracketGlow,
        }}
      />
      {/* Top-Right Bracket */}
      <div
        className="animate-neon-breathe absolute right-0 top-0 rounded-tr-[24px]"
        style={{
          width: armSize,
          height: armSize,
          borderTop: `${strokeWidth}px solid ${cornerSecondary}`,
          borderRight: `${strokeWidth}px solid ${cornerSecondary}`,
          boxShadow: bracketGlow,
        }}
      />
      {/* Bottom-Left Bracket */}
      <div
        className="animate-neon-breathe absolute bottom-0 left-0 rounded-bl-[24px]"
        style={{
          width: armSize,
          height: armSize,
          borderBottom: `${strokeWidth}px solid ${cornerSecondary}`,
          borderLeft: `${strokeWidth}px solid ${cornerSecondary}`,
          boxShadow: bracketGlow,
        }}
      />
      {/* Bottom-Right Bracket */}
      <div
        className="animate-neon-breathe absolute bottom-0 right-0 rounded-br-[24px]"
        style={{
          width: armSize,
          height: armSize,
          borderBottom: `${strokeWidth}px solid ${cornerColor}`,
          borderRight: `${strokeWidth}px solid ${cornerColor}`,
          boxShadow: bracketGlow,
        }}
      />

      {/* Subtle corner node dots for precision holographic framing */}
      {[
        'left-2.5 top-2.5',
        'right-2.5 top-2.5',
        'bottom-2.5 left-2.5',
        'bottom-2.5 right-2.5',
      ].map((pos, idx) => (
        <span
          key={pos}
          className={`absolute ${pos} h-1.5 w-1.5 rounded-full`}
          style={{
            backgroundColor: idx === 0 || idx === 3 ? '#ffffff' : secondaryHex,
            boxShadow: `0 0 ${Math.round(10 + pulse * 10)}px rgba(${idx === 0 || idx === 3 ? primaryRgb : secondaryRgb}, ${baseAlpha.toFixed(3)})`,
            opacity: Math.min(1, 0.72 + pulse * 0.28),
          }}
        />
      ))}
    </div>
  );
}
