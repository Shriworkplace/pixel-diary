import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileText,
  Lock,
  MoreHorizontal,
  Plus,
  X,
} from 'lucide-react';
import {
  CustomTracker,
  getMoodLabels,
  getMoodSymbol,
  JournalData,
  LayoutConfig,
  MAX_MOODS,
  Metric,
  MONTHS,
  MOOD_COLOR_CHOICES,
} from '../types';
import {
  buildSplitPixelBackground,
  canLogDate,
  computeMonthlyLoggedCounts,
  computeTrackerStats,
  computeYearStats,
  daysInMonth,
  formatAccessibleDate,
  formatShortDate,
  formatSleep,
  getMetricBucket,
  getMetricColor,
  getMetricLegend,
  getMetricSymbol,
  isEntryEmpty,
  toDateKey,
} from '../utils';
import { getReadableInk, ThemeTokens } from '../themes';
import { MoodFace } from './MoodFace';

interface YearGridViewProps {
  year: number;
  onChangeYear: (y: number) => void;
  selectedDateKey: string;
  onSelectDay: (key: string) => void;
  onEditDay: (key: string) => void;
  onBackToToday?: () => void;
  onOpenDownload?: () => void;
  onOpenNewTracker?: () => void;
  onEditTracker?: (tracker: CustomTracker) => void;
  onAddMoodKey?: (label: string, color?: string) => void;
  journal: JournalData;
  layout: LayoutConfig;
  theme: ThemeTokens;
}

const BUILTIN_METRICS: { id: Metric; label: string }[] = [
  { id: 'mood', label: 'Mood' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'energy', label: 'Energy' },
  { id: 'productivity', label: 'Focus' },
  { id: 'habits', label: 'Habits' },
];

