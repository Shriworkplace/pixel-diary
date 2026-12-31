import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Palette, Sparkles, User } from 'lucide-react';
import {
  MOOD_COLOR_CHOICES,
  MOOD_SYMBOLS,
  MOODS,
  ThemeId,
} from '../types';
import { getReadableInk, PALETTE_PRESETS, THEMES, ThemeTokens } from '../themes';
import { AppLogo } from './AppLogo';
import { MoodFace } from './MoodFace';

interface OnboardingFlowProps {
  initialName: string;
  initialPalette: [string, string, string, string, string];
  initialTheme: ThemeId;
  accentColor: string;
  theme: ThemeTokens;
  onComplete: (result: {
    userName: string;
    palette: [string, string, string, string, string];
    theme: ThemeId;
  }) => void;
  onSkip: () => void;
}

const MOOD_HINTS = [
  'Best, joyful, energized days',
  'Happy, calm, solid days',
  'Neutral, ordinary days',
  'Tired, stressed, low days',
  'Tough, rough, hardest days',
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialName,
  initialPalette,
  initialTheme,
  accentColor,
  theme,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [userName, setUserName] = useState(initialName);
  const [palette, setPalette] = useState<[string, string, string, string, string]>([
    ...initialPalette,
  ]);
  const [selectedMood, setSelectedMood] = useState<number>(0);
  const [pickedTheme, setPickedTheme] = useState<ThemeId>(initialTheme);

  const previewTheme = THEMES[pickedTheme] ?? theme;
  const accentInk = getReadableInk(accentColor);

  const assignColor = (hex: string) => {
    setPalette((prev) => {
      const next = [...prev] as [string, string, string, string, string];
      next[selectedMood] = hex;
      return next;
    });
  };

  const finish = () => {
    onComplete({
      userName: userName.trim(),
      palette,
      theme: pickedTheme,
    });
  };

  return (
    <div
      className="pd-onboard-backdrop"
      style={{
        background: previewTheme.bg,
        color: previewTheme.ink,
      }}
    >
      <div className="pd-onboard-card" style={{ background: previewTheme.card, borderColor: previewTheme.line }}>
        {/* Header Progress */}
        <div className="pd-row-between" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <AppLogo size={28} />
            <span style={{ fontWeight: 700, fontSize: 15 }}>Pixel Diary</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="pd-onboard-dots" aria-label={`Step ${step + 1} of 3`}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`pd-onboard-dot ${i === step ? 'is-active' : ''} ${i < step ? 'is-done' : ''}`}
                  style={{
                    background: i <= step ? accentColor : previewTheme.line,
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="pd-muted-xs"
              style={{ fontWeight: 700, color: previewTheme.muted }}
              onClick={onSkip}
            >
              Skip
            </button>
          </div>
        </div>

        {/* Step 1: Name */}
        {step === 0 && (
          <div className="pd-onboard-step">
            <div
              className="pd-onboard-icon"
              style={{ background: previewTheme.pale, color: accentColor }}
            >
              <User size={26} />
            </div>
            <h1 className="pd-onboard-title">Welcome to your private diary</h1>
            <p className="pd-onboard-sub" style={{ color: previewTheme.muted }}>
              First, what should we call you? Your name stays only on this device.
            </p>

            <label className="pd-onboard-label">
              <span style={{ fontWeight: 700, fontSize: 13 }}>Your name</span>
              <input
                type="text"
                className="pd-input pd-onboard-input"
                placeholder="e.g. Alex"
                maxLength={32}
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setStep(1);
                }}
                autoFocus
                style={{
                  background: previewTheme.cardAlt,
                  borderColor: previewTheme.line,
                  color: previewTheme.ink,
                }}
              />
            </label>

            <div className="pd-onboard-rule" style={{ background: previewTheme.cardAlt, borderColor: previewTheme.line }}>
              <Sparkles size={15} color={accentColor} style={{ flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: 12.5, color: previewTheme.muted }}>
                <strong>Honest logging rule:</strong> You can log <strong>today</strong>,{' '}
                <strong>yesterday</strong>, and the <strong>day before yesterday</strong> — never
                tomorrow or older days.
              </span>
            </div>
          </div>
        )}

        {/* Step 2: Assign Mood Colors */}
        {step === 1 && (
          <div className="pd-onboard-step">
            <div
              className="pd-onboard-icon"
              style={{ background: previewTheme.pale, color: accentColor }}
            >
              <Palette size={26} />
            </div>
            <h1 className="pd-onboard-title">
              {userName.trim() ? `Pick your colors, ${userName.trim()}` : 'Pick your mood colors'}
            </h1>
            <p className="pd-onboard-sub" style={{ color: previewTheme.muted }}>
              Tap a mood below, then choose the color you want to assign to it.
            </p>

            {/* Quick mood selector strip */}
            <div className="pd-onboard-moods" role="radiogroup" aria-label="Choose mood to color">
              {MOODS.map((label, idx) => {
                const active = selectedMood === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`pd-onboard-mood-btn ${active ? 'is-selected' : ''}`}
                    style={{
                      background: active ? previewTheme.pale : previewTheme.cardAlt,
                      borderColor: active ? accentColor : 'transparent',
                    }}
                    onClick={() => setSelectedMood(idx)}
                  >
                    <MoodFace mood={idx} color={palette[idx]} size={38} />
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: previewTheme.ink }}>
                      {label}
                    </span>
                    <span style={{ fontSize: 10, color: previewTheme.muted }}>
                      {MOOD_SYMBOLS[idx]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active assignment card */}
            <div
              className="pd-onboard-assign-box"
              style={{ background: previewTheme.cardAlt, borderColor: previewTheme.line }}
            >
              <div className="pd-row-between" style={{ marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    Assign color for “{MOODS[selectedMood]}”
                  </div>
                  <div style={{ fontSize: 12, color: previewTheme.muted }}>
                    {MOOD_HINTS[selectedMood]}
                  </div>
                </div>
                <label className="pd-custom-color-chip" title="Pick any custom color">
                  <input
                    type="color"
                    value={palette[selectedMood]}
                    onChange={(e) => assignColor(e.target.value)}
                    style={{ width: 28, height: 28, border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: 11, fontWeight: 700, color: previewTheme.muted }}>
                    Custom
                  </span>
                </label>
              </div>

              <div className="pd-onboard-swatches">
                {MOOD_COLOR_CHOICES.map((hex) => {
                  const chosen = palette[selectedMood].toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      className={`pd-onboard-swatch ${chosen ? 'is-selected' : ''}`}
                      style={{
                        background: hex,
                        borderColor: chosen ? previewTheme.ink : 'rgba(0,0,0,0.12)',
                      }}
                      onClick={() => assignColor(hex)}
                      aria-label={`Assign ${hex} to ${MOODS[selectedMood]}`}
                    >
                      {chosen && <Check size={16} color={getReadableInk(hex)} strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preset shortcut */}
            <div className="pd-row-between" style={{ marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 12, color: previewTheme.muted }}>Or start with a set:</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {PALETTE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="pd-btn-sm"
                    style={{
                      background: previewTheme.card,
                      borderColor: previewTheme.line,
                      color: previewTheme.ink,
                    }}
                    onClick={() => setPalette([...p.colors])}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Pick Theme + Preview */}
        {step === 2 && (
          <div className="pd-onboard-step">
            <h1 className="pd-onboard-title">Choose your look</h1>
            <p className="pd-onboard-sub" style={{ color: previewTheme.muted }}>
              You can change your name, mood colors, or theme anytime in Settings.
            </p>

            <div className="pd-theme-grid">
              {(Object.keys(THEMES) as ThemeId[]).map((id) => {
                const t = THEMES[id];
                const active = pickedTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`pd-theme-pill ${active ? 'is-active' : ''}`}
                    style={{
                      background: t.bg,
                      color: t.ink,
                      borderColor: active ? accentColor : t.line,
                    }}
                    onClick={() => setPickedTheme(id)}
                    aria-pressed={active}
                  >
                    <span className="pd-theme-swatch" style={{ background: t.card, borderColor: t.line }} />
                    <span>{t.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Summary Preview */}
            <div
              className="pd-onboard-summary"
              style={{ background: previewTheme.cardAlt, borderColor: previewTheme.line }}
            >
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>
                {userName.trim() ? `${userName.trim()}’s Mood Palette` : 'Your Mood Palette'}
              </div>
              <div className="pd-onboard-preview-row">
                {MOODS.map((label, idx) => (
                  <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: palette[idx],
                        color: getReadableInk(palette[idx]),
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 14,
                      }}
                    >
                      {MOOD_SYMBOLS[idx]}
                    </span>
                    <span style={{ fontSize: 11, color: previewTheme.muted }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="pd-onboard-footer">
          {step > 0 ? (
            <button
              type="button"
              className="pd-btn-sm"
              style={{
                minHeight: 44,
                padding: '0 16px',
                background: previewTheme.cardAlt,
                borderColor: previewTheme.line,
                color: previewTheme.ink,
              }}
              onClick={() => setStep((s) => (s - 1) as 0 | 1 | 2)}
            >
              <ArrowLeft size={16} /> Back
            </button>
          ) : (
            <span />
          )}

          {step < 2 ? (
            <button
              type="button"
              className="pd-primary-pill"
              style={{
                minHeight: 44,
                padding: '0 20px',
                background: accentColor,
                color: accentInk,
              }}
              onClick={() => setStep((s) => (s + 1) as 0 | 1 | 2)}
            >
              Next <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="pd-primary-pill"
              style={{
                minHeight: 44,
                padding: '0 22px',
                background: accentColor,
                color: accentInk,
              }}
              onClick={finish}
            >
              Start my diary <Check size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
