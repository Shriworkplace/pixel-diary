import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { JournalData, LayoutConfig, Metric, MONTHS, MOODS } from '../types';
import {
  computeYearStats,
  daysInMonth,
  formatShortDate,
  formatSleep,
  getMetricBucket,
  getMetricColor,
  getMetricLegend,
  isEntryEmpty,
  toDateKey,
} from '../utils';
import { ThemeTokens } from '../themes';

interface YearGridViewProps {
  year: number;
  onChangeYear: (y: number) => void;
  selectedDateKey: string;
  onSelectDay: (key: string) => void;
  journal: JournalData;
  layout: LayoutConfig;
  theme: ThemeTokens;
}

const METRICS: { id: Metric; label: string }[] = [
  { id: 'mood', label: 'Mood' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'energy', label: 'Energy' },
  { id: 'productivity', label: 'Productivity' },
  { id: 'habits', label: 'Habits' },
];

export const YearGridView: React.FC<YearGridViewProps> = ({
  year,
  onChangeYear,
  selectedDateKey,
  onSelectDay,
  journal,
  layout,
  theme,
}) => {
  const [metric, setMetric] = useState<Metric>('mood');
  const todayKey = toDateKey(new Date());
  const stats = computeYearStats(journal, year);
  const legend = getMetricLegend(metric);

  const cellRadius =
    layout.cellShape === 'circle' ? '999px' : layout.cellShape === 'square' ? '2px' : '5px';

  const cellSizeClass =
    layout.cellDensity === 'compact'
      ? 'is-compact'
      : layout.cellDensity === 'large'
      ? 'is-large'
      : 'is-comfortable';

  const selectedEntry = journal.days[selectedDateKey];

  const renderCell = (mIdx: number, dayNum: number, sizePx?: number) => {
    const key = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const entry = journal.days[key];
    const bucket = getMetricBucket(metric, entry);
    const color = getMetricColor(metric, bucket, journal.palette, theme.blank);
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
          borderRadius: cellRadius,
          width: sizePx ? `${sizePx}px` : undefined,
          height: sizePx ? `${sizePx}px` : undefined,
          outlineColor: isSelected ? layout.accentColor : undefined,
        }}
        onClick={() => onSelectDay(key)}
        title={key}
      >
        {hasExtra && <span className="pd-cell-dot" />}
        {hasNote && layout.gridStyle !== 'classic' && <span className="pd-note-dot" />}
      </button>
    );
  };

  return (
    <div className="pd-stack">
      {/* Year Bar + Metric Tabs */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 12 }}>
          <div className="pd-year-nav">
            <button type="button" className="pd-icon-btn" onClick={() => onChangeYear(year - 1)}>
              <ChevronLeft size={18} />
            </button>
            <span className="pd-year-title">{year}</span>
            <button type="button" className="pd-icon-btn" onClick={() => onChangeYear(year + 1)}>
              <ChevronRight size={18} />
            </button>
          </div>
          <span className="pd-muted-xs">
            {stats.loggedDays}/{stats.totalDays} logged
          </span>
        </div>

        <div className="pd-metric-tabs">
          {METRICS.map((m) => {
            const active = metric === m.id;
            return (
              <button
                key={m.id}
                type="button"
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
      </div>

      {/* Pixel Grid Card */}
      <div className="pd-card">
        {layout.gridStyle === 'classic' && (
          <div className="pd-classic-scroll">
            <div className={`pd-classic-grid ${cellSizeClass}`}>
              <div className="pd-classic-header">
                <span className="pd-month-col" />
                {Array.from({ length: 31 }, (_, i) => (
                  <span key={i} className="pd-day-num">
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
                      return renderCell(mIdx, dIdx + 1);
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
                    {Array.from({ length: dim }, (_, dIdx) => renderCell(mIdx, dIdx + 1, 16))}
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
                    {Array.from({ length: dim }, (_, dIdx) => renderCell(mIdx, dIdx + 1))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        <div className="pd-legend">
          {legend.map((label, idx) => (
            <div key={label} className="pd-legend-item">
              <span
                className="pd-legend-swatch"
                style={{
                  background: getMetricColor(metric, idx, journal.palette, theme.blank),
                  borderRadius: cellRadius,
                }}
              />
              <span>{label}</span>
            </div>
          ))}
          <div className="pd-legend-item">
            <span
              className="pd-legend-swatch"
              style={{ background: theme.blank, borderRadius: cellRadius }}
            />
            <span>Empty</span>
          </div>
        </div>
      </div>

      {/* Selected Day Quick Inspector */}
      <div className="pd-card pd-inspector">
        <div className="pd-row-between">
          <div>
            <div className="pd-inspector-date">{formatShortDate(selectedDateKey)}</div>
            {selectedEntry && !isEntryEmpty(selectedEntry) ? (
              <div className="pd-inspector-meta">
                {selectedEntry.mood !== null && <span>{MOODS[selectedEntry.mood]}</span>}
                {selectedEntry.sleep !== null && <span>• {formatSleep(selectedEntry.sleep)}</span>}
                {selectedEntry.energy !== null && <span>• E:{selectedEntry.energy}/5</span>}
                {selectedEntry.productivity !== null && <span>• P:{selectedEntry.productivity}/5</span>}
              </div>
            ) : (
              <div className="pd-muted-xs">No entry logged for this date</div>
            )}
          </div>
          <span className="pd-tap-hint" style={{ color: layout.accentColor }}>
            Tap cell to edit in Today
          </span>
        </div>
        {selectedEntry?.note.trim() && (
          <div className="pd-inspector-note" style={{ background: theme.cardAlt }}>
            <FileText size={14} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{selectedEntry.note}</span>
          </div>
        )}
      </div>

      {/* Year Summary Stats */}
      {layout.showYearStats && (
        <div className="pd-card">
          <div className="pd-stats-grid">
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Best streak</div>
              <div className="pd-stat-val">{stats.bestStreak} days</div>
            </div>
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Avg sleep</div>
              <div className="pd-stat-val">{stats.avgSleep}</div>
            </div>
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Top mood</div>
              <div className="pd-stat-val">{stats.topMood}</div>
            </div>
          </div>

          {layout.showMoodMix && (
            <div style={{ marginTop: 14 }}>
              <div className="pd-muted-xs" style={{ marginBottom: 6 }}>Mood mix</div>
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
                      title={`${MOODS[idx]}: ${count} days`}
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
