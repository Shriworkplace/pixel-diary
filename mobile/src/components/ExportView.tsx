import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Download,
  FileText,
  Printer,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { JournalData, LayoutConfig, MOOD_SYMBOLS, MOODS } from '../types';
import { computeYearStats, daysInMonth, hasPixels, isEntryEmpty, toDateKey } from '../utils';
import { generateDiaryPdf, PdfExportOptions } from '../exportPdf';
import { getReadableInk, ThemeTokens } from '../themes';

interface ExportViewProps {
  year: number;
  onChangeYear: (y: number) => void;
  journal: JournalData;
  layout: LayoutConfig;
  theme: ThemeTokens;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onShowToast: (msg: string) => void;
}

export const ExportView: React.FC<ExportViewProps> = ({
  year,
  onChangeYear,
  journal,
  layout,
  theme,
  onExportJson,
  onImportJson,
  onShowToast,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [range, setRange] = useState<PdfExportOptions['range']>('year');
  const [startDate, setStartDate] = useState(`${year}-01-01`);
  const [endDate, setEndDate] = useState(`${year}-12-31`);
  const [includePoster, setIncludePoster] = useState(true);
  const [includeSummary, setIncludeSummary] = useState(true);
  const [includeJournal, setIncludeJournal] = useState(true);
  const [includeDrawings, setIncludeDrawings] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [exporting, setExporting] = useState(false);

  const stats = useMemo(() => computeYearStats(journal, year), [journal, year]);
  const totalNotes = useMemo(
    () =>
      Object.entries(journal.days).filter(([k, e]) => k.startsWith(`${year}-`) && e.note.trim())
        .length,
    [journal, year]
  );
  const totalDrawings = useMemo(
    () =>
      Object.entries(journal.days).filter(([k, e]) => k.startsWith(`${year}-`) && hasPixels(e))
        .length,
    [journal, year]
  );

  const matchingCount = useMemo(() => {
    return Object.entries(journal.days).filter(([k, e]) => {
      if (isEntryEmpty(e)) return false;
      if (range === 'year') return k.startsWith(`${year}-`);
      if (range === 'last30') {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        return k >= toDateKey(d);
      }
      if (startDate && k < startDate) return false;
      if (endDate && k > endDate) return false;
      return true;
    }).length;
  }, [journal, range, year, startDate, endDate]);

  const handleExportPdf = async () => {
    if (!includePoster && !includeSummary && !includeJournal) {
      onShowToast('Select at least one PDF section');
      return;
    }
    setExporting(true);
    try {
      const bytes = generateDiaryPdf(journal, {
        year,
        range,
        startDate,
        endDate,
        includePoster,
        includeSummary,
        includeJournal,
        includeDrawings,
        includeSymbols,
      });
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const filename = `pixel-diary-${year}.pdf`;
      const file = new File([blob], filename, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ title: `Pixel Diary ${year}`, files: [file] });
          onShowToast('PDF shared');
          return;
        } catch {
          // user cancelled or unsupported — fall through to download
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      onShowToast(`Saved ${filename}`);
    } catch {
      onShowToast('Could not generate PDF');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="pd-stack">
      {/* Header / Year & Range Selector */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="pd-section-title" style={{ marginBottom: 2 }}>
              Export &amp; Print
            </h2>
            <div className="pd-muted-xs">
              Generate an offline A4 PDF poster, summary, or journal book
            </div>
          </div>
          <div className="pd-year-nav">
            <button
              type="button"
              className="pd-btn-sm"
              onClick={() => onChangeYear(year - 1)}
              aria-label="Previous year"
            >
              {year - 1}
            </button>
            <strong className="pd-tabular" style={{ fontSize: 16 }}>
              {year}
            </strong>
            <button
              type="button"
              className="pd-btn-sm"
              onClick={() => onChangeYear(year + 1)}
              aria-label="Next year"
            >
              {year + 1}
            </button>
          </div>
        </div>

        <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
          Journal Date Range
        </div>
        <div className="pd-chip-row" style={{ marginTop: 0 }}>
          {(
            [
              ['year', `Full ${year}`],
              ['last30', 'Last 30 days'],
              ['custom', 'Custom range'],
            ] as [PdfExportOptions['range'], string][]
          ).map(([id, label]) => {
            const active = range === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-chip ${active ? 'is-active' : ''}`}
                style={
                  active
                    ? {
                        background: layout.accentColor,
                        color: getReadableInk(layout.accentColor),
                        borderColor: layout.accentColor,
                      }
                    : undefined
                }
                onClick={() => setRange(id)}
              >
                {label}
              </button>
            );
          })}
        </div>

        {range === 'custom' && (
          <div className="pd-range-inputs">
            <label className="pd-range-field">
              <span className="pd-muted-xs">From</span>
              <input
                type="date"
                className="pd-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </label>
            <label className="pd-range-field">
              <span className="pd-muted-xs">To</span>
              <input
                type="date"
                className="pd-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </label>
          </div>
        )}
      </div>

      {/* Live Mini Poster Preview */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 10 }}>
          <span className="pd-section-title" style={{ marginBottom: 0 }}>
            Preview · {year} Poster
          </span>
          <span className="pd-muted-xs pd-tabular">
            {stats.loggedDays} days · {totalNotes} notes · {totalDrawings} drawings
          </span>
        </div>

        <div className="pd-pdf-preview" style={{ background: '#FAF5EC', color: '#221E28' }}>
          <div className="pd-pdf-preview-title">My {year} in Pixels</div>
          <div className="pd-pdf-preview-grid" aria-hidden="true">
            {Array.from({ length: 12 }, (_, m) => {
              const dim = daysInMonth(year, m);
              return (
                <div key={m} className="pd-pdf-preview-col">
                  {Array.from({ length: 31 }, (_, dIdx) => {
                    if (dIdx + 1 > dim) {
                      return <span key={dIdx} className="pd-pdf-preview-empty" />;
                    }
                    const key = `${year}-${String(m + 1).padStart(2, '0')}-${String(
                      dIdx + 1
                    ).padStart(2, '0')}`;
                    const e = journal.days[key];
                    const bg =
                      e && e.mood !== null ? journal.palette[e.mood] : '#FFFDF8';
                    return (
                      <span
                        key={dIdx}
                        className="pd-pdf-preview-cell"
                        style={{
                          background: bg,
                          borderColor: e && e.mood !== null ? 'transparent' : '#DDD3C3',
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div className="pd-pdf-preview-legend">
            {MOODS.map((m, i) => (
              <span key={m} className="pd-pdf-legend-chip">
                <span
                  className="pd-pdf-legend-dot"
                  style={{
                    background: journal.palette[i],
                    color: getReadableInk(journal.palette[i]),
                  }}
                >
                  {includeSymbols ? MOOD_SYMBOLS[i] : ''}
                </span>
                <span>{m}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Content Toggles */}
      <div className="pd-card">
        <div className="pd-section-title">Included Sections</div>
        <div className="pd-toggle-list">
          {[
            {
              checked: includePoster,
              set: setIncludePoster,
              title: 'Year-in-Pixels Poster',
              desc: 'Single A4 page: 12 months × 31 days',
              Icon: Calendar,
            },
            {
              checked: includeSummary,
              set: setIncludeSummary,
              title: 'Summary & Mood Chart',
              desc: 'Entry counts, best streak, average sleep, mood mix',
              Icon: Sparkles,
            },
            {
              checked: includeJournal,
              set: setIncludeJournal,
              title: `Journal Pages (${matchingCount} entries)`,
              desc: 'Dates, moods, metrics, and notes',
              Icon: FileText,
            },
            {
              checked: includeDrawings,
              set: setIncludeDrawings,
              title: 'Include 16×16 Drawings',
              desc: 'Render pixel artwork beside journal notes',
              Icon: Sparkles,
            },
            {
              checked: includeSymbols,
              set: setIncludeSymbols,
              title: 'Mood Symbols (* + = − ×)',
              desc: 'High-contrast marks for accessibility & grayscale print',
              Icon: Printer,
            },
          ].map(({ checked, set, title, desc, Icon }) => (
            <button
              key={title}
              type="button"
              className={`pd-toggle-row ${checked ? 'is-checked' : ''}`}
              style={{
                background: checked ? theme.pale : theme.cardAlt,
                borderColor: checked ? layout.accentColor : 'transparent',
              }}
              onClick={() => set(!checked)}
              aria-pressed={checked}
            >
              <div className="pd-toggle-icon" style={{ color: checked ? layout.accentColor : theme.muted }}>
                <Icon size={17} />
              </div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div className="pd-order-title">{title}</div>
                <div className="pd-muted-xs">{desc}</div>
              </div>
              <span
                className="pd-switch-track"
                style={{ background: checked ? layout.accentColor : theme.line }}
                aria-hidden="true"
              >
                <span className={`pd-switch-thumb ${checked ? 'is-on' : ''}`} />
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="pd-primary-btn-lg"
          style={{
            background: layout.accentColor,
            color: getReadableInk(layout.accentColor),
            marginTop: 14,
          }}
          onClick={handleExportPdf}
          disabled={exporting}
        >
          <Download size={18} />
          <span>{exporting ? 'Generating PDF…' : `Export pixel-diary-${year}.pdf`}</span>
        </button>

        <div className="pd-privacy-banner" style={{ background: theme.cardAlt, borderColor: theme.line }}>
          <ShieldAlert size={16} color={theme.muted} style={{ flexShrink: 0, marginTop: 1 }} />
          <div className="pd-muted-xs">
            Exported PDF and JSON files are plain and readable by anyone who has them. Non-Latin
            scripts (e.g., Devanagari) may require browser print instead of the built-in PDF font.
          </div>
        </div>
      </div>

      {/* JSON Backup & Restore */}
      <div className="pd-card">
        <div className="pd-section-title">JSON Backup &amp; Restore</div>
        <div className="pd-muted-xs" style={{ marginBottom: 12 }}>
          Browser storage can be cleared by the system. Keep an occasional versioned JSON backup in
          a private folder.
        </div>
        <div className="pd-actions-grid">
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
            <span>Restore JSON</span>
          </button>
        </div>
        <div className="pd-inline-warn" style={{ color: theme.muted }}>
          <AlertTriangle size={13} />
          <span>Restoring validates the JSON schema before replacing any entries.</span>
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
