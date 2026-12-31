import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gift,
  Lock,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  CustomTracker,
  DayEntry,
  getMoodLabels,
  getMoodSymbol,
  JournalData,
  LayoutConfig,
  TodaySectionId,
} from '../types';
import {
  addDays,
  compressDayPhoto,
  computeYearStats,
  emptyEntry,
  formatDisplayDate,
  formatSleep,
  getDateLogStatus,
  getRelativeDayLabel,
  isEntryEmpty,
  normalizeHabits,
  toDateKey,
} from '../utils';
import { computeBadges, computeGlobalStats, getCurrentWeekDays } from '../badges';
import { MoodFace } from './MoodFace';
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
  onToggleTrackerKey?: (trackerId: string, dateKey: string, keyId: string) => void;
  onOpenNewTracker?: () => void;
  onEditTracker?: (tracker: CustomTracker) => void;
  onOpenAwards?: () => void;
  onShowToast?: (msg: string) => void;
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
  onToggleTrackerKey,
  onOpenNewTracker,
  onEditTracker,
  onOpenAwards,
  onShowToast,
  layout,
  theme,
  onHaptic,
}) => {
  const [habitQuery, setHabitQuery] = useState('');
  const photoRef = useRef<HTMLInputElement | null>(null);
  const todayKey = toDateKey(new Date());
  const isToday = dateKey === todayKey;
  const logStatus = getDateLogStatus(dateKey, todayKey);
  const canEdit = logStatus === 'editable';
  const entry = journal.days[dateKey] ?? emptyEntry(journal.labels.length);
  const year = Number(dateKey.slice(0, 4));
  const stats = computeYearStats(journal, year);
  const accentInk = getReadableInk(layout.accentColor);
  const moodLabels = getMoodLabels(journal);

  const allowedDays = [
    { key: addDays(todayKey, -2), label: '2 days ago' },
    { key: addDays(todayKey, -1), label: 'Yesterday' },
    { key: todayKey, label: 'Today' },
  ];

  const patch = (partial: Partial<DayEntry>) => {
    if (!canEdit) return;
    onHaptic?.();
    onUpdateDay(dateKey, { ...entry, ...partial });
  };

  const toggleHabit = (idx: number) => {
    if (!canEdit) return;
    const next = normalizeHabits(entry.habits, journal.labels.length);
    next[idx] = !next[idx];
    patch({ habits: next });
  };

  const toggleTag = (tag: string) => {
    if (!canEdit) return;
    const current = entry.tags ?? [];
    const exists = current.includes(tag);
    patch({ tags: exists ? current.filter((t) => t !== tag) : [...current, tag] });
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canEdit) return;
    try {
      const dataUrl = await compressDayPhoto(file, 640, 0.76);
      patch({ photo: dataUrl });
      onShowToast?.('Photo attached (stored privately on device)');
    } catch {
      onShowToast?.('Could not attach photo');
    }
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
                <div className="pd-banner-year pd-tabular">
                  {layout.userName.trim() ? `Hi, ${layout.userName.trim()}` : year}
                </div>
                <div className="pd-banner-sub pd-tabular">
                  {stats.loggedDays} of {stats.totalDays} days logged in {year} ({pct}%)
                </div>
                <div className="pd-progress-track">
                  <div
                    className="pd-progress-fill"
                    style={{ width: `${pct}%`, background: layout.accentColor }}
                  />
                </div>
              </div>
              {stats.currentStreak > 0 && (
                <div
                  className="pd-streak-pill pd-tabular"
                  style={{ background: theme.card, color: theme.ink }}
                >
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
          <div key={id} className={`pd-card ${!canEdit ? 'is-locked-card' : ''}`}>
            <div className="pd-row-between" style={{ marginBottom: 12 }}>
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                How {isToday ? 'are you feeling' : 'did this day feel'}?
              </span>
              {entry.mood !== null && moodLabels[entry.mood] && (
                <span
                  className="pd-chip pd-chip-sm"
                  style={{
                    background: journal.palette[entry.mood] ?? theme.pale,
                    color: getReadableInk(journal.palette[entry.mood] ?? theme.pale),
                    borderColor: 'transparent',
                  }}
                >
                  {layout.showSymbols && <span>{getMoodSymbol(entry.mood)}</span>}
                  <span>{moodLabels[entry.mood]}</span>
                </span>
              )}
            </div>
            <div
              className={`pd-mood-row ${moodLabels.length > 5 ? 'is-many' : ''}`}
              role="radiogroup"
              aria-label="Select daily mood"
            >
              {moodLabels.map((label, idx) => {
                const selected = entry.mood === idx;
                const color = journal.palette[idx] ?? theme.blank;
                const sym = getMoodSymbol(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${label} (${sym})`}
                    disabled={!canEdit}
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

      case 'trackers': {
        const trackers = journal.customTrackers ?? [];
        return (
          <div key={id} className={`pd-card ${!canEdit ? 'is-locked-card' : ''}`}>
            <div className="pd-row-between" style={{ marginBottom: trackers.length ? 12 : 6 }}>
              <div>
                <div className="pd-section-title" style={{ marginBottom: 1 }}>
                  Pixel Trackers
                </div>
                <div className="pd-muted-xs">
                  {trackers.length === 0
                    ? 'Create custom color trackers like Workouts, Stress, or Water'
                    : 'Tap one or more colors for this day'}
                </div>
              </div>
              {onOpenNewTracker && (
                <button
                  type="button"
                  className="pd-btn-sm"
                  style={{
                    background: theme.pale,
                    color: layout.accentColor,
                    borderColor: 'transparent',
                    flexShrink: 0,
                  }}
                  onClick={onOpenNewTracker}
                >
                  <Plus size={14} /> New
                </button>
              )}
            </div>

            {trackers.length > 0 && (
              <div className="pd-trackers-stack">
                {trackers.map((trk) => {
                  const selectedIds = trk.logs[dateKey] ?? [];
                  return (
                    <div
                      key={trk.id}
                      className="pd-tracker-log-card"
                      style={{ background: theme.cardAlt }}
                    >
                      <div className="pd-row-between" style={{ marginBottom: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span style={{ fontWeight: 700, fontSize: 13.5 }}>{trk.title}</span>
                          {trk.multiSelect && (
                            <span className="pd-muted-xs" style={{ fontSize: 10.5 }}>
                              multi
                            </span>
                          )}
                        </div>
                        {onEditTracker && (
                          <button
                            type="button"
                            className="pd-icon-btn-sm"
                            onClick={() => onEditTracker(trk)}
                            aria-label={`Edit ${trk.title}`}
                            title="Edit tracker"
                          >
                            <Pencil size={12} />
                          </button>
                        )}
                      </div>

                      <div className="pd-tracker-keys-pills">
                        {trk.keys.map((k) => {
                          const active = selectedIds.includes(k.id);
                          const ink = getReadableInk(k.color);
                          return (
                            <button
                              key={k.id}
                              type="button"
                              disabled={!canEdit}
                              aria-pressed={active}
                              className={`pd-tracker-key-pill ${active ? 'is-active' : ''}`}
                              style={
                                active
                                  ? {
                                      background: k.color,
                                      color: ink,
                                      borderColor: k.color,
                                    }
                                  : {
                                      background: theme.card,
                                      color: theme.ink,
                                      borderColor: theme.line,
                                    }
                              }
                              onClick={() => {
                                onHaptic?.();
                                onToggleTrackerKey?.(trk.id, dateKey, k.id);
                              }}
                            >
                              <span
                                className="pd-tracker-dot"
                                style={{
                                  background: active ? ink : k.color,
                                }}
                                aria-hidden="true"
                              />
                              <span>{k.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      case 'note':
        return (
          <div key={id} className={`pd-card ${!canEdit ? 'is-locked-card' : ''}`}>
            <div className="pd-row-between" style={{ marginBottom: 8 }}>
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Daily note &amp; photo
              </span>
              <span className="pd-muted-xs pd-tabular">{entry.note.length}/2000</span>
            </div>
            <textarea
              className="pd-textarea"
              rows={4}
              maxLength={2000}
              disabled={!canEdit}
              placeholder={
                canEdit
                  ? 'Write a quick reflection, highlight, or thought…'
                  : 'This day is locked (read-only).'
              }
              value={entry.note}
              onChange={(e) => {
                if (!canEdit) return;
                onUpdateDay(dateKey, { ...entry, note: e.target.value });
              }}
            />

            {/* Optional On-Device Day Photo (like Pixa) */}
            {entry.photo ? (
              <div className="pd-day-photo-wrap">
                <img src={entry.photo} alt={`Memory from ${dateKey}`} className="pd-day-photo-img" />
                {canEdit && (
                  <button
                    type="button"
                    className="pd-day-photo-remove"
                    onClick={() => patch({ photo: undefined })}
                    aria-label="Remove photo"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ) : canEdit ? (
              <button
                type="button"
                className="pd-photo-add-btn"
                onClick={() => photoRef.current?.click()}
              >
                <Camera size={15} />
                <span>Add photo memory</span>
              </button>
            ) : null}

            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePhotoSelect}
            />

            <div className="pd-chip-row" style={{ marginTop: 10 }}>
              {QUICK_TAGS.map((tag) => {
                const active = (entry.tags ?? []).includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={!canEdit}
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
          <div key={id} className={`pd-card ${!canEdit ? 'is-locked-card' : ''}`}>
            <div className="pd-row-between">
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Sleep
              </span>
              <div className="pd-stepper">
                <button
                  type="button"
                  className="pd-icon-btn"
                  disabled={!canEdit}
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
                  disabled={!canEdit}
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
                  disabled={!canEdit}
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
                    disabled={!canEdit}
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
          <div key={id} className={`pd-card ${!canEdit ? 'is-locked-card' : ''}`}>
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
                      disabled={!canEdit}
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
          <div key={id} className={`pd-card ${!canEdit ? 'is-locked-card' : ''}`}>
            <div className="pd-row-between">
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Focus
              </span>
              <div className="pd-rating-row" role="group" aria-label="Focus level 1 to 5">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = entry.productivity !== null && entry.productivity >= n;
                  const exact = entry.productivity === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={!canEdit}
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
        const habits = normalizeHabits(entry.habits, journal.labels.length);
        const doneCount = habits.filter(Boolean).length;
        const totalHabits = journal.labels.length;
        const hq = habitQuery.trim().toLowerCase();
        const visibleHabits = journal.labels
          .map((label, idx) => ({ label, idx, checked: Boolean(habits[idx]) }))
          .filter((item) => !hq || (item.label || `habit ${item.idx + 1}`).toLowerCase().includes(hq));

        return (
          <div key={id} className={`pd-card ${!canEdit ? 'is-locked-card' : ''}`}>
            <div className="pd-row-between" style={{ marginBottom: 10 }}>
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                Daily habits
              </span>
              <span className="pd-count-badge pd-tabular" style={{ color: layout.accentColor }}>
                {doneCount} / {totalHabits}
              </span>
            </div>

            {totalHabits > 9 && (
              <div className="pd-search-box" style={{ background: theme.cardAlt, marginBottom: 10 }}>
                <Search size={14} color={theme.muted} />
                <input
                  type="text"
                  className="pd-search-input"
                  style={{ fontSize: 13 }}
                  placeholder={`Filter ${totalHabits} habits…`}
                  value={habitQuery}
                  onChange={(e) => setHabitQuery(e.target.value)}
                  aria-label="Filter daily habits"
                />
              </div>
            )}

            <div
              className={`pd-habits-grid ${totalHabits > 3 ? 'is-many' : ''} ${totalHabits > 12 ? 'is-scrollable' : ''}`}
            >
              {visibleHabits.map(({ label, idx, checked }) => (
                <button
                  key={idx}
                  type="button"
                  disabled={!canEdit}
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
                  onClick={() => toggleHabit(idx)}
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
              ))}
              {visibleHabits.length === 0 && (
                <span className="pd-muted-xs" style={{ gridColumn: '1 / -1' }}>
                  No habits match “{habitQuery}”.
                </span>
              )}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="pd-stack">
      {/* Date Header with 3-day logging window pills */}
      <div className="pd-card">
        <div className="pd-date-header">
          <div>
            <div className="pd-date-title-row">
              <h2 className="pd-date-heading">{getRelativeDayLabel(dateKey, todayKey)}</h2>
              {!canEdit && (
                <span className="pd-lock-badge">
                  <Lock size={11} /> Locked
                </span>
              )}
              {canEdit && !isEntryEmpty(entry) && (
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
              disabled={addDays(dateKey, -1) < addDays(todayKey, -2)}
              style={{
                opacity: addDays(dateKey, -1) < addDays(todayKey, -2) ? 0.35 : 1,
              }}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="pd-icon-btn"
              onClick={() => onChangeDate(addDays(dateKey, 1))}
              aria-label="Next day"
              disabled={dateKey >= todayKey}
              style={{ opacity: dateKey >= todayKey ? 0.35 : 1 }}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Allowed 3-day switcher: 2 days ago · Yesterday · Today */}
        <div className="pd-day-window-pills" role="tablist" aria-label="Allowed logging days">
          {allowedDays.map((d) => {
            const active = dateKey === d.key;
            const logged = !isEntryEmpty(journal.days[d.key]);
            return (
              <button
                key={d.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`pd-day-window-btn ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? {
                        background: layout.accentColor,
                        color: accentInk,
                        borderColor: layout.accentColor,
                      }
                    : {
                        background: theme.cardAlt,
                        color: theme.ink,
                        borderColor: theme.line,
                      }
                }
                onClick={() => onChangeDate(d.key)}
              >
                <span>{d.label}</span>
                {logged && (
                  <span
                    className="pd-day-window-dot"
                    style={{
                      background: active ? accentInk : layout.accentColor,
                    }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Friendly Lock Banner when viewing a past (>2d) or future date */}
      {!canEdit && (
        <div
          className="pd-card pd-lock-banner"
          style={{ background: theme.cardAlt, borderColor: theme.line }}
        >
          <Lock size={18} color={layout.accentColor} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>
              {logStatus === 'future'
                ? "Tomorrow isn't here yet"
                : 'This day is locked'}
            </div>
            <div className="pd-muted-xs">
              You can only log pixels for <strong>today</strong>, <strong>yesterday</strong>, and
              the <strong>day before yesterday</strong>.
            </div>
          </div>
          <button
            type="button"
            className="pd-btn-sm"
            style={{ background: layout.accentColor, color: accentInk, borderColor: 'transparent' }}
            onClick={() => onChangeDate(todayKey)}
          >
            Go to Today
          </button>
        </div>
      )}

      {/* Dynamic Ordered Sections */}
      {layout.todayOrder.map((id) => renderSection(id))}

      {/* Clear Day (only allowed within the 3-day logging window) */}
      {canEdit && !isEntryEmpty(entry) && (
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
