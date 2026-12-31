import React from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gift,
  Minus,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  DayEntry,
  JournalData,
  LayoutConfig,
  MOOD_SYMBOLS,
  MOODS,
  TodaySectionId,
} from '../types';
import {
  addDays,
  computeYearStats,
  emptyEntry,
  formatDisplayDate,
  formatSleep,
  hasPixels,
  isEntryEmpty,
  toDateKey,
} from '../utils';
import { computeBadges, computeGlobalStats, getCurrentWeekDays } from '../badges';
import { MoodFace } from './MoodFace';
import { PixelCanvas } from './PixelCanvas';
import { PixelLandscape } from './PixelLandscape';
import { RewardIcon } from './RewardIcon';
import { StreakMascot } from './StreakMascot';
import { getReadableInk, ThemeTokens } from '../themes';

interface TodayViewProps {
  dateKey: string;
  onChangeDate: (key: string) => void;
  journal: JournalData;
  onUpdateDay: (key: string, entry: DayEntry) => void;
  onClearDay: (key: string) => void;
  onClearCanvasWithUndo?: (key: string, previousPixels: number[]) => void;
  onOpenAwards?: () => void;
  layout: LayoutConfig;
  theme: ThemeTokens;
  onHaptic?: () => void;
}

const QUICK_TAGS = ['gratitude', 'win', 'calm', 'idea', 'focus'];

