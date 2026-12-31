import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Edit3, FileText, Lock } from 'lucide-react';
import { JournalData, LayoutConfig, Metric, MONTHS, MOOD_SYMBOLS, MOODS } from '../types';
import {
  canLogDate,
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
  journal: JournalData;
  layout: LayoutConfig;
  theme: ThemeTokens;
}

const METRICS: { id: Metric; label: string }[] = [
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
  journal,
  layout,
  theme,
}) => {
  const [metric, setMetric] = useState<Metric>('mood');
  const [habitFilter, setHabitFilter] = useState<number | null>(null);
  const todayKey = toDateKey(new Date());
  const habitCount = Math.max(1, journal.labels.length);
  const safeHabitFilter =
    metric === 'habits' && habitFilter !== null && habitFilter < habitCount ? habitFilter : null;
  const stats = computeYearStats(journal, year);
  const legend = getMetricLegend(metric, habitCount, safeHabitFilter);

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
    const isSelected = key === selectedDateKey;
    const isToday = key === todayKey;
    const hasExtra = entry && !isEntryEmpty(entry) && bucket === null;
    const hasNote = Boolean(entry?.note.trim());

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
              {stats.loggedDays}/{stats.totalDays} logged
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

        <div className="pd-metric-tabs" role="tablist" aria-label="Grid metric layer">
          {METRICS.map((m) => {
            const active = metric === m.id;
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
                onClick={() => setMetric(m.id)}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Individual habit sub-filter when viewing the Habits layer */}
        {metric === 'habits' && (
          <div className={`pd-chip-row pd-habit-filter-strip ${journal.labels.length > 8 ? 'is-scrollable' : ''}`} style={{ marginTop: 10 }}>
            <button
              type="button"
              className="pd-chip pd-chip-sm"
              style={
                safeHabitFilter === null
                  ? {
                      background: layout.accentColor,
                      color: getReadableInk(layout.accentColor),
                      borderColor: layout.accentColor,
                    }
                  : undefined
              }
              onClick={() => setHabitFilter(null)}
            >
              All habits
            </button>
            {journal.labels.map((label, idx) => {
              const active = safeHabitFilter === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className="pd-chip pd-chip-sm"
                  style={
                    active
                      ? {
                          background: layout.accentColor,
                          color: getReadableInk(layout.accentColor),
                          borderColor: layout.accentColor,
                        }
                      : undefined
                  }
                  onClick={() => setHabitFilter(idx)}
                >
                  {label || `Habit ${idx + 1}`}
                </button>
              );
            })}
          </div>
        )}
      </div>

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

        <div className="pd-legend">
          {legend.map((item) => {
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

        {selectedEntry?.note.trim() && (
          <div className="pd-inspector-body" style={{ background: theme.cardAlt }}>
            <div className="pd-inspector-note-text">
              <FileText size={14} style={{ flexShrink: 0, marginTop: 2, opacity: 0.7 }} />
              <span>{selectedEntry.note}</span>
            </div>
          </div>
        )}
      </div>

      {/* Year Summary Stats */}
      {layout.showYearStats && (
        <div className="pd-card">
          <div className="pd-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Best streak</div>
              <div className="pd-stat-val pd-tabular">{stats.bestStreak}d</div>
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

          {layout.showMoodMix && (
            <div style={{ marginTop: 14 }}>
              <div className="pd-row-between" style={{ marginBottom: 6 }}>
                <span className="pd-muted-xs">Mood mix</span>
                <span className="pd-muted-xs pd-tabular">
                  {stats.moodCounts.reduce((a, b) => a + b, 0)} rated days
                </span>
              </div>
              <div className="pd-mood-mix-bar">
                {stats.moodCounts.map((count, idx) => {
                  if (count === 0) return null;
                  return (
                    <div
                      key={idx}
                      style={{
                        flex: count,
                        background: journal.palette[idx],
                        height: '100%',
                      }}
                      title={`${MOODS[idx]} (${MOOD_SYMBOLS[idx]}): ${count} days`}
                    />
                  );
                })}
                {stats.moodCounts.every((c) => c === 0) && (
                  <div style={{ flex: 1, background: theme.blank, height: '100%' }} />
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