export const YearGridView: React.FC<YearGridViewProps> = ({
  year,
  onChangeYear,
  selectedDateKey,
  onSelectDay,
  onEditDay,
  onBackToToday,
  onOpenDownload,
  onOpenNewTracker,
  onEditTracker,
  onAddMoodKey,
  journal,
  layout,
  theme,
}) => {
  const [selectedLayer, setSelectedLayer] = useState<string>('mood');
  const [habitFilter, setHabitFilter] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'year' | 'monthly'>('year');
  const [showStats, setShowStats] = useState<boolean>(false);
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [showDaySheet, setShowDaySheet] = useState<boolean>(false);
  const [showAddKeyForm, setShowAddKeyForm] = useState<boolean>(false);
  const [newKeyLabel, setNewKeyLabel] = useState<string>('');
  const [newKeyColor, setNewKeyColor] = useState<string>(MOOD_COLOR_CHOICES[0]);
  const [highlightKey, setHighlightKey] = useState<string | number | null>(null);

  const todayKey = toDateKey(new Date());
  const customTrackers = journal.customTrackers ?? [];
  const activeCustom: CustomTracker | null = selectedLayer.startsWith('custom:')
    ? customTrackers.find((t) => `custom:${t.id}` === selectedLayer) ?? null
    : null;
  const metric: Metric = activeCustom
    ? 'mood'
    : ((BUILTIN_METRICS.some((m) => m.id === selectedLayer) ? selectedLayer : 'mood') as Metric);

  const habitCount = Math.max(1, journal.labels.length);
  const moodLabels = getMoodLabels(journal);
  const safeHabitFilter =
    !activeCustom && metric === 'habits' && habitFilter !== null && habitFilter < habitCount
      ? habitFilter
      : null;

  const stats = useMemo(() => computeYearStats(journal, year), [journal, year]);
  const monthlyMoodCounts = useMemo(() => computeMonthlyLoggedCounts(journal, year), [journal, year]);
  const customStats = useMemo(
    () => (activeCustom ? computeTrackerStats(activeCustom, year) : null),
    [activeCustom, year]
  );

  const legend = getMetricLegend(metric, habitCount, safeHabitFilter, moodLabels);
  const accentInk = getReadableInk(layout.accentColor);

  const cellRadius =
    layout.cellShape === 'circle' ? '999px' : layout.cellShape === 'square' ? '2px' : '5px';

  const selectedEntry = journal.days[selectedDateKey];
  const selectedHasContent = Boolean(selectedEntry && !isEntryEmpty(selectedEntry));
  const selectedEditable = canLogDate(selectedDateKey, todayKey);
  const activeTitle = activeCustom
    ? activeCustom.title
    : BUILTIN_METRICS.find((m) => m.id === metric)?.label ?? 'Mood';

  const activeLoggedCount = activeCustom && customStats ? customStats.loggedDays : stats.loggedDays;
  const activeBestStreak = activeCustom && customStats ? customStats.bestStreak : stats.bestStreak;
  const activeMonthly = activeCustom && customStats ? customStats.monthly : monthlyMoodCounts;
  const maxMonthVal = Math.max(1, ...activeMonthly);

  const selectedCustomKeys = activeCustom
    ? activeCustom.keys.filter((k) => (activeCustom.logs[selectedDateKey] ?? []).includes(k.id))
    : [];

  const breakdownItems = activeCustom && customStats
    ? activeCustom.keys.map((k) => ({
        label: k.label,
        color: k.color,
        count: customStats.counts[k.id] ?? 0,
      }))
    : moodLabels.map((m, i) => ({
        label: m,
        color: journal.palette[i] ?? theme.blank,
        count: stats.moodCounts[i] ?? 0,
      }));
  const breakdownTotal = breakdownItems.reduce((acc, item) => acc + item.count, 0);

  const handleCellTap = (key: string) => {
    onSelectDay(key);
    setShowDaySheet(true);
  };

  const handleAddKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddMoodKey || moodLabels.length >= MAX_MOODS) return;
    onAddMoodKey(newKeyLabel.trim() || `Key ${moodLabels.length + 1}`, newKeyColor);
    setNewKeyLabel('');
    setNewKeyColor(MOOD_COLOR_CHOICES[(moodLabels.length + 1) % MOOD_COLOR_CHOICES.length]);
    setShowAddKeyForm(false);
  };

  const renderCell = (mIdx: number, dayNum: number) => {
    const key = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const isSelected = key === selectedDateKey;
    const isToday = key === todayKey;

    if (activeCustom) {
      const selectedIds = activeCustom.logs[key] ?? [];
      const matchedKeys = activeCustom.keys.filter((k) => selectedIds.includes(k.id));
      const dimmed =
        highlightKey !== null &&
        typeof highlightKey === 'string' &&
        !selectedIds.includes(highlightKey);
      const bg = buildSplitPixelBackground(
        matchedKeys.map((k) => k.color),
        theme.blank
      );
      const label = matchedKeys.length
        ? `${formatShortDate(key)}: ${matchedKeys.map((k) => k.label).join(', ')}`
        : `${formatShortDate(key)}: unlogged`;
      return (
        <button
          key={key}
          type="button"
          className={`pd-pixel-cell ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}`}
          style={{
            background: bg,
            borderRadius: cellRadius,
            opacity: dimmed ? 0.22 : 1,
            outlineColor: isSelected ? layout.accentColor : undefined,
          }}
          onClick={() => handleCellTap(key)}
          title={label}
          aria-label={label}
          aria-pressed={isSelected}
        />
      );
    }

    const entry = journal.days[key];
    const bucket = getMetricBucket(metric, entry, habitCount, safeHabitFilter);
    const color = getMetricColor(
      metric,
      bucket,
      journal.palette,
      theme.blank,
      habitCount,
      safeHabitFilter
    );
    const dimmed =
      highlightKey !== null &&
      typeof highlightKey === 'number' &&
      bucket !== highlightKey;

    return (
      <button
        key={key}
        type="button"
        className={`pd-pixel-cell ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}`}
        style={{
          background: color,
          borderRadius: cellRadius,
          opacity: dimmed ? 0.22 : 1,
          outlineColor: isSelected ? layout.accentColor : undefined,
        }}
        onClick={() => handleCellTap(key)}
        title={formatAccessibleDate(key, entry, moodLabels)}
        aria-label={formatAccessibleDate(key, entry, moodLabels)}
        aria-pressed={isSelected}
      />
    );
  };

  return (
    <div className="pd-pixa-screen">
      {/* Clean Pixa-Style Top Bar:  <  title        [📅  📊  ⋯] */}
      <div className="pd-pixa-topbar">
        <div className="pd-pixa-title-group">
          {onBackToToday && (
            <button
              type="button"
              className="pd-pixa-back-btn"
              onClick={onBackToToday}
              aria-label="Back to Today"
            >
              <ChevronLeft size={22} />
            </button>
          )}
          <div style={{ minWidth: 0 }}>
            <h1 className="pd-pixa-screen-title">{activeTitle.toLowerCase()}</h1>
            <div className="pd-muted-xs pd-tabular" style={{ fontSize: 11 }}>
              {year} · {activeLoggedCount}/{stats.totalDays} days
            </div>
          </div>
        </div>

        <div className="pd-pixa-toolpill" style={{ background: theme.card, borderColor: theme.line }}>
          <button
            type="button"
            className={`pd-pixa-toolbtn ${viewMode === 'monthly' ? 'is-active' : ''}`}
            style={viewMode === 'monthly' ? { color: layout.accentColor, background: theme.pale } : undefined}
            onClick={() => setViewMode((v) => (v === 'year' ? 'monthly' : 'year'))}
            aria-label="Toggle monthly calendar view"
            title="Monthly view"
          >
            <CalendarDays size={17} />
          </button>
          <button
            type="button"
            className={`pd-pixa-toolbtn ${showStats ? 'is-active' : ''}`}
            style={showStats ? { color: layout.accentColor, background: theme.pale } : undefined}
            onClick={() => setShowStats((v) => !v)}
            aria-label="Toggle statistics and insights"
            title="Insights"
          >
            <BarChart3 size={17} />
          </button>
          <button
            type="button"
            className={`pd-pixa-toolbtn ${showMoreMenu ? 'is-active' : ''}`}
            style={showMoreMenu ? { color: layout.accentColor, background: theme.pale } : undefined}
            onClick={() => setShowMoreMenu((v) => !v)}
            aria-label="More options"
            title="More options"
          >
            <MoreHorizontal size={17} />
          </button>
        </div>
      </div>

      {/* Expandable More Menu (Year Switcher, PDF Download, Trackers) */}
      {showMoreMenu && (
        <div className="pd-card pd-pixa-more-menu">
          <div className="pd-row-between" style={{ marginBottom: 10 }}>
            <span className="pd-muted-xs" style={{ fontWeight: 700 }}>Year</span>
            <div className="pd-year-nav">
              <button
                type="button"
                className="pd-icon-btn-sm"
                onClick={() => onChangeYear(year - 1)}
                aria-label={`View ${year - 1}`}
              >
                <ChevronLeft size={15} />
              </button>
              <strong className="pd-tabular" style={{ fontSize: 15, minWidth: 44, textAlign: 'center' }}>
                {year}
              </strong>
              <button
                type="button"
                className="pd-icon-btn-sm"
                onClick={() => onChangeYear(year + 1)}
                aria-label={`View ${year + 1}`}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
          <div className="pd-chip-row" style={{ marginTop: 0 }}>
            {onOpenDownload && (
              <button
                type="button"
                className="pd-chip pd-chip-sm"
                onClick={() => {
                  setShowMoreMenu(false);
                  onOpenDownload();
                }}
              >
                <Download size={13} /> Download PDF
              </button>
            )}
            {activeCustom && onEditTracker && (
              <button
                type="button"
                className="pd-chip pd-chip-sm"
                onClick={() => {
                  setShowMoreMenu(false);
                  onEditTracker(activeCustom);
                }}
              >
                <Edit3 size={13} /> Edit {activeCustom.title}
              </button>
            )}
            {onOpenNewTracker && (
              <button
                type="button"
                className="pd-chip pd-chip-sm"
                onClick={() => {
                  setShowMoreMenu(false);
                  onOpenNewTracker();
                }}
              >
                <Plus size={13} /> New tracker
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Horizontal Tracker Switcher Pills */}
      <div className="pd-metric-tabs pd-pixa-tabs" role="tablist" aria-label="Switch pixel tracker">
        {BUILTIN_METRICS.map((m) => {
          const active = !activeCustom && metric === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`pd-metric-tab ${active ? 'is-active' : ''}`}
              style={
                active
                  ? { background: theme.pale, color: layout.accentColor }
                  : { color: theme.muted }
              }
              onClick={() => {
                setSelectedLayer(m.id);
                setHighlightKey(null);
              }}
            >
              {m.label}
            </button>
          );
        })}
        {customTrackers.map((trk) => {
          const id = `custom:${trk.id}`;
          const active = selectedLayer === id;
          return (
            <button
              key={trk.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`pd-metric-tab ${active ? 'is-active' : ''}`}
              style={
                active
                  ? { background: theme.pale, color: layout.accentColor }
                  : { color: theme.muted }
              }
              onClick={() => {
                setSelectedLayer(id);
                setHighlightKey(null);
              }}
            >
              {trk.title}
            </button>
          );
        })}
      </div>

      {/* Individual Habit Sub-Filter (when Habits layer is selected) */}
      {!activeCustom && metric === 'habits' && (
        <div
          className={`pd-chip-row pd-habit-filter-strip ${journal.labels.length > 8 ? 'is-scrollable' : ''}`}
          style={{ marginTop: 0, marginBottom: 8 }}
        >
          <button
            type="button"
            className="pd-chip pd-chip-sm"
            style={
              safeHabitFilter === null
                ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                : undefined
            }
            onClick={() => setHabitFilter(null)}
          >
            All habits
          </button>
          {journal.labels.map((label, idx) => (
            <button
              key={idx}
              type="button"
              className="pd-chip pd-chip-sm"
              style={
                safeHabitFilter === idx
                  ? { background: layout.accentColor, color: accentInk, borderColor: layout.accentColor }
                  : undefined
              }
              onClick={() => setHabitFilter(idx)}
            >
              {label || `Habit ${idx + 1}`}
            </button>
          ))}
        </div>
      )}

      {/* Optional Stats & Insights Drawer (toggled via top bar chart icon) */}
      {showStats && (
        <div className="pd-card" style={{ marginBottom: 12 }}>
          <div className="pd-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 14 }}>
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Best streak</div>
              <div className="pd-stat-val pd-tabular">{activeBestStreak}d</div>
            </div>
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Avg sleep</div>
              <div className="pd-stat-val pd-tabular">{stats.avgSleep}</div>
            </div>
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Top mood</div>
              <div className="pd-stat-val">{stats.topMood}</div>
            </div>
          </div>

          <div className="pd-breakdown-list">
            {breakdownItems.map((item) => {
              const pct = breakdownTotal > 0 ? Math.round((item.count / breakdownTotal) * 100) : 0;
              return (
                <div key={item.label} className="pd-breakdown-row">
                  <div className="pd-breakdown-label">
                    <span className="pd-tracker-dot" style={{ background: item.color }} />
                    <span>{item.label}</span>
                  </div>
                  <div className="pd-breakdown-track" style={{ background: theme.blank }}>
                    <div className="pd-breakdown-fill" style={{ width: `${pct}%`, background: item.color }} />
                  </div>
                  <span className="pd-breakdown-val pd-tabular">
                    {item.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${theme.line}` }}>
            <div className="pd-month-bars" aria-label="Monthly logged days chart">
              {MONTHS.map((m, idx) => {
                const count = activeMonthly[idx] ?? 0;
                const hPct = count > 0 ? Math.max(8, Math.round((count / maxMonthVal) * 100)) : 4;
                return (
                  <div key={m} className="pd-month-bar-col" title={`${m}: ${count} days`}>
                    <div className="pd-month-bar-track">
                      <div
                        className="pd-month-bar-fill"
                        style={{
                          height: `${hPct}%`,
                          background: count > 0 ? layout.accentColor : theme.blank,
                        }}
                      />
                    </div>
                    <span className="pd-month-bar-lbl">{m[0]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SIGNATURE PIXA 2-COLUMN LAYOUT:  [Vertical 12x31 Grid]  |  [Vertical Key Rail + (+)] */}
      {viewMode === 'year' ? (
        <div className="pd-pixa-split-canvas" style={{ background: theme.card, borderColor: theme.line }}>
          {/* Left: Vertical 12 columns (J..D) × 31 rows (1..31) */}
          <div className="pd-pixa-grid-col" role="grid" aria-label={`Year ${year} in pixels`}>
            <div className="pd-pixa-row pd-pixa-header" role="row">
              <span className="pd-pixa-day-spacer" aria-hidden="true" />
              {'JFMAMJJASOND'.split('').map((letter, mIdx) => (
                <span key={mIdx} className="pd-pixa-month-lbl" role="columnheader" aria-label={MONTHS[mIdx]}>
                  {letter}
                </span>
              ))}
            </div>
            {Array.from({ length: 31 }, (_, dIdx) => {
              const day = dIdx + 1;
              return (
                <div key={day} className="pd-pixa-row" role="row">
                  <span className="pd-pixa-day-lbl pd-tabular" role="rowheader">
                    {day}
                  </span>
                  {Array.from({ length: 12 }, (_, mIdx) => {
                    const dim = daysInMonth(year, mIdx);
                    if (day > dim) {
                      return <span key={mIdx} className="pd-pixa-empty-spacer" aria-hidden="true" />;
                    }
                    return renderCell(mIdx, day);
                  })}
                </div>
              );
            })}
          </div>

          {/* Right: Minimal Vertical Key Sidebar (label above rounded swatch + bottom +) */}
          <aside className="pd-pixa-key-rail" aria-label="Color key">
            {activeCustom
              ? activeCustom.keys.map((k) => {
                  const active = highlightKey === k.id;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      className={`pd-pixa-key-item ${active ? 'is-active' : ''}`}
                      onClick={() => setHighlightKey(active ? null : k.id)}
                      title={`Filter ${k.label}`}
                    >
                      <span className="pd-pixa-key-lbl">{k.label}</span>
                      <span
                        className="pd-pixa-key-swatch"
                        style={{
                          background: k.color,
                          borderColor: active ? theme.ink : 'transparent',
                        }}
                      />
                    </button>
                  );
                })
              : legend.map((item) => {
                  const bg = getMetricColor(
                    metric,
                    item.bucket,
                    journal.palette,
                    theme.blank,
                    habitCount,
                    safeHabitFilter
                  );
                  const active = highlightKey === item.bucket;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className={`pd-pixa-key-item ${active ? 'is-active' : ''}`}
                      onClick={() => setHighlightKey(active ? null : item.bucket)}
                      title={`Filter ${item.label}`}
                    >
                      <span className="pd-pixa-key-lbl">{item.label}</span>
                      <span
                        className="pd-pixa-key-swatch"
                        style={{
                          background: bg,
                          color: getReadableInk(bg),
                          borderColor: active ? theme.ink : 'transparent',
                        }}
                      >
                        {layout.showSymbols ? item.symbol : ''}
                      </span>
                    </button>
                  );
                })}

            {/* Inline + button at bottom of right key rail (exact Pixa feel!) */}
            {activeCustom && onEditTracker ? (
              <button
                type="button"
                className="pd-pixa-rail-add"
                onClick={() => onEditTracker(activeCustom)}
                aria-label="Add key to tracker"
                title="Add key"
              >
                <Plus size={18} />
              </button>
            ) : !activeCustom && metric === 'mood' && onAddMoodKey && moodLabels.length < MAX_MOODS ? (
              <button
                type="button"
                className="pd-pixa-rail-add"
                onClick={() => setShowAddKeyForm(true)}
                aria-label="Add new mood key"
                title="Add key"
              >
                <Plus size={18} />
              </button>
            ) : null}
          </aside>
        </div>
      ) : (
        /* Monthly Calendar Cards View */
        <div className="pd-card">
          <div className="pd-monthly-cards">
            {MONTHS.map((mName, mIdx) => {
              const dim = daysInMonth(year, mIdx);
              const firstWeekday = new Date(year, mIdx, 1).getDay();
              return (
                <div key={mName} className="pd-mini-month" style={{ background: theme.cardAlt }}>
                  <div className="pd-mini-month-title">{mName}</div>
                  <div className="pd-mini-cal">
                    {Array.from({ length: firstWeekday }, (_, i) => (
                      <span key={`empty-${i}`} />
                    ))}
                    {Array.from({ length: dim }, (_, dIdx) => renderCell(mIdx, dIdx + 1))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Day Bottom Sheet (appears when tapping any pixel) */}
      {showDaySheet && (
        <div className="pd-card pd-pixa-day-sheet">
          <div className="pd-row-between" style={{ alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {selectedEntry && selectedEntry.mood !== null && moodLabels[selectedEntry.mood] && (
                <MoodFace
                  mood={selectedEntry.mood}
                  color={journal.palette[selectedEntry.mood] ?? theme.blank}
                  size={34}
                />
              )}
              <div>
                <div className="pd-inspector-date">{formatShortDate(selectedDateKey)}</div>
                {selectedHasContent && selectedEntry ? (
                  <div className="pd-inspector-meta pd-tabular">
                    {selectedEntry.mood !== null && moodLabels[selectedEntry.mood] && (
                      <span>
                        {layout.showSymbols ? `${getMoodSymbol(selectedEntry.mood)} ` : ''}
                        {moodLabels[selectedEntry.mood]}
                      </span>
                    )}
                    {selectedEntry.sleep !== null && <span>· {formatSleep(selectedEntry.sleep)}</span>}
                    {selectedEntry.energy !== null && <span>· E:{selectedEntry.energy}/5</span>}
                    {selectedEntry.productivity !== null && (
                      <span>· F:{selectedEntry.productivity}/5</span>
                    )}
                  </div>
                ) : (
                  <div className="pd-muted-xs">No entry logged</div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {selectedEditable ? (
                <button
                  type="button"
                  className="pd-btn-sm"
                  style={{ background: theme.pale, color: layout.accentColor, borderColor: 'transparent' }}
                  onClick={() => onEditDay(selectedDateKey)}
                >
                  <Edit3 size={13} /> Edit
                </button>
              ) : (
                <span className="pd-lock-badge">
                  <Lock size={11} /> Locked
                </span>
              )}
              <button
                type="button"
                className="pd-icon-btn-sm"
                onClick={() => setShowDaySheet(false)}
                aria-label="Close day preview"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {selectedCustomKeys.length > 0 && (
            <div className="pd-chip-row" style={{ marginTop: 10 }}>
              {selectedCustomKeys.map((k) => (
                <span
                  key={k.id}
                  className="pd-chip pd-chip-sm"
                  style={{ background: k.color, color: getReadableInk(k.color), borderColor: 'transparent' }}
                >
                  {k.label}
                </span>
              ))}
            </div>
          )}

          {(selectedEntry?.note.trim() || selectedEntry?.photo) && (
            <div className="pd-inspector-body" style={{ background: theme.cardAlt }}>
              {selectedEntry.photo && (
                <img
                  src={selectedEntry.photo}
                  alt={`Memory from ${selectedDateKey}`}
                  className="pd-inspector-photo"
                />
              )}
              {selectedEntry.note.trim() && (
                <div className="pd-inspector-note-text">
                  <FileText size={14} style={{ flexShrink: 0, marginTop: 2, opacity: 0.7 }} />
                  <span>{selectedEntry.note}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Add Mood Key Modal (from the + at the bottom of right key rail) */}
      {showAddKeyForm && (
        <div className="pd-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add new key">
          <form
            className="pd-modal-card"
            style={{ maxWidth: 380, background: theme.card, borderColor: theme.line, color: theme.ink }}
            onSubmit={handleAddKeySubmit}
          >
            <div className="pd-row-between" style={{ marginBottom: 12 }}>
              <h2 className="pd-section-title" style={{ margin: 0 }}>Add new key</h2>
              <button
                type="button"
                className="pd-icon-btn-sm"
                onClick={() => setShowAddKeyForm(false)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>
            <input
              type="text"
              className="pd-input"
              maxLength={20}
              placeholder="e.g. Energetic, Calm, Headache…"
              value={newKeyLabel}
              onChange={(e) => setNewKeyLabel(e.target.value)}
              autoFocus
              style={{ marginBottom: 12 }}
            />
            <div className="pd-onboard-swatches" style={{ marginBottom: 10 }}>
              {MOOD_COLOR_CHOICES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`pd-onboard-swatch ${newKeyColor === hex ? 'is-selected' : ''}`}
                  style={{ background: hex, borderColor: newKeyColor === hex ? theme.ink : 'rgba(0,0,0,0.12)' }}
                  onClick={() => setNewKeyColor(hex)}
                  aria-label={`Color ${hex}`}
                />
              ))}
            </div>
            <div className="pd-modal-footer">
              <button type="button" className="pd-btn-sm" onClick={() => setShowAddKeyForm(false)}>
                Cancel
              </button>
              <button
                type="submit"
                className="pd-primary-pill"
                style={{ background: layout.accentColor, color: accentInk }}
              >
                <Plus size={15} /> Add key
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Subtle Floating + Button (bottom-right, jumps to log Today) */}
      <button
        type="button"
        className="pd-pixa-fab"
        style={{ background: theme.card, color: theme.ink, borderColor: theme.line }}
        onClick={() => onEditDay(todayKey)}
        aria-label="Log today's pixel"
        title="Log today"
      >
        <Plus size={22} />
      </button>
    </div>
  );
};
