import React, { useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  Send,
  Upload,
} from 'lucide-react';
import {
  CellDensity,
  CellShape,
  DEFAULT_LAYOUT,
  GridStyle,
  JournalData,
  LayoutConfig,
  MOODS,
  SECTION_META,
  StreakWidgetStyle,
  ThemeId,
  TodaySectionId,
} from '../types';
import { ACCENT_PRESETS, THEMES, ThemeTokens } from '../themes';

interface CustomizeViewProps {
  layout: LayoutConfig;
  onChangeLayout: (next: LayoutConfig) => void;
  journal: JournalData;
  onUpdatePalette: (idx: number, hex: string) => void;
  onUpdateHabitLabel: (idx: number, label: string) => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onToggleReminder: (enabled: boolean, time: string) => void;
  onTestReminder: () => void;
  theme: ThemeTokens;
}

export const CustomizeView: React.FC<CustomizeViewProps> = ({
  layout,
  onChangeLayout,
  journal,
  onUpdatePalette,
  onUpdateHabitLabel,
  onExportJson,
  onImportJson,
  onToggleReminder,
  onTestReminder,
  theme,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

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
        <div className="pd-section-title">Theme & Accent</div>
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
              >
                <span className="pd-theme-swatch" style={{ background: t.card, borderColor: t.line }} />
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginTop: 12, marginBottom: 8 }}>Accent Color</div>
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
            />
          ))}
        </div>
      </div>

      {/* Today Screen Layout Customizer */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 6 }}>
          <span className="pd-section-title" style={{ marginBottom: 0 }}>Today Screen Layout</span>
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
                    aria-label="Move up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="pd-icon-btn-sm"
                    disabled={idx === layout.todayOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label="Move down"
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
                    aria-label="Toggle visibility"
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
        <div className="pd-section-title">Year Grid Layout</div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>Grid View</div>
        <div className="pd-chip-row" style={{ marginBottom: 12 }}>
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
                    ? { background: layout.accentColor, color: '#fff', borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, gridStyle: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>Pixel Shape</div>
        <div className="pd-chip-row" style={{ marginBottom: 12 }}>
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
                    ? { background: layout.accentColor, color: '#fff', borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, cellShape: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>Cell Density (Classic)</div>
        <div className="pd-chip-row" style={{ marginBottom: 12 }}>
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
                    ? { background: layout.accentColor, color: '#fff', borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, cellDensity: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginTop: 12, marginBottom: 6 }}>Streak Widget Style</div>
        <div className="pd-chip-row">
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
                    ? { background: layout.accentColor, color: '#fff', borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, streakWidgetStyle: id })}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="pd-muted-xs" style={{ marginTop: 12, marginBottom: 6 }}>Start Tab</div>
        <div className="pd-chip-row">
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
                    ? { background: layout.accentColor, color: '#fff', borderColor: layout.accentColor }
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

      {/* Mood Palette & Habits */}
      <div className="pd-card">
        <div className="pd-section-title">Mood Palette & Habits</div>
        <div className="pd-palette-row">
          {MOODS.map((label, idx) => (
            <label key={label} className="pd-palette-item">
              <input
                type="color"
                value={journal.palette[idx]}
                onChange={(e) => onUpdatePalette(idx, e.target.value)}
                className="pd-color-picker"
              />
              <span className="pd-muted-xs">{label}</span>
            </label>
          ))}
        </div>

        <div className="pd-muted-xs" style={{ marginTop: 12, marginBottom: 6 }}>Habit Labels</div>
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

      {/* Daily Reminder Push Notifications */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 10 }}>
          <div>
            <div className="pd-section-title" style={{ marginBottom: 2 }}>Daily Check-in Reminder</div>
            <div className="pd-muted-xs">Push notification so you never break your streak</div>
          </div>
          <button
            type="button"
            className="pd-primary-pill"
            style={{
              background: layout.reminderEnabled ? layout.accentColor : theme.blank,
              color: layout.reminderEnabled ? '#fff' : theme.ink,
            }}
            onClick={() => onToggleReminder(!layout.reminderEnabled, layout.reminderTime)}
          >
            {layout.reminderEnabled ? <Bell size={14} /> : <BellOff size={14} />}
            <span>{layout.reminderEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>

        <div className="pd-row-between" style={{ marginTop: 8 }}>
          <label className="pd-muted-xs" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Reminder time:</span>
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

      {/* Data & Reset */}
      <div className="pd-card">
        <div className="pd-section-title">Journal Data &amp; Backup</div>
        <div className="pd-actions-grid">
          <button type="button" className="pd-action-btn" onClick={onExportJson}>
            <Download size={16} />
            <span>Export JSON Backup</span>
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