export const TodayView: React.FC<TodayViewProps> = ({
  dateKey,
  onChangeDate,
  journal,
  onUpdateDay,
  onClearDay,
  onClearCanvasWithUndo,
  onOpenAwards,
  layout,
  theme,
  onHaptic,
}) => {
  const todayKey = toDateKey(new Date());
  const isToday = dateKey === todayKey;
  const entry = journal.days[dateKey] ?? emptyEntry();
  const year = Number(dateKey.slice(0, 4));
  const stats = computeYearStats(journal, year);
  const accentInk = getReadableInk(layout.accentColor);

  const patch = (partial: Partial<DayEntry>) => {
    onHaptic?.();
    onUpdateDay(dateKey, { ...entry, ...partial });
  };

  const toggleHabit = (idx: 0 | 1 | 2) => {
    const next: [boolean, boolean, boolean] = [...entry.habits] as [boolean, boolean, boolean];
    next[idx] = !next[idx];
    patch({ habits: next });
  };

  const toggleTag = (tag: string) => {
    const current = entry.tags ?? [];
    const exists = current.includes(tag);
    patch({ tags: exists ? current.filter((t) => t !== tag) : [...current, tag] });
  };

  const renderSection = (id: TodaySectionId) => {
    if (layout.hiddenSections.includes(id)) return null;

    switch (id) {
      case 'banner': {
        const pct = Math.min(100, Math.round((stats.loggedDays / stats.totalDays) * 100));
        return (
          <div key={id} className="pd-card pd-banner-card">
            <PixelLandscape className="pd-banner-canvas" />
            <div className="pd-banner-overlay">
              <div>
                <div className="pd-banner-year pd-tabular">{year}</div>
                <div className="pd-banner-sub pd-tabular">
                  {stats.loggedDays} of {stats.totalDays} days logged ({pct}%)
                </div>
                <div className="pd-progress-track">
                  <div
                    className="pd-progress-fill"
                    style={{ width: `${pct}%`, background: layout.accentColor }}
                  />
                </div>
              </div>
              {stats.currentStreak > 0 && (
                <div className="pd-streak-pill pd-tabular" style={{ background: theme.card, color: theme.ink }}>
                  <Flame size={14} color={layout.accentColor} />
                  <span>{stats.currentStreak}d streak</span>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'streak': {
        const gStats = computeGlobalStats(journal);
        const weekDays = getCurrentWeekDays(journal);
        const weekCompleted = weekDays.filter((d) => d.completed).length;
        const nextReward = (journal.streakRewards ?? []).find((r) => !r.claimedAt);
        const nextBadge = computeBadges(gStats).find((b) => !b.unlocked);
        const target = nextReward ? nextReward.targetDays : nextBadge ? nextBadge.target : 7;
        const current = nextReward
          ? Math.min(target, gStats.currentStreak)
          : nextBadge
          ? nextBadge.current
          : gStats.currentStreak;
        const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
        const readyToClaim = Boolean(nextReward && gStats.currentStreak >= nextReward.targetDays);
        const showMascot = layout.streakWidgetStyle !== 'weekly';
        const showWeekly = layout.streakWidgetStyle !== 'mascot';

        return (
          <button
            key={id}
            type="button"
            className={`pd-card pd-streak-widget-card ${!gStats.loggedToday ? 'is-incomplete' : ''}`}
            onClick={() => onOpenAwards?.()}
          >
            {showMascot && (
              <div className="pd-row-between" style={{ width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <StreakMascot loggedToday={gStats.loggedToday} streak={gStats.currentStreak} size={42} />
                  <div style={{ textAlign: 'left' }}>
                    <div className="pd-tabular" style={{ fontWeight: 700, fontSize: 15 }}>
                      {gStats.loggedToday
                        ? `${gStats.currentStreak} day streak · Done today`
                        : gStats.currentStreak > 0
                        ? `${gStats.currentStreak}d streak · Log today`
                        : 'Start a new streak today'}
                    </div>
                    <div className="pd-muted-xs" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      {nextReward ? (
                        <>
                          <RewardIcon name={nextReward.icon} size={12} color={layout.accentColor} />
                          <span>
                            {nextReward.title} ({current}/{target}d)
                          </span>
                        </>
                      ) : nextBadge ? (
                        <span>
                          Next badge: {nextBadge.title} ({current}/{target})
                        </span>
                      ) : (
                        <span>All badges unlocked!</span>
                      )}
                    </div>
                  </div>
                </div>
                <span
                  className="pd-chip pd-chip-sm"
                  style={{
                    background: readyToClaim
                      ? '#1F7A63'
                      : !gStats.loggedToday
                      ? '#B84A39'
                      : theme.pale,
                    color: readyToClaim || !gStats.loggedToday ? '#fff' : layout.accentColor,
                    borderColor: 'transparent',
                  }}
                >
                  {readyToClaim ? (
                    <>
                      <Gift size={12} /> Claim
                    </>
                  ) : !gStats.loggedToday ? (
                    <>
                      <Flame size={12} /> Log
                    </>
                  ) : (
                    <>
                      <Trophy size={12} /> Awards
                    </>
                  )}
                </span>
              </div>
            )}

            {showWeekly && (
              <div className="pd-weekly-strip" style={{ marginTop: showMascot ? 12 : 0 }}>
                <div className="pd-row-between" style={{ marginBottom: 8 }}>
                  <span className="pd-muted-xs" style={{ fontWeight: 700 }}>
                    This week
                  </span>
                  <span className="pd-muted-xs pd-tabular" style={{ color: layout.accentColor, fontWeight: 700 }}>
                    {weekCompleted} / 7 days
                  </span>
                </div>
                <div className="pd-week-days-row">
                  {weekDays.map((wd) => (
                    <div key={wd.dateKey} className="pd-week-day-col">
                      <span
                        className={`pd-week-dot ${wd.isToday ? 'is-today' : ''}`}
                        style={{
                          background: wd.completed ? (wd.color ?? layout.accentColor) : theme.blank,
                          borderColor: wd.isToday ? layout.accentColor : 'transparent',
                        }}
                      />
                      <span
                        className="pd-week-day-lbl"
                        style={{ color: wd.isToday ? layout.accentColor : theme.muted }}
                      >
                        {wd.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pd-reward-bar" style={{ marginTop: 10, width: '100%' }}>
              <div
                className="pd-reward-fill"
                style={{
                  width: `${pct}%`,
                  background: readyToClaim ? '#1F7A63' : layout.accentColor,
                }}
              />
            </div>
          </button>
        );
      }

      case 'mood':
        return (
          <div key={id} className="pd-card">
            <div className="pd-row-between" style={{ marginBottom: 12 }}>
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                How are you feeling?
              </span>
              {entry.mood !== null && (
                <span
                  className="pd-chip pd-chip-sm"
                  style={{
                    background: journal.palette[entry.mood],
                    color: getReadableInk(journal.palette[entry.mood]),
                    borderColor: 'transparent',
                  }}
                >
                  <span>{MOOD_SYMBOLS[entry.mood]}</span>
                  <span>{MOODS[entry.mood]}</span>
                </span>
              )}
            </div>
            <div className="pd-mood-row" role="radiogroup" aria-label="Select daily mood">
              {MOODS.map((label, idx) => {
                const selected = entry.mood === idx;
                const color = journal.palette[idx];
                const sym = MOOD_SYMBOLS[idx];
                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${label} (${sym})`}
                    className={`pd-mood-btn ${selected ? 'is-selected' : ''}`}
                    style={
                      selected
                        ? {
                            borderColor: layout.accentColor,
                            background: theme.pale,
                          }
                        : undefined
                    }
                    onClick={() => patch({ mood: selected ? null : idx })}
                  >
                    <span className="pd-mood-face-wrap">
                      <MoodFace mood={idx} color={color} size={40} />
                      {layout.showSymbols && (
                        <span
                          className="pd-mood-sym-badge"
                          style={{
                            background: theme.card,
                            color: theme.ink,
                            borderColor: selected ? layout.accentColor : theme.line,
                          }}
                          aria-hidden="true"
                        >
                          {sym}
                        </span>
                      )}
                    </span>
                    <span
                      className="pd-mood-label"
                      style={{ color: selected ? layout.accentColor : theme.muted }}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'canvas':
        return (
          <div key={id} className="pd-card">
            <div className="pd-row-between" style={{ marginBottom: 10 }}>
              <div>
                <div className="pd-section-title" style={{ marginBottom: 1 }}>
                  Pixel drawing
                </div>
                <div className="pd-muted-xs">16×16 memory canvas · autosaves as you draw</div>
              </div>
              {hasPixels(entry) && (
                <span className="pd-chip pd-chip-sm" style={{ background: theme.pale, color: layout.accentColor, borderColor: 'transparent' }}>
                  Saved
                </span>
              )}
            </div>
            <PixelCanvas
              pixels={entry.pixels}
              moodPalette={journal.palette}
              accentColor={layout.accentColor}
              theme={theme}
              onHaptic={onHaptic}
              onChange={(nextPixels) => onUpdateDay(dateKey, { ...entry, pixels: nextPixels })}
              onClearWithUndo={(prev) => onClearCanvasWithUndo?.(dateKey, prev)}
            />
          </div>
        );

      case 'note':
        return (
          <div key={id} className="pd-card">
            <div className="pd-row-between" style={{ marginBottom: 8 }}>
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Daily note
              </span>
              <span className="pd-muted-xs pd-tabular">{entry.note.length}/2000</span>
            </div>
            <textarea
              className="pd-textarea"
              rows={4}
              maxLength={2000}
              placeholder="Write a quick reflection, highlight, or thought for today…"
              value={entry.note}
              onChange={(e) => onUpdateDay(dateKey, { ...entry, note: e.target.value })}
            />
            <div className="pd-chip-row" style={{ marginTop: 10 }}>
              {QUICK_TAGS.map((tag) => {
                const active = (entry.tags ?? []).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`pd-chip pd-chip-sm ${active ? 'is-active' : ''}`}
                    style={
                      active
                        ? {
                            background: theme.pale,
                            color: layout.accentColor,
                            borderColor: layout.accentColor,
                          }
                        : undefined
                    }
                    onClick={() => toggleTag(tag)}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'sleep':
        return (
          <div key={id} className="pd-card">
            <div className="pd-row-between">
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Sleep
              </span>
              <div className="pd-stepper">
                <button
                  type="button"
                  className="pd-icon-btn"
                  onClick={() => {
                    const cur = entry.sleep ?? 16;
                    patch({ sleep: Math.max(0, cur - 1) });
                  }}
                  aria-label="Decrease sleep by 30 minutes"
                >
                  <Minus size={16} />
                </button>
                <button
                  type="button"
                  className="pd-sleep-val pd-tabular"
                  style={{ color: entry.sleep !== null ? layout.accentColor : theme.muted }}
                  onClick={() => {
                    if (entry.sleep === null) patch({ sleep: 16 });
                    else patch({ sleep: null });
                  }}
                >
                  {entry.sleep !== null ? formatSleep(entry.sleep) : 'Set hours'}
                </button>
                <button
                  type="button"
                  className="pd-icon-btn"
                  onClick={() => {
                    const cur = entry.sleep ?? 15;
                    patch({ sleep: Math.min(48, cur + 1) });
                  }}
                  aria-label="Increase sleep by 30 minutes"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            <div className="pd-chip-row">
              {[12, 14, 15, 16, 18].map((halfH) => {
                const active = entry.sleep === halfH;
                return (
                  <button
                    key={halfH}
                    type="button"
                    className={`pd-chip pd-tabular ${active ? 'is-active' : ''}`}
                    style={
                      active
                        ? {
                            background: layout.accentColor,
                            color: accentInk,
                            borderColor: layout.accentColor,
                          }
                        : undefined
                    }
                    onClick={() => patch({ sleep: active ? null : halfH })}
                  >
                    {formatSleep(halfH)}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'energy':
        return (
          <div key={id} className="pd-card">
            <div className="pd-row-between">
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Energy
              </span>
              <div className="pd-rating-row" role="group" aria-label="Energy level 1 to 5">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = entry.energy !== null && entry.energy >= n;
                  const exact = entry.energy === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      className="pd-rating-pill pd-tabular"
                      style={{
                        background: active ? layout.accentColor : theme.blank,
                        color: active ? accentInk : theme.muted,
                      }}
                      aria-pressed={exact}
                      onClick={() => patch({ energy: exact ? null : n })}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'productivity':
        return (
          <div key={id} className="pd-card">
            <div className="pd-row-between">
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Productivity
              </span>
              <div className="pd-rating-row" role="group" aria-label="Productivity level 1 to 5">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = entry.productivity !== null && entry.productivity >= n;
                  const exact = entry.productivity === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      className="pd-rating-pill pd-tabular"
                      style={{
                        background: active ? layout.accentColor : theme.blank,
                        color: active ? accentInk : theme.muted,
                      }}
                      aria-pressed={exact}
                      onClick={() => patch({ productivity: exact ? null : n })}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'habits': {
        const doneCount = entry.habits.filter(Boolean).length;
        return (
          <div key={id} className="pd-card">
            <div className="pd-row-between" style={{ marginBottom: 10 }}>
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Daily habits
              </span>
              <span className="pd-count-badge pd-tabular" style={{ color: layout.accentColor }}>
                {doneCount} / 3
              </span>
            </div>
            <div className="pd-habits-grid">
              {journal.labels.map((label, idx) => {
                const checked = entry.habits[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-pressed={checked}
                    className={`pd-habit-pill ${checked ? 'is-checked' : ''}`}
                    style={
                      checked
                        ? {
                            background: theme.pale,
                            borderColor: layout.accentColor,
                            color: theme.ink,
                          }
                        : undefined
                    }
                    onClick={() => toggleHabit(idx as 0 | 1 | 2)}
                  >
                    <span
                      className="pd-checkbox"
                      style={
                        checked
                          ? {
                              background: layout.accentColor,
                              borderColor: layout.accentColor,
                              color: accentInk,
                            }
                          : undefined
                      }
                    >
                      {checked ? <Check size={12} strokeWidth={3} /> : null}
                    </span>
                    <span className="pd-habit-text">{label || `Habit ${idx + 1}`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="pd-stack">
      {/* Date Header */}
      <div className="pd-card pd-date-header">
        <div>
          <div className="pd-date-title-row">
            <h2 className="pd-date-heading">
              {isToday ? 'Today' : formatDisplayDate(dateKey).split(',')[0]}
            </h2>
            {!isEntryEmpty(entry) && (
              <span className="pd-autosave-dot" title="Autosaved on device">
                Saved
              </span>
            )}
          </div>
          <div className="pd-date-sub">{formatDisplayDate(dateKey)}</div>
        </div>
        <div className="pd-date-nav">
          <button
            type="button"
            className="pd-icon-btn"
            onClick={() => onChangeDate(addDays(dateKey, -1))}
            aria-label="Previous day"
          >
            <ChevronLeft size={18} />
          </button>
          {!isToday && (
            <button
              type="button"
              className="pd-today-jump"
              style={{ background: theme.pale, color: layout.accentColor }}
              onClick={() => onChangeDate(todayKey)}
            >
              Today
            </button>
          )}
          <button
            type="button"
            className="pd-icon-btn"
            onClick={() => onChangeDate(addDays(dateKey, 1))}
            aria-label="Next day"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Dynamic Ordered Sections */}
      {layout.todayOrder.map((id) => renderSection(id))}

      {/* Clear Day (Undo toast replaces confirmation dialog per pixel-diary-design.md §6) */}
      {!isEntryEmpty(entry) && (
        <div className="pd-footer-actions">
          <button
            type="button"
            className="pd-ghost-danger"
            onClick={() => onClearDay(dateKey)}
          >
            <Trash2 size={15} /> Clear day (undoable)
          </button>
        </div>
      )}
    </div>
  );
};
