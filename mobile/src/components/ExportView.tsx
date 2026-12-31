import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Download,
  FileText,
  Printer,
  Share2,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react';
import { getMoodLabels, getMoodSymbol, JournalData, LayoutConfig } from '../types';
import { computeYearStats, daysInMonth, isEntryEmpty, toDateKey } from '../utils';
import { generateDiaryPdf, PdfExportOptions } from '../exportPdf';
import { getReadableInk, ThemeTokens } from '../themes';

interface ExportViewProps {
  year: number;
  onChangeYear: (y: number) => void;
  journal: JournalData;
  layout: LayoutConfig;
  theme: ThemeTokens;
  isNative?: boolean;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onShowToast: (msg: string) => void;
}

function getLabelInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#1E1B24';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum > 0.72) {
    const f = 0.62;
    return `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`;
  }
  return hex;
}

export const ExportView: React.FC<ExportViewProps> = ({
  year,
  onChangeYear,
  journal,
  layout,
  theme,
  isNative = false,
  canInstallPwa = false,
  onInstallPwa,
  onExportJson,
  onImportJson,
  onShowToast,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [range, setRange] = useState<PdfExportOptions['range']>('year');
  const [startDate, setStartDate] = useState(`${year}-01-01`);
  const [endDate, setEndDate] = useState(`${year}-12-31`);
  const [includePoster, setIncludePoster] = useState(true);
  const [includeSummary, setIncludeSummary] = useState(false);
  const [includeJournal, setIncludeJournal] = useState(false);
  const [includeSymbols, setIncludeSymbols] = useState(false);
  const [exporting, setExporting] = useState(false);

  const stats = useMemo(() => computeYearStats(journal, year), [journal, year]);
  const moodLabels = getMoodLabels(journal);
  const monthLetters = 'JFMAMJJASOND'.split('');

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

  const buildPdfBlob = () => {
    const bytes = generateDiaryPdf(journal, {
      year,
      userName: layout.userName,
      range,
      startDate,
      endDate,
      includePoster,
      includeSummary,
      includeJournal,
      includeSymbols,
    });
    const filename = `year-in-pixels-${year}.pdf`;
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    return { blob, filename };
  };

  /** Direct file download that works smoothly on both phones and laptops. */
  const handleDirectDownload = () => {
    if (!includePoster && !includeSummary && !includeJournal) {
      onShowToast('Pick at least one page to download');
      return;
    }
    setExporting(true);
    try {
      const { blob, filename } = buildPdfBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      // Delay revoke so mobile browsers finish saving the file
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      onShowToast(`Downloaded ${filename}`);
    } catch {
      onShowToast('Could not download PDF');
    } finally {
      setExporting(false);
    }
  };

  /** Native share sheet for sending straight to Files, Drive, or Print on phones. */
  const handleSharePdf = async () => {
    if (!includePoster && !includeSummary && !includeJournal) {
      onShowToast('Pick at least one page to share');
      return;
    }
    try {
      const { blob, filename } = buildPdfBlob();
      const file = new File([blob], filename, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: `Year in Pixels ${year}`, files: [file] });
        onShowToast('PDF shared');
      } else {
        handleDirectDownload();
      }
    } catch {
      // user cancelled share sheet
    }
  };

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.canShare === 'function';

  const posterHeading = layout.userName.trim()
    ? `${layout.userName.trim()}’s Year in Pixels`
    : 'Year in Pixels';

  return (
    <div className="pd-stack">
      {/* Header / Year Picker */}
      <div className="pd-card">
        <div className="pd-row-between">
          <div>
            <h2 className="pd-section-title" style={{ marginBottom: 2 }}>
              Printable PDF Poster
            </h2>
            <div className="pd-muted-xs">
              US Letter (8.5&quot; × 11&quot;) dot-grid sheet · downloads directly to your phone or laptop
            </div>
          </div>
          <div className="pd-year-nav">
            <button type="button" className="pd-btn-sm" onClick={() => onChangeYear(year - 1)}>
              {year - 1}
            </button>
            <strong className="pd-tabular" style={{ fontSize: 16 }}>
              {year}
            </strong>
            <button type="button" className="pd-btn-sm" onClick={() => onChangeYear(year + 1)}>
              {year + 1}
            </button>
          </div>
        </div>
      </div>

      {/* Live Bullet-Journal Dot-Grid Poster Preview */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 10 }}>
          <span className="pd-section-title" style={{ marginBottom: 0 }}>
            Preview
          </span>
          <span className="pd-muted-xs pd-tabular">
            {stats.loggedDays} / {stats.totalDays} days logged
          </span>
        </div>

        <div className="pd-bujo-sheet" aria-label={`Printable Year in Pixels preview for ${year}`}>
          <div className="pd-bujo-title">{posterHeading}</div>

          <div className="pd-bujo-body">
            {/* Left: 12 x 31 crisp square grid */}
            <div className="pd-bujo-grid-wrap">
              <div className="pd-bujo-month-row">
                <span className="pd-bujo-day-spacer" />
                {monthLetters.map((letter, idx) => (
                  <span key={idx} className="pd-bujo-month-lbl">
                    {letter}
                  </span>
                ))}
              </div>

              <div className="pd-bujo-grid-rows">
                {Array.from({ length: 31 }, (_, dIdx) => {
                  const day = dIdx + 1;
                  return (
                    <div key={day} className="pd-bujo-row">
                      <span className="pd-bujo-day-lbl pd-tabular">{day}</span>
                      {Array.from({ length: 12 }, (_, mIdx) => {
                        const dim = daysInMonth(year, mIdx);
                        if (day > dim) {
                          return <span key={mIdx} className="pd-bujo-cell is-invalid" />;
                        }
                        const key = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const e = journal.days[key];
                        const hasMood = e && e.mood !== null && e.mood >= 0 && e.mood < journal.palette.length;
                        const bg = hasMood ? journal.palette[e.mood!] : '#FFFFFF';
                        return (
                          <span
                            key={mIdx}
                            className="pd-bujo-cell"
                            style={{
                              background: bg,
                              color: hasMood ? getReadableInk(bg) : undefined,
                            }}
                          >
                            {hasMood && includeSymbols ? getMoodSymbol(e.mood!) : ''}
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Vertical underlined mood key + boxed YEAR */}
            <div className="pd-bujo-side">
              <div className="pd-bujo-legend">
                <div className="pd-bujo-legend-item">
                  <span className="pd-bujo-swatch" style={{ background: '#FFFFFF' }} />
                  <span className="pd-bujo-legend-text" style={{ color: '#1E1B24' }}>
                    UNLOGGED
                  </span>
                </div>
                {moodLabels.map((m, i) => (
                  <div key={i} className="pd-bujo-legend-item">
                    <span
                      className="pd-bujo-swatch"
                      style={{
                        background: journal.palette[i],
                        color: getReadableInk(journal.palette[i]),
                      }}
                    >
                      {includeSymbols ? getMoodSymbol(i) : ''}
                    </span>
                    <span
                      className="pd-bujo-legend-text"
                      style={{ color: getLabelInk(journal.palette[i]) }}
                    >
                      {m.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pd-bujo-year-box-wrap">
                <div className="pd-bujo-year-lbl">YEAR:</div>
                <div className="pd-bujo-year-box pd-tabular">{year}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Direct Download & Share Actions */}
        <div className="pd-export-cta-row">
          <button
            type="button"
            className="pd-primary-btn-lg"
            style={{
              background: layout.accentColor,
              color: getReadableInk(layout.accentColor),
            }}
            onClick={handleDirectDownload}
            disabled={exporting}
          >
            <Download size={18} />
            <span>{exporting ? 'Preparing PDF…' : `Download PDF`}</span>
          </button>

          {canNativeShare && (
            <button
              type="button"
              className="pd-share-btn-lg"
              onClick={handleSharePdf}
              aria-label="Share or save PDF to Files"
            >
              <Share2 size={17} />
              <span>Share</span>
            </button>
          )}
        </div>
      </div>

      {/* Extra Page Options */}
      <div className="pd-card">
        <div className="pd-section-title">PDF Options</div>
        <div className="pd-toggle-list">
          {[
            {
              checked: includePoster,
              set: setIncludePoster,
              title: 'Year in Pixels Poster (Page 1)',
              desc: 'US Letter dot-grid sheet matching the preview above',
              Icon: Calendar,
            },
            {
              checked: includeSymbols,
              set: setIncludeSymbols,
              title: 'Include mood symbols (* + = − ×)',
              desc: 'Helpful for black-and-white printing & accessibility',
              Icon: Printer,
            },
            {
              checked: includeSummary,
              set: setIncludeSummary,
              title: 'Add Summary & Mood Chart',
              desc: 'Optional page with streak, average sleep, and mood breakdown',
              Icon: Sparkles,
            },
            {
              checked: includeJournal,
              set: setIncludeJournal,
              title: `Add Journal Notes (${matchingCount} entries)`,
              desc: 'Optional pages with your daily written notes',
              Icon: FileText,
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

        {includeJournal && (
          <div style={{ marginTop: 12 }}>
            <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
              Journal date range
            </div>
            <div className="pd-chip-row" style={{ marginTop: 0 }}>
              {(
                [
                  ['year', `Full ${year}`],
                  ['last30', 'Last 30 days'],
                  ['custom', 'Custom range'],
                ] as [PdfExportOptions['range'], string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="pd-chip"
                  style={
                    range === id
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
              ))}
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
        )}

        <div className="pd-privacy-banner" style={{ background: theme.cardAlt, borderColor: theme.line }}>
          <ShieldAlert size={16} color={theme.muted} style={{ flexShrink: 0, marginTop: 1 }} />
          <div className="pd-muted-xs">
            PDFs and JSON backups are saved directly to your device with no password. Keep them somewhere private.
          </div>
        </div>
      </div>

      {/* Get the Mobile App (shown on web only, hidden inside native APK) */}
      {!isNative && (
        <div className="pd-card">
          <div className="pd-section-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Smartphone size={17} color={layout.accentColor} />
            <span>Download the App</span>
          </div>
          <div className="pd-muted-xs" style={{ marginBottom: 12 }}>
            Use Pixel Diary offline on your home screen, or install the Android APK for live home-screen widgets.
          </div>
          <div className="pd-actions-grid">
            <a
              href="./download/PixelDiary.apk"
              download="PixelDiary.apk"
              className="pd-action-btn"
              style={{
                textDecoration: 'none',
                background: theme.pale,
                color: layout.accentColor,
                borderColor: layout.accentColor,
              }}
            >
              <Download size={16} />
              <span>Android APK</span>
            </a>
            <button
              type="button"
              className="pd-action-btn"
              onClick={onInstallPwa}
            >
              <Smartphone size={16} />
              <span>{canInstallPwa ? 'Install Web App' : 'Add to Home'}</span>
            </button>
          </div>
          <div className="pd-inline-warn" style={{ color: theme.muted }}>
            <a
              href="./download/"
              style={{ color: layout.accentColor, fontWeight: 700, textDecoration: 'none' }}
            >
              Open Android download &amp; install guide →
            </a>
          </div>
        </div>
      )}

      {/* JSON Backup & Restore */}
      <div className="pd-card">
        <div className="pd-section-title">Backup &amp; Restore</div>
        <div className="pd-muted-xs" style={{ marginBottom: 12 }}>
          Save a JSON copy of your diary so you never lose entries if browser storage is cleared.
        </div>
        <div className="pd-actions-grid">
          <button type="button" className="pd-action-btn" onClick={onExportJson}>
            <Download size={16} />
            <span>Download backup</span>
          </button>
          <button type="button" className="pd-action-btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} />
            <span>Restore backup</span>
          </button>
        </div>
        <div className="pd-inline-warn" style={{ color: theme.muted }}>
          <AlertTriangle size={13} />
          <span>Files are checked before restoring.</span>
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
