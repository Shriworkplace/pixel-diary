import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Palette, Plus, Sparkles, User, X } from 'lucide-react';
import {
  getMoodSymbol,
  MAX_MOODS,
  MIN_MOODS,
  MOOD_COLOR_CHOICES,
  MOODS,
  ThemeId,
} from '../types';
import { getReadableInk, PALETTE_PRESETS, THEMES, ThemeTokens } from '../themes';
import { AppLogo } from './AppLogo';
import { MoodFace } from './MoodFace';

interface OnboardingFlowProps {
  initialName: string;
  initialPalette: string[];
  initialMoodLabels: string[];
  initialTheme: ThemeId;
  accentColor: string;
  theme: ThemeTokens;
  onComplete: (result: {
    userName: string;
    palette: string[];
    moodLabels: string[];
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
  initialMoodLabels,
  initialTheme,
  accentColor,
  theme,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [userName, setUserName] = useState(initialName);
  const [palette, setPalette] = useState<string[]>([...initialPalette]);
  const [moodLabels, setMoodLabels] = useState<string[]>([...initialMoodLabels]);
  const [selectedMood, setSelectedMood] = useState<number>(0);
  const [pickedTheme, setPickedTheme] = useState<ThemeId>(initialTheme);

  const previewTheme = THEMES[pickedTheme] ?? theme;
  const accentInk = getReadableInk(accentColor);
  const safeSelected = Math.min(selectedMood, Math.max(0, palette.length - 1));

  const assignColor = (hex: string) => {
    setPalette((prev) => {
      const next = [...prev];
      next[safeSelected] = hex;
      return next;
    });
  };

  const addMoodKey = () => {
    if (palette.length >= MAX_MOODS) return;
    const nextColor = MOOD_COLOR_CHOICES[palette.length % MOOD_COLOR_CHOICES.length];
    const nextIdx = palette.length;
    setPalette((prev) => [...prev, nextColor]);
    setMoodLabels((prev) => [...prev, `Key ${nextIdx + 1}`]);
    setSelectedMood(nextIdx);
  };

  const removeMoodKey = (idx: number) => {
    if (palette.length <= MIN_MOODS) return;
    setPalette((prev) => prev.filter((_, i) => i !== idx));
    setMoodLabels((prev) => prev.filter((_, i) => i !== idx));
    setSelectedMood((cur) => Math.max(0, cur >= idx ? cur - 1 : cur));
  };

  const finish = () => {
    onComplete({
      userName: userName.trim(),
      palette,
      moodLabels: moodLabels.map((l, i) => l.trim() || `Key ${i + 1}`),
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

        {/* Step 2: Assign Mood Keys & Colors (+ Add Key button!) */}
        {step === 1 && (
          <div className="pd-onboard-step">
            <div
              className="pd-onboard-icon"
              style={{ background: previewTheme.pale, color: accentColor }}
            >
              <Palette size={26} />
            </div>
            <h1 className="pd-onboard-title">
              {userName.trim() ? `Pick your keys, ${userName.trim()}` : 'Pick your mood keys'}
            </h1>
            <p className="pd-onboard-sub" style={{ color: previewTheme.muted }}>
              Tap a key to rename it or assign a color. Add as many keys as you need.
            </p>

            {/* Key strip + Add key button */}
            <div className="pd-onboard-moods" role="radiogroup" aria-label="Choose key to edit">
              {moodLabels.map((label, idx) => {
                const active = safeSelected === idx;
                return (
                  <button
                    key={idx}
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
                    <MoodFace mood={idx} color={palette[idx]} size={36} />
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: previewTheme.ink,
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
              {palette.length < MAX_MOODS && (
                <button
                  type="button"
                  className="pd-onboard-mood-btn"
                  style={{
                    background: 'transparent',
                    borderColor: accentColor,
                    borderStyle: 'dashed',
                    color: accentColor,
                    justifyContent: 'center',
                  }}
                  onClick={addMoodKey}
                  aria-label="Add key"
                >
                  <Plus size={20} />
                  <span style={{ fontSize: 11, fontWeight: 700 }}>Add key</span>
                </button>
              )}
            </div>

            {/* Active assignment card */}
            <div
              className="pd-onboard-assign-box"
              style={{ background: previewTheme.cardAlt, borderColor: previewTheme.line }}
            >
              <div className="pd-habit-setting-row" style={{ marginBottom: 8 }}>
                <input
                  type="text"
                  className="pd-input"
                  style={{
                    padding: '7px 10px',
                    fontSize: 13.5,
                    background: previewTheme.card,
                    borderColor: previewTheme.line,
                    color: previewTheme.ink,
                  }}
                  maxLength={20}
                  value={moodLabels[safeSelected] ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMoodLabels((prev) => prev.map((l, i) => (i === safeSelected ? val : l)));
                  }}
                  aria-label="Selected key name"
                />
                {palette.length > MIN_MOODS && (
                  <button
                    type="button"
                    className="pd-icon-btn-sm"
                    onClick={() => removeMoodKey(safeSelected)}
                    aria-label="Remove key"
                    title="Remove key"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="pd-row-between" style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 12, color: previewTheme.muted }}>
                  {MOOD_HINTS[safeSelected] ?? 'Custom pixel key'}
                </span>
                <label className="pd-custom-color-chip" title="Pick any custom color">
                  <input
                    type="color"
                    value={palette[safeSelected]}
                    onChange={(e) => assignColor(e.target.value)}
                    style={{ width: 26, height: 26, border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: previewTheme.muted }}>
                    Custom
                  </span>
                </label>
              </div>

              <div className="pd-onboard-swatches">
                {MOOD_COLOR_CHOICES.map((hex) => {
                  const chosen = palette[safeSelected].toLowerCase() === hex.toLowerCase();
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
                      aria-label={`Assign ${hex} to ${moodLabels[safeSelected]}`}
                    >
                      {chosen && <Check size={16} color={getReadableInk(hex)} strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preset shortcut */}
            <div className="pd-row-between" style={{ marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 12, color: previewTheme.muted }}>Reset preset:</span>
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
                    onClick={() => {
                      setPalette([...p.colors]);
                      setMoodLabels([...MOODS]);
                      setSelectedMood(0);
                    }}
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
              You can add more keys, change colors, or switch themes anytime in Settings.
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

            <div
              className="pd-onboard-summary"
              style={{ background: previewTheme.cardAlt, borderColor: previewTheme.line }}
            >
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>
                {userName.trim() ? `${userName.trim()}’s Pixel Keys` : 'Your Pixel Keys'}
              </div>
              <div className="pd-onboard-preview-row" style={{ flexWrap: 'wrap' }}>
                {moodLabels.map((label, idx) => (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <span
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        background: palette[idx],
                        color: getReadableInk(palette[idx]),
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 13,
                      }}
                    >
                      {getMoodSymbol(idx)}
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
