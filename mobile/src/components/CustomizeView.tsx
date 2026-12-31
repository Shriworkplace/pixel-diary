import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Download,
  Eye,
  EyeOff,
  FileDown,
  RotateCcw,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CellDensity,
  CellShape,
  DEFAULT_LAYOUT,
  GridStyle,
  JournalData,
  LayoutConfig,
  MOOD_SYMBOLS,
  MOODS,
  SECTION_META,
  StreakWidgetStyle,
  ThemeId,
  TodaySectionId,
} from '../types';
import { ACCENT_PRESETS, getReadableInk, PALETTE_PRESETS, THEMES, ThemeTokens } from '../themes';

interface CustomizeViewProps {
  layout: LayoutConfig;
  onChangeLayout: (next: LayoutConfig) => void;
  journal: JournalData;
  onUpdatePalette: (idx: number, hex: string) => void;
  onApplyPalettePreset: (colors: [string, string, string, string, string]) => void;
  onUpdateHabitLabel: (idx: number, label: string) => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onOpenExport: () => void;
  onDeleteAllData: () => void;
  onToggleReminder: (enabled: boolean, time: string) => void;
  onTestReminder: () => void;
  theme: ThemeTokens;
}

export const CustomizeView: React.FC<CustomizeViewProps> = ({
  layout,
  onChangeLayout,
  journal,
  onUpdatePalette,
  onApplyPalettePreset,
  onUpdateHabitLabel,
  onExportJson,
  onImportJson,
  onOpenExport,
  onDeleteAllData,
  onToggleReminder,
  onTestReminder,
  theme,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const accentInk = getReadableInk(layout.accentColor);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...layout.todayOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeLayout({ ...layout, todayOrder: next });
  };

  const toggleVisibility = (id: TodaySectionId) => {
    const hidden = layout.hiddenSections.includes(id)
      ? layout.hiddenSections.filter((x) => x !== id)
      : [...layout.hiddenSections, id];
    onChangeLayout({ ...layout, hiddenSections: hidden });
  };

  return (
    <div className="pd-stack">
      {/* Theme & Accent */}
      <div className="pd-card">
        <div className="pd-section-title">Theme &amp; Accent</div>
        <div className="pd-theme-grid">
          {(Object.keys(THEMES) as ThemeId[]).map((id) => {
            const t = THEMES[id];
            const active = layout.theme === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-theme-pill ${active ? 'is-active' : ''}`}
                style={{
                  background: t.bg,
                  color: t.ink,
                  borderColor: active ? layout.accentColor : t.line,
                }}
                onClick={() => onChangeLayout({ ...layout, theme: id })}
                aria-pressed={active}
              >
                <span className="pd-theme-swatch" style={{ background: t.card, borderColor: t.line }} />
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginTop: 14, marginBottom: 8 }}>
          Accent Color
        </div>
        <div className="pd-color-dots">
          {ACCENT_PRESETS.map((a) => (
            <button
              key={a.color}
              type="button"
              className={`pd-color-dot ${layout.accentColor === a.color ? 'is-selected' : ''}`}
              style={{
                background: a.color,
                borderColor: layout.accentColor === a.color ? theme.ink : 'transparent',
              }}
              onClick={() => onChangeLayout({ ...layout, accentColor: a.color })}
              title={a.name}
              aria-label={`${a.name} accent color`}
            />
          ))}
        </div>
      </div>

      {/* Mood Palette & Accessibility Symbols */}
      <div className="pd-card">
        <div className="pd-section-title">Mood Palette &amp; Accessibility</div>
        <div className="pd-preset-row">
          {PALETTE_PRESETS.map((preset) => {
            const matches = preset.colors.every((c, i) => c.toLowerCase() === journal.palette[i].toLowerCase());
            return (
              <button
                key={preset.id}
                type="button"
                className={`pd-preset-card ${matches ? 'is-selected' : ''}`}
                style={{
                  background: theme.cardAlt,
                  borderColor: matches ? layout.accentColor : theme.line,
                }}
                onClick={() => onApplyPalettePreset(preset.colors)}
              >
                <div className="pd-preset-swatches">
                  {preset.colors.map((hex, i) => (
                    <span key={i} style={{ background: hex }} />
                  ))}
                </div>
                <div className="pd-order-title">{preset.name}</div>
                <div className="pd-muted-xs">{preset.description}</div>
              </button>
            );
          })}
        </div>

        <div className="pd-palette-row" style={{ marginTop: 14 }}>
          {MOODS.map((label, idx) => (
            <label key={label} className="pd-palette-item">
              <input
                type="color"
                value={journal.palette[idx]}
                onChange={(e) => onUpdatePalette(idx, e.target.value)}
                className="pd-color-picker"
                aria-label={`${label} mood color`}
              />
              <span className="pd-muted-xs">
                {MOOD_SYMBOLS[idx]} {label}
              </span>
            </label>
          ))}
        </div>

        <button
          type="button"
          className="pd-toggle-row"
          style={{
            background: layout.showSymbols ? theme.pale : theme.cardAlt,
            borderColor: layout.showSymbols ? layout.accentColor : 'transparent',
            marginTop: 14,
          }}
          onClick={() => onChangeLayout({ ...layout, showSymbols: !layout.showSymbols })}
          aria-pressed={layout.showSymbols}
        >
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div className="pd-order-title">Pair colors with symbols (* + = − ×)</div>
            <div className="pd-muted-xs">Recommended for color-blind accessibility &amp; clarity</div>
          </div>
          <span
            className="pd-switch-track"
            style={{ background: layout.showSymbols ? layout.accentColor : theme.line }}
            aria-hidden="true"
          >
            <span className={`pd-switch-thumb ${layout.showSymbols ? 'is-on' : ''}`} />
          </span>
        </button>

        <div className="pd-muted-xs" style={{ marginTop: 14, marginBottom: 6 }}>
          Habit Labels
        </div>
        <div className="pd-habits-edit">
          {journal.labels.map((label, idx) => (
            <input
              key={idx}
              type="text"
              className="pd-input"
              maxLength={18}
              value={label}
              placeholder={`Habit ${idx + 1}`}
              onChange={(e) => onUpdateHabitLabel(idx, e.target.value)}
            />
          ))}
        </div>
      </div>

      {/* Today Screen Layout Customizer */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 8 }}>
          <span className="pd-section-title" style={{ marginBottom: 0 }}>
            Today Screen Layout
          </span>
          <span className="pd-muted-xs">Reorder or hide cards</span>
        </div>
        <div className="pd-order-list">
          {layout.todayOrder.map((id, idx) => {
            const isHidden = layout.hiddenSections.includes(id);
            const meta = SECTION_META[id];
            return (
              <div
                key={id}
                className={`pd-order-item ${isHidden ? 'is-hidden' : ''}`}
                style={{ background: theme.cardAlt }}
              >
                <div style={{ flex: 1 }}>
                  <div className="pd-order-title">{meta.label}</div>
                  <div className="pd-muted-xs">{meta.description}</div>
                </div>
                <div className="pd-order-actions">
                  <button
                    type="button"
                    className="pd-icon-btn-sm"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    aria-label={`Move ${meta.label} up`}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="pd-icon-btn-sm"
                    disabled={idx === layout.todayOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label={`Move ${meta.label} down`}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="pd-icon-btn-sm"
                    style={
                      !isHidden
                        ? { background: theme.pale, color: layout.accentColor }
                        : undefined
                    }
                    onClick={() => toggleVisibility(id)}
                    aria-label={`${isHidden ? 'Show' : 'Hide'} ${meta.label}`}
                  >
                    {isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Year Grid Layout */}
      <div className="pd-card">
        <div className="pd-section-title">Year Grid &amp; Widgets</div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
          Grid View
        </div>
        <div className="pd-chip-row" style={{ marginTop: 0, marginBottom: 12 }}>
          {(
            [
              ['classic', 'Classic 12×31'],
              ['monthly', 'Monthly Cards'],
              ['compact', 'Compact Strips'],
            ] as [GridStyle, string][]
          ).map(([id, label]) => {
            const active = layout.gridStyle === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-chip ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, gridStyle: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
          Pixel Shape
        </div>
        <div className="pd-chip-row" style={{ marginTop: 0, marginBottom: 12 }}>
          {(
            [
              ['rounded', 'Rounded'],
              ['circle', 'Circle'],
              ['square', 'Sharp'],
            ] as [CellShape, string][]
          ).map(([id, label]) => {
            const active = layout.cellShape === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-chip ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, cellShape: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
          Cell Density (Classic)
        </div>
        <div className="pd-chip-row" style={{ marginTop: 0, marginBottom: 12 }}>
          {(
            [
              ['compact', 'Compact'],
              ['comfortable', 'Comfortable'],
              ['large', 'Large'],
            ] as [CellDensity, string][]
          ).map(([id, label]) => {
            const active = layout.cellDensity === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-chip ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, cellDensity: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
          Streak Widget Style
        </div>
        <div className="pd-chip-row" style={{ marginTop: 0, marginBottom: 12 }}>
          {(
            [
              ['both', 'Mascot + Week'],
              ['mascot', 'Streak Mascot'],
              ['weekly', 'Weekly Tracker'],
            ] as [StreakWidgetStyle, string][]
          ).map(([id, label]) => {
            const active = layout.streakWidgetStyle === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-chip ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, streakWidgetStyle: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
          Start Tab
        </div>
        <div className="pd-chip-row" style={{ marginTop: 0 }}>
          {(
            [
              ['today', 'Today'],
              ['year', 'Year Grid'],
              ['notes', 'Notes'],
            ] as ['today' | 'year' | 'notes', string][]
          ).map(([id, label]) => {
            const active = layout.startTab === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-chip ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, startTab: id })}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Reminder Push Notifications */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 10 }}>
          <div>
            <div className="pd-section-title" style={{ marginBottom: 2 }}>
              Daily Check-in Reminder
            </div>
            <div className="pd-muted-xs">Local notification so you never break your streak</div>
          </div>
          <button
            type="button"
            className="pd-primary-pill"
            style={{
              background: layout.reminderEnabled ? layout.accentColor : theme.blank,
              color: layout.reminderEnabled ? accentInk : theme.ink,
            }}
            onClick={() => onToggleReminder(!layout.reminderEnabled, layout.reminderTime)}
          >
            {layout.reminderEnabled ? <Bell size={14} /> : <BellOff size={14} />}
            <span>{layout.reminderEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>

        <div className="pd-row-between" style={{ marginTop: 8 }}>
          <label className="pd-muted-xs" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Time:</span>
            <input
              type="time"
              className="pd-input"
              style={{ width: 120, padding: '6px 10px' }}
              value={layout.reminderTime}
              onChange={(e) => onToggleReminder(layout.reminderEnabled, e.target.value || '20:00')}
            />
          </label>
          <button type="button" className="pd-btn-sm" onClick={onTestReminder}>
            <Send size={13} /> Test
          </button>
        </div>
      </div>

      {/* Data, Export & Danger Zone */}
      <div className="pd-card">
        <div className="pd-section-title">Data, Export &amp; Privacy</div>
        <div className="pd-muted-xs" style={{ marginBottom: 10 }}>
          All entries stay offline on this device. No account, no ads, no tracking.
        </div>
        <div className="pd-actions-grid">
          <button type="button" className="pd-action-btn" onClick={onOpenExport}>
            <FileDown size={16} />
            <span>PDF Export</span>
          </button>
          <button type="button" className="pd-action-btn" onClick={onExportJson}>
            <Download size={16} />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            className="pd-action-btn"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={16} />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            className="pd-action-btn"
            onClick={() => onChangeLayout(DEFAULT_LAYOUT)}
          >
            <RotateCcw size={16} />
            <span>Reset Layout</span>
          </button>
        </div>

        <div className="pd-danger-zone" style={{ borderColor: 'rgba(184, 74, 57, 0.35)' }}>
          {!confirmWipe ? (
            <button
              type="button"
              className="pd-ghost-danger"
              onClick={() => setConfirmWipe(true)}
            >
              <Trash2 size={15} /> Delete all journal data
            </button>
          ) : (
            <div className="pd-confirm-row" style={{ flexWrap: 'wrap' }}>
              <span className="pd-muted-xs">Erase every entry, note, drawing &amp; reward?</span>
              <button
                type="button"
                className="pd-btn-sm pd-btn-danger"
                onClick={() => {
                  onDeleteAllData();
                  setConfirmWipe(false);
                }}
              >
                Delete Everything
              </button>
              <button type="button" className="pd-btn-sm" onClick={() => setConfirmWipe(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                onImportJson(reader.result);
              }
            };
            reader.readAsText(file);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
};
