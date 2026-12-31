import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CellDensity,
  CellShape,
  DEFAULT_LAYOUT,
  getMoodLabels,
  getMoodSymbol,
  GridStyle,
  HABIT_SUGGESTIONS,
  JournalData,
  LayoutConfig,
  MAX_HABITS,
  MAX_MOODS,
  MIN_HABITS,
  MIN_MOODS,
  MOOD_COLOR_CHOICES,
  MOOD_KEY_SUGGESTIONS,
  SECTION_META,
  ThemeId,
  TodaySectionId,
} from '../types';
import { ACCENT_PRESETS, getReadableInk, PALETTE_PRESETS, THEMES, ThemeTokens } from '../themes';
import { MoodFace } from './MoodFace';

interface CustomizeViewProps {
  layout: LayoutConfig;
  onChangeLayout: (next: LayoutConfig) => void;
  journal: JournalData;
  onUpdatePalette: (idx: number, hex: string) => void;
  onUpdateMoodLabel: (idx: number, label: string) => void;
  onAddMoodKey: (label: string, color?: string) => void;
  onRemoveMoodKey: (idx: number) => void;
  onApplyPalettePreset: (colors: [string, string, string, string, string]) => void;
  onUpdateHabitLabel: (idx: number, label: string) => void;
  onAddHabit: (name: string) => void;
  onRemoveHabit: (idx: number) => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onOpenExport: () => void;
  onReplayOnboarding: () => void;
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
  onUpdateMoodLabel,
  onAddMoodKey,
  onRemoveMoodKey,
  onApplyPalettePreset,
  onUpdateHabitLabel,
  onAddHabit,
  onRemoveHabit,
  onExportJson,
  onImportJson,
  onOpenExport,
  onReplayOnboarding,
  onDeleteAllData,
  onToggleReminder,
  onTestReminder,
  theme,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [editingMood, setEditingMood] = useState<number | null>(null);
  const [newHabitName, setNewHabitName] = useState('');
  const [newKeyName, setNewKeyName] = useState('');
  const accentInk = getReadableInk(layout.accentColor);
  const moodLabels = getMoodLabels(journal);

  const handleQuickAddKey = () => {
    if (journal.palette.length >= MAX_MOODS) return;
    const clean = newKeyName.trim() || `Key ${journal.palette.length + 1}`;
    onAddMoodKey(clean.slice(0, 20));
    setNewKeyName('');
  };

  const handleQuickAddHabit = () => {
    if (journal.labels.length >= MAX_HABITS) return;
    const clean = newHabitName.trim() || `Habit ${journal.labels.length + 1}`;
    onAddHabit(clean.slice(0, 24));
    setNewHabitName('');
  };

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
      {/* 1. Profile / Name */}
      <div className="pd-card">
        <div className="pd-section-title">About You</div>
        <label className="pd-muted-xs" style={{ display: 'block', marginBottom: 6 }}>
          Your name
        </label>
        <input
          type="text"
          className="pd-input"
          placeholder="What should we call you?"
          maxLength={32}
          value={layout.userName}
          onChange={(e) => onChangeLayout({ ...layout, userName: e.target.value })}
        />
        <button
          type="button"
          className="pd-action-btn"
          style={{ width: '100%', marginTop: 10 }}
          onClick={onReplayOnboarding}
        >
          <Sparkles size={15} />
          <span>Run welcome setup again</span>
        </button>
      </div>

