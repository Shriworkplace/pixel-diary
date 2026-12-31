import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3, FileText, Palette } from 'lucide-react';
import { JournalData, LayoutConfig, Metric, MONTHS, MOOD_SYMBOLS, MOODS } from '../types';
import {
  computeYearStats,
  daysInMonth,
  formatAccessibleDate,
  formatShortDate,
  formatSleep,
  getMetricBucket,
  getMetricColor,
  getMetricLegend,
  getMetricSymbol,
  hasPixels,
  isEntryEmpty,
  toDateKey,
} from '../utils';
import { getReadableInk, ThemeTokens } from '../themes';
import { MoodFace } from './MoodFace';
import { PixelThumb } from './PixelCanvas';

interface YearGridViewProps {
  year: number;
  onChangeYear: (y: number) => void;
  selectedDateKey: string;
  onSelectDay: (key: string) => void;
  /** Optional separate preview/edit handler for split desktop layout */
  onEditDay?: (key: string) => void;
  compactMode?: boolean;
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
  onEditDay,
  compactMode = false,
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
  const selectedHasContent = Boolean(selectedEntry && !isEntryEmpty(selectedEntry));
  const showGlyphInClassic = layout.showSymbols && layout.cellDensity !== 'compact';

  const renderCell = (mIdx: number, dayNum: number, sizePx?: number, allowGlyph = true) => {
    const key = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const entry = journal.days[key];
    const bucket = getMetricBucket(metric, entry);
    const color = getMetricColor(metric, bucket, journal.palette, theme.blank);
    const symbol = allowGlyph && layout.showSymbols ? getMetricSymbol(metric, bucket) : null;
    const isSelected = key === selectedDateKey;
    const isToday = key === todayKey;
    const hasExtra = entry && !isEntryEmpty(entry) && bucket === null;
    const hasNote = Boolean(entry?.note.trim());
    const hasArt = hasPixels(entry);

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
        {(hasNote || hasArt) && !symbol && layout.gridStyle !== 'classic' && (
          <span className="pd-note-dot" aria-hidden="true" />
        )}
      </button>
    );
  };

  return (
    <div className="pd-stack">
      {/* Year Bar + Metric Tabs */}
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
          <span className="pd-muted-xs pd-tabular">
            {stats.loggedDays}/{stats.totalDays} logged
          </span>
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
      </div>

      {/* Pixel Grid Card */}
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

        {/* Legend with paired symbol + label */}
        <div className="pd-legend">
          {legend.map((item, idx) => {
            const bg = getMetricColor(metric, idx, journal.palette, theme.blank);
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

      {/* Selected Day Entry Detail Inspector */}
      {!compactMode && (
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
                    {selectedEntry.sleep !== null && (
                      <span>· {formatSleep(selectedEntry.sleep)}</span>
                    )}
                    {selectedEntry.energy !== null && <span>· E:{selectedEntry.energy}/5</span>}
                    {selectedEntry.productivity !== null && (
                      <span>· P:{selectedEntry.productivity}/5</span>
                    )}
                  </div>
                ) : (
                  <div className="pd-muted-xs">No entry logged for this date</div>
                )}
              </div>
            </div>

            {onEditDay && (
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
            )}
          </div>

          {selectedEntry && (selectedEntry.note.trim() || hasPixels(selectedEntry)) && (
            <div className="pd-inspector-body" style={{ background: theme.cardAlt }}>
              {hasPixels(selectedEntry) && selectedEntry.pixels && (
                <div className="pd-thumb-frame" style={{ borderColor: theme.line, background: theme.card }}>
                  <PixelThumb
                    pixels={selectedEntry.pixels}
                    moodPalette={journal.palette}
                    size={56}
                  />
                </div>
              )}
              {selectedEntry.note.trim() ? (
                <div className="pd-inspector-note-text">
                  <FileText size={14} style={{ flexShrink: 0, marginTop: 2, opacity: 0.7 }} />
                  <span>{selectedEntry.note}</span>
                </div>
              ) : (
                <div className="pd-inspector-note-text pd-muted-xs">
                  <Palette size={14} style={{ flexShrink: 0 }} />
                  <span>Pixel drawing saved for this day</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Year Summary Stats */}
      {layout.showYearStats && (
        <div className="pd-card">
          <div className="pd-stats-grid">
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
            <div className="pd-stat-box">
              <div className="pd-muted-xs">Drawings</div>
              <div className="pd-stat-val pd-tabular">{stats.drawingsCount}</div>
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
