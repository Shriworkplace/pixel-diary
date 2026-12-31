import React, { useMemo, useState } from 'react';
import { BarChart3, ChevronLeft, ChevronRight, Download, Edit3, FileText, Lock, Plus } from 'lucide-react';
import {
  CustomTracker,
  JournalData,
  LayoutConfig,
  Metric,
  MONTHS,
  MOOD_SYMBOLS,
  MOODS,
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
  onOpenDownload?: () => void;
  onOpenNewTracker?: () => void;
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
  onOpenDownload,
  onOpenNewTracker,
  journal,
  layout,
  theme,
}) => {
  const [selectedLayer, setSelectedLayer] = useState<string>('mood');
  const [habitFilter, setHabitFilter] = useState<number | null>(null);
  const todayKey = toDateKey(new Date());

  const customTrackers = journal.customTrackers ?? [];
  const activeCustom: CustomTracker | null = selectedLayer.startsWith('custom:')
    ? customTrackers.find((t) => `custom:${t.id}` === selectedLayer) ?? null
    : null;
  const metric: Metric = activeCustom
    ? 'mood'
    : (BUILTIN_METRICS.some((m) => m.id === selectedLayer) ? selectedLayer : 'mood') as Metric;

  const habitCount = Math.max(1, journal.labels.length);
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

  const legend = getMetricLegend(metric, habitCount, safeHabitFilter);
  const accentInk = getReadableInk(layout.accentColor);

  const cellRadius =
    layout.cellShape === 'circle' ? '999px' : layout.cellShape === 'square' ? '2px' : '5px';

  const cellSizeClass =
    layout.cellDensity === 'compact'
      ? 'is-compact'
      : layout.cellDensity === 'large'
      ? 'is-large'
      : 'is-comfortable';

  const selectedEntry = journal.days[selectedDateKey];
  const selectedHasContent = Boolean(selectedEntry && !isEntryEmpty(selectedEntry));
  const selectedEditable = canLogDate(selectedDateKey, todayKey);
  const showGlyphInClassic = layout.showSymbols && layout.cellDensity !== 'compact';

  const renderCell = (mIdx: number, dayNum: number, sizePx?: number, allowGlyph = true) => {
    const key = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const isSelected = key === selectedDateKey;
    const isToday = key === todayKey;

    if (activeCustom) {
      const selectedIds = activeCustom.logs[key] ?? [];
      const matchedKeys = activeCustom.keys.filter((k) => selectedIds.includes(k.id));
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
            width: sizePx ? `${sizePx}px` : undefined,
            height: sizePx ? `${sizePx}px` : undefined,
            outlineColor: isSelected ? layout.accentColor : undefined,
          }}
          onClick={() => onSelectDay(key)}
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
    const symbol =
      allowGlyph && layout.showSymbols ? getMetricSymbol(metric, bucket, safeHabitFilter) : null;
    const hasExtra = entry && !isEntryEmpty(entry) && bucket === null;
    const hasNote = Boolean(entry?.note.trim() || entry?.photo);

    return (
      <button
        key={key}
        type="button"
        className={`pd-pixel-cell ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}`}
        style={{
          background: color,
          color: bucket !== null ? getReadableInk(color) : undefined,
          borderRadius: cellRadius,
          width: sizePx ? `${sizePx}px` : undefined,
          height: sizePx ? `${sizePx}px` : undefined,
          outlineColor: isSelected ? layout.accentColor : undefined,
        }}
        onClick={() => onSelectDay(key)}
        title={formatAccessibleDate(key, entry)}
        aria-label={formatAccessibleDate(key, entry)}
        aria-pressed={isSelected}
      >
        {symbol && <span className="pd-cell-sym" aria-hidden="true">{symbol}</span>}
        {hasExtra && <span className="pd-cell-dot" aria-hidden="true" />}
        {hasNote && !symbol && layout.gridStyle !== 'classic' && (
          <span className="pd-note-dot" aria-hidden="true" />
        )}
      </button>
    );
  };

  const activeLoggedCount = activeCustom && customStats ? customStats.loggedDays : stats.loggedDays;
  const activeBestStreak = activeCustom && customStats ? customStats.bestStreak : stats.bestStreak;
  const activeMonthly = activeCustom && customStats ? customStats.monthly : monthlyMoodCounts;
  const maxMonthVal = Math.max(1, ...activeMonthly);

  const selectedCustomKeys = activeCustom
    ? activeCustom.keys.filter((k) => (activeCustom.logs[selectedDateKey] ?? []).includes(k.id))
    : [];

  // Key breakdown items for Pixa-style Insights chart
  const breakdownItems = activeCustom && customStats
    ? activeCustom.keys.map((k) => ({
        label: k.label,
        color: k.color,
        count: customStats.counts[k.id] ?? 0,
      }))
    : MOODS.map((m, i) => ({
        label: m,
        color: journal.palette[i],
        count: stats.moodCounts[i],
      }));
  const breakdownTotal = breakdownItems.reduce((acc, item) => acc + item.count, 0);

  return (
    <div className="pd-stack">
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 12 }}>
          <div className="pd-year-nav">
            <button
              type="button"
              className="pd-icon-btn"
              onClick={() => onChangeYear(year - 1)}
              aria-label={`View year ${year - 1}`}
            >
              <ChevronLeft size={18} />
            </button>
            <span className="pd-year-title pd-tabular">{year}</span>
            <button
              type="button"
              className="pd-icon-btn"
              onClick={() => onChangeYear(year + 1)}
              aria-label={`View year ${year + 1}`}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="pd-muted-xs pd-tabular">
              {activeLoggedCount}/{stats.totalDays} logged
            </span>
            {onOpenDownload && (
              <button
                type="button"
                className="pd-btn-sm"
                style={{
                  background: theme.pale,
                  color: layout.accentColor,
                  borderColor: 'transparent',
                }}
                onClick={onOpenDownload}
                aria-label="Download Year in Pixels PDF"
              >
                <Download size={13} />
                <span>PDF</span>
              </button>
            )}
          </div>
        </div>

        {/* Built-in + Custom Tracker Tabs (like Pixa) */}
        <div className="pd-metric-tabs" role="tablist" aria-label="Pixel tracker">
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
                onClick={() => setSelectedLayer(m.id)}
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
                onClick={() => setSelectedLayer(id)}
              >
                {trk.title}
              </button>
            );
          })}
          {onOpenNewTracker && (
            <button
              type="button"
              className="pd-metric-tab"
              style={{
                color: layout.accentColor,
                border: `1px dashed ${layout.accentColor}`,
              }}
              onClick={onOpenNewTracker}
            >
              <Plus size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 3 }} />
              Tracker
            </button>
          )}
        </div>

        {/* Individual habit sub-filter when viewing the Habits layer */}
        {!activeCustom && metric === 'habits' && (
          <div
            className={`pd-chip-row pd-habit-filter-strip ${journal.labels.length > 8 ? 'is-scrollable' : ''}`}
            style={{ marginTop: 10 }}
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
      </div>

      {/* Main Pixel Grid */}
      <div className="pd-card">
        {layout.gridStyle === 'classic' && (
          <div className="pd-classic-scroll">
            <div className={`pd-classic-grid ${cellSizeClass}`}>
              <div className="pd-classic-header">
                <span className="pd-month-col" />
                {Array.from({ length: 31 }, (_, i) => (
                  <span key={i} className="pd-day-num pd-tabular">
                    {i + 1}
                  </span>
                ))}
              </div>
              {MONTHS.map((mName, mIdx) => {
                const dim = daysInMonth(year, mIdx);
                return (
                  <div key={mName} className="pd-classic-row">
                    <span className="pd-month-col">{mName}</span>
                    {Array.from({ length: 31 }, (_, dIdx) => {
                      if (dIdx + 1 > dim) {
                        return <span key={dIdx} className="pd-pixel-spacer" />;
                      }
                      return renderCell(mIdx, dIdx + 1, undefined, showGlyphInClassic);
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {layout.gridStyle === 'compact' && (
          <div className="pd-compact-months">
            {MONTHS.map((mName, mIdx) => {
              const dim = daysInMonth(year, mIdx);
              return (
                <div key={mName} className="pd-compact-row">
                  <span className="pd-compact-label">{mName}</span>
                  <div className="pd-compact-cells">
                    {Array.from({ length: dim }, (_, dIdx) => renderCell(mIdx, dIdx + 1, 18, true))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {layout.gridStyle === 'monthly' && (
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
                    {Array.from({ length: dim }, (_, dIdx) => renderCell(mIdx, dIdx + 1, undefined, true))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        <div className="pd-legend">
          {activeCustom
            ? activeCustom.keys.map((k) => (
                <div key={k.id} className="pd-legend-item">
                  <span
                    className="pd-legend-swatch"
                    style={{ background: k.color, borderRadius: cellRadius }}
                  />
                  <span>{k.label}</span>
                </div>
              ))
            : legend.map((item) => {
                const bg = getMetricColor(
                  metric,
                  item.bucket,
                  journal.palette,
                  theme.blank,
                  habitCount,
                  safeHabitFilter
                );
                return (
                  <div key={item.label} className="pd-legend-item">
                    <span
                      className="pd-legend-swatch"
                      style={{
                        background: bg,
                        color: getReadableInk(bg),
                        borderRadius: cellRadius,
                      }}
                    >
                      {layout.showSymbols ? item.symbol : ''}
                    </span>
                    <span>{item.label}</span>
                  </div>
                );
              })}
          <div className="pd-legend-item">
            <span
              className="pd-legend-swatch"
              style={{ background: theme.blank, borderRadius: cellRadius }}
            />
            <span>Empty</span>
          </div>
        </div>
      </div>

      {/* Selected Day Inspector */}
      <div className="pd-card pd-inspector">
        <div className="pd-row-between" style={{ alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {selectedEntry && selectedEntry.mood !== null && (
              <MoodFace
                mood={selectedEntry.mood}
                color={journal.palette[selectedEntry.mood]}
                size={36}
              />
            )}
            <div>
              <div className="pd-inspector-date">{formatShortDate(selectedDateKey)}</div>
              {selectedHasContent && selectedEntry ? (
                <div className="pd-inspector-meta pd-tabular">
                  {selectedEntry.mood !== null && (
                    <span>
                      {layout.showSymbols ? `${MOOD_SYMBOLS[selectedEntry.mood]} ` : ''}
                      {MOODS[selectedEntry.mood]}
                    </span>
                  )}
                  {selectedEntry.sleep !== null && <span>· {formatSleep(selectedEntry.sleep)}</span>}
                  {selectedEntry.energy !== null && <span>· E:{selectedEntry.energy}/5</span>}
                  {selectedEntry.productivity !== null && (
                    <span>· F:{selectedEntry.productivity}/5</span>
                  )}
                </div>
              ) : (
                <div className="pd-muted-xs">No entry logged for this date</div>
              )}
            </div>
          </div>

          {selectedEditable ? (
            <button
              type="button"
              className="pd-btn-sm"
              style={{
                background: theme.pale,
                color: layout.accentColor,
                borderColor: 'transparent',
              }}
              onClick={() => onEditDay(selectedDateKey)}
            >
              <Edit3 size={13} /> Edit
            </button>
          ) : (
            <span className="pd-lock-badge">
              <Lock size={11} /> Locked
            </span>
          )}
        </div>

        {selectedCustomKeys.length > 0 && (
          <div className="pd-chip-row" style={{ marginTop: 10 }}>
            {selectedCustomKeys.map((k) => (
              <span
                key={k.id}
                className="pd-chip pd-chip-sm"
                style={{
                  background: k.color,
                  color: getReadableInk(k.color),
                  borderColor: 'transparent',
                }}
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

      {/* Pixa-Style Statistics & Insights */}
      {layout.showYearStats && (
        <div className="pd-card">
          <div className="pd-row-between" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <BarChart3 size={17} color={layout.accentColor} />
              <span className="pd-section-title" style={{ marginBottom: 0 }}>
                {activeCustom ? `${activeCustom.title} Insights` : `${year} Insights`}
              </span>
            </div>
            <span className="pd-muted-xs pd-tabular">{breakdownTotal} entries</span>
          </div>

          <div className="pd-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 16 }}>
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

          {/* Horizontal Breakdown Bars */}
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
                    <div
                      className="pd-breakdown-fill"
                      style={{ width: `${pct}%`, background: item.color }}
                    />
                  </div>
                  <span className="pd-breakdown-val pd-tabular">
                    {item.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>

          {/* Monthly Activity Bar Chart (J..D) */}
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${theme.line}` }}>
            <div className="pd-muted-xs" style={{ marginBottom: 10, fontWeight: 700 }}>
              Monthly activity ({year})
            </div>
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
    </div>
  );
};