      {/* 2. Mood Keys (add, rename, recolor, or remove keys) */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 4 }}>
          <span className="pd-section-title" style={{ marginBottom: 0 }}>
            Your Mood Keys ({moodLabels.length}/{MAX_MOODS})
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {PALETTE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="pd-btn-sm"
                onClick={() => onApplyPalettePreset(p.colors)}
              >
                {p.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
        <div className="pd-muted-xs" style={{ marginBottom: 12 }}>
          Tap any key to change its name or color, or add new keys below.
        </div>

        <div className="pd-mood-color-list">
          {moodLabels.map((label, idx) => {
            const hex = journal.palette[idx] ?? '#7FA7A0';
            const isOpen = editingMood === idx;
            return (
              <div
                key={idx}
                className="pd-mood-color-row-wrap"
                style={{ background: theme.cardAlt, borderColor: isOpen ? layout.accentColor : 'transparent' }}
              >
                <button
                  type="button"
                  className="pd-mood-color-row"
                  onClick={() => setEditingMood(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                >
                  <MoodFace mood={idx} color={hex} size={32} />
                  <div style={{ flex: 1, textAlign: 'left' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {label}{' '}
                      <span className="pd-muted-xs" style={{ fontWeight: 400 }}>
                        ({getMoodSymbol(idx)})
                      </span>
                    </div>
                  </div>
                  <span
                    className="pd-color-pill-preview"
                    style={{ background: hex, color: getReadableInk(hex) }}
                  >
                    {hex.toUpperCase()}
                  </span>
                  <ChevronDown
                    size={16}
                    color={theme.muted}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.16s ease',
                    }}
                  />
                </button>

                {isOpen && (
                  <div className="pd-mood-color-drawer">
                    <div className="pd-habit-setting-row" style={{ marginBottom: 10 }}>
                      <input
                        type="text"
                        className="pd-input"
                        style={{ padding: '7px 10px', fontSize: 13.5 }}
                        maxLength={20}
                        value={label}
                        onChange={(e) => onUpdateMoodLabel(idx, e.target.value)}
                        aria-label={`Key ${idx + 1} name`}
                      />
                      <button
                        type="button"
                        className="pd-icon-btn"
                        disabled={moodLabels.length <= MIN_MOODS}
                        onClick={() => {
                          onRemoveMoodKey(idx);
                          setEditingMood(null);
                        }}
                        aria-label={`Remove ${label}`}
                        title={moodLabels.length <= MIN_MOODS ? 'Keep at least 2 keys' : 'Remove key'}
                        style={{ flexShrink: 0, opacity: moodLabels.length <= MIN_MOODS ? 0.35 : 1 }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="pd-onboard-swatches">
                      {MOOD_COLOR_CHOICES.map((c) => {
                        const active = hex.toLowerCase() === c.toLowerCase();
                        return (
                          <button
                            key={c}
                            type="button"
                            className={`pd-onboard-swatch ${active ? 'is-selected' : ''}`}
                            style={{
                              background: c,
                              borderColor: active ? theme.ink : 'rgba(0,0,0,0.12)',
                            }}
                            onClick={() => onUpdatePalette(idx, c)}
                            aria-label={`Assign ${c} to ${label}`}
                          >
                            {active && <Check size={15} color={getReadableInk(c)} strokeWidth={3} />}
                          </button>
                        );
                      })}
                    </div>
                    <label className="pd-custom-picker-row">
                      <span className="pd-muted-xs">Or choose any custom color:</span>
                      <input
                        type="color"
                        value={hex}
                        onChange={(e) => onUpdatePalette(idx, e.target.value)}
                        className="pd-color-picker"
                        aria-label={`Custom color for ${label}`}
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Key button + quick suggestions */}
        {moodLabels.length < MAX_MOODS && (
          <>
            <div className="pd-habit-add-row" style={{ marginTop: 12 }}>
              <input
                type="text"
                className="pd-input"
                maxLength={20}
                placeholder="New key name (e.g. Energetic, Calm)…"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickAddKey();
                  }
                }}
                aria-label="New mood key name"
              />
              <button
                type="button"
                className="pd-primary-pill"
                style={{ background: layout.accentColor, color: accentInk, flexShrink: 0, minHeight: 42 }}
                onClick={handleQuickAddKey}
              >
                <Plus size={16} />
                <span>Add key</span>
              </button>
            </div>
            <div className="pd-chip-row" style={{ marginTop: 8 }}>
              {MOOD_KEY_SUGGESTIONS.filter(
                (s) => !moodLabels.some((l) => l.trim().toLowerCase() === s.toLowerCase())
              )
                .slice(0, 5)
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="pd-chip pd-chip-sm"
                    onClick={() => onAddMoodKey(s)}
                  >
                    + {s}
                  </button>
                ))}
            </div>
          </>
        )}
      </div>

      {/* 3. Theme & Look */}
      <div className="pd-card">
        <div className="pd-section-title">Theme &amp; Look</div>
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
          Button color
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
              aria-label={`${a.name} button color`}
            />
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
            <div className="pd-order-title">Show mood symbols (* + = − ×)</div>
            <div className="pd-muted-xs">Makes pixels easy to read without relying on color alone</div>
          </div>
          <span
            className="pd-switch-track"
            style={{ background: layout.showSymbols ? layout.accentColor : theme.line }}
            aria-hidden="true"
          >
            <span className={`pd-switch-thumb ${layout.showSymbols ? 'is-on' : ''}`} />
          </span>
        </button>
      </div>

      {/* 4. Habits (1 to 99 customizable daily trackers) */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 4 }}>
          <span className="pd-section-title" style={{ marginBottom: 0 }}>
            Your Daily Habits
          </span>
          <span className="pd-muted-xs pd-tabular">
            {journal.labels.length} / {MAX_HABITS}
          </span>
        </div>
        <div className="pd-muted-xs" style={{ marginBottom: 12 }}>
          Add up to {MAX_HABITS} custom habits. Rename or remove any habit below — each one shows on your Year pixel graph.
        </div>

        {journal.labels.length < MAX_HABITS && (
          <div className="pd-habit-add-row">
            <input
              type="text"
              className="pd-input"
              maxLength={24}
              placeholder="New habit name (e.g. Water, Walk)…"
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleQuickAddHabit();
                }
              }}
              aria-label="New habit name"
            />
            <button
              type="button"
              className="pd-primary-pill"
              style={{ background: layout.accentColor, color: accentInk, flexShrink: 0, minHeight: 42 }}
              onClick={handleQuickAddHabit}
            >
              <Plus size={16} />
              <span>Add</span>
            </button>
          </div>
        )}

        {journal.labels.length < MAX_HABITS && (
          <div className="pd-chip-row" style={{ marginTop: 8, marginBottom: 12 }}>
            {HABIT_SUGGESTIONS.filter(
              (s) => !journal.labels.some((l) => l.trim().toLowerCase() === s.toLowerCase())
            )
              .slice(0, 5)
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  className="pd-chip pd-chip-sm"
                  onClick={() => onAddHabit(s)}
                >
                  + {s}
                </button>
              ))}
          </div>
        )}

        <div className={`pd-habits-settings-list ${journal.labels.length > 8 ? 'is-scrollable' : ''}`}>
          {journal.labels.map((label, idx) => (
            <div key={idx} className="pd-habit-setting-row">
              <span className="pd-habit-index pd-tabular">{idx + 1}</span>
              <input
                type="text"
                className="pd-input"
                maxLength={24}
                value={label}
                placeholder={`Habit ${idx + 1}`}
                onChange={(e) => onUpdateHabitLabel(idx, e.target.value)}
                aria-label={`Habit ${idx + 1} name`}
              />
              <button
                type="button"
                className="pd-icon-btn"
                disabled={journal.labels.length <= MIN_HABITS}
                onClick={() => onRemoveHabit(idx)}
                aria-label={`Remove ${label || `habit ${idx + 1}`}`}
                title={journal.labels.length <= MIN_HABITS ? 'Keep at least 1 habit' : 'Remove habit'}
                style={{ flexShrink: 0, opacity: journal.labels.length <= MIN_HABITS ? 0.35 : 1 }}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Reminders */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 10 }}>
          <div>
            <div className="pd-section-title" style={{ marginBottom: 2 }}>
              Daily Reminder
            </div>
            <div className="pd-muted-xs">Get a gentle nudge to log your day</div>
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

      {/* 6. Backup & Privacy */}
      <div className="pd-card">
        <div className="pd-section-title">Backup, Export &amp; Privacy</div>
        <div className="pd-muted-xs" style={{ marginBottom: 10 }}>
          Everything stays on your device. No account, no ads, no tracking.
        </div>
        <div className="pd-actions-grid">
          <button type="button" className="pd-action-btn" onClick={onOpenExport}>
            <FileDown size={16} />
            <span>Export PDF</span>
          </button>
          <button type="button" className="pd-action-btn" onClick={onExportJson}>
            <Download size={16} />
            <span>Save backup</span>
          </button>
          <button type="button" className="pd-action-btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} />
            <span>Restore backup</span>
          </button>
          <button
            type="button"
            className="pd-action-btn"
            onClick={() =>
              onChangeLayout({
                ...DEFAULT_LAYOUT,
                userName: layout.userName,
                onboardingComplete: true,
              })
            }
          >
            <RotateCcw size={16} />
            <span>Reset settings</span>
          </button>
        </div>

        <div className="pd-danger-zone" style={{ borderColor: 'rgba(184, 74, 57, 0.35)' }}>
          {!confirmWipe ? (
            <button type="button" className="pd-ghost-danger" onClick={() => setConfirmWipe(true)}>
              <Trash2 size={15} /> Delete all diary data
            </button>
          ) : (
            <div className="pd-confirm-row" style={{ flexWrap: 'wrap' }}>
              <span className="pd-muted-xs">Delete every entry, note &amp; reward?</span>
              <button
                type="button"
                className="pd-btn-sm pd-btn-danger"
                onClick={() => {
                  onDeleteAllData();
                  setConfirmWipe(false);
                }}
              >
                Delete all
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

      {/* 7. Collapsed Advanced Layout Options */}
      <details className="pd-card pd-details-card">
        <summary className="pd-details-summary">
          <span>More layout options</span>
          <ChevronDown size={16} />
        </summary>
        <div className="pd-details-body">
          <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
            Year grid view
          </div>
          <div className="pd-chip-row" style={{ marginTop: 0, marginBottom: 12 }}>
            {(
              [
                ['classic', '12×31 Grid'],
                ['monthly', 'Monthly'],
                ['compact', 'Compact'],
              ] as [GridStyle, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="pd-chip"
                style={
                  layout.gridStyle === id
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, gridStyle: id })}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
            Pixel shape
          </div>
          <div className="pd-chip-row" style={{ marginTop: 0, marginBottom: 12 }}>
            {(
              [
                ['rounded', 'Rounded'],
                ['circle', 'Circle'],
                ['square', 'Square'],
              ] as [CellShape, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="pd-chip"
                style={
                  layout.cellShape === id
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, cellShape: id })}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
            Pixel size
          </div>
          <div className="pd-chip-row" style={{ marginTop: 0, marginBottom: 14 }}>
            {(
              [
                ['compact', 'Small'],
                ['comfortable', 'Medium'],
                ['large', 'Large'],
              ] as [CellDensity, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="pd-chip"
                style={
                  layout.cellDensity === id
                    ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                    : undefined
                }
                onClick={() => onChangeLayout({ ...layout, cellDensity: id })}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
            Show or reorder Today cards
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
                      style={!isHidden ? { background: theme.pale, color: layout.accentColor } : undefined}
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
      </details>
    </div>
  );
};
