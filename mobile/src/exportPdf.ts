import { getMoodLabels, JournalData } from './types';
import { computeYearStats, daysInMonth, isEntryEmpty } from './utils';
import { getReadableInk } from './themes';

export interface PdfExportOptions {
  year: number;
  userName?: string;
  range: 'year' | 'last30' | 'custom';
  startDate?: string;
  endDate?: string;
  includePoster: boolean;
  includeSummary: boolean;
  includeJournal: boolean;
  includeSymbols: boolean;
}

const PDF_MARKS = ['*', '+', '=', '-', 'x', '#', '^', 'o', 's', '+', 'v', 'n', 'r', 'd', 'p', '.'] as const;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.5, 0.5, 0.5];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

/** Darken very bright colors (like yellow) so legend label text stays crisp on white paper. */
function getLegendTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#1E1B24';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum > 0.72) {
    // Shift bright colors slightly deeper for clean print legibility
    const factor = 0.62;
    const dr = Math.round(r * factor).toString(16).padStart(2, '0');
    const dg = Math.round(g * factor).toString(16).padStart(2, '0');
    const db = Math.round(b * factor).toString(16).padStart(2, '0');
    return `#${dr}${dg}${db}`;
  }
  return hex;
}

function pdfTextEscape(raw: string): string {
  const normalized = raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2022/g, '*')
    .replace(/[^\x20-\x7E]/g, ' ');
  return normalized.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${line} ${words[i]}`;
      if (next.length > maxChars) {
        out.push(line);
        line = words[i];
      } else {
        line = next;
      }
    }
    out.push(line);
  }
  return out;
}

/**
 * Pure zero-dependency PDF 1.4 builder.
 * Page size: US Letter (8.5" x 11" = 612 x 792 pt) for crisp home printing.
 */
class PdfBuilder {
  private pages: string[] = [];
  private current: string[] = [];
  readonly width = 612; // 8.5 in * 72 pt
  readonly height = 792; // 11 in * 72 pt

  newPage() {
    if (this.current.length > 0) {
      this.pages.push(this.current.join('\n'));
      this.current = [];
    }
  }

  private y(topY: number): number {
    return this.height - topY;
  }

  /** Draw a clean bullet-journal dot grid across the US Letter page. */
  dotGrid(spacing = 20, radius = 0.85, hex = '#CFCBD4') {
    const [r, g, b] = hexToRgb(hex);
    const cmds: string[] = [`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`];
    const startX = 16;
    const startY = 16;
    for (let y = startY; y < this.height - 8; y += spacing) {
      const py = this.height - y;
      for (let x = startX; x < this.width - 8; x += spacing) {
        // Tiny square dot is ultra-fast, tiny file size, and crisp in every PDF renderer
        cmds.push(
          `${(x - radius).toFixed(1)} ${(py - radius).toFixed(1)} ${(radius * 2).toFixed(1)} ${(radius * 2).toFixed(1)} re`
        );
      }
    }
    cmds.push('f');
    this.current.push(cmds.join(' '));
  }

  rect(
    x: number,
    topY: number,
    w: number,
    h: number,
    fillHex?: string,
    strokeHex?: string,
    lw = 0.75
  ) {
    const by = this.height - (topY + h);
    const cmds: string[] = [];
    if (fillHex) {
      const [r, g, b] = hexToRgb(fillHex);
      cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`);
    }
    if (strokeHex) {
      const [r, g, b] = hexToRgb(strokeHex);
      cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${lw.toFixed(2)} w`);
    }
    cmds.push(`${x.toFixed(2)} ${by.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fillHex && strokeHex) cmds.push('B');
    else if (fillHex) cmds.push('f');
    else if (strokeHex) cmds.push('S');
    this.current.push(cmds.join(' '));
  }

  line(x1: number, topY1: number, x2: number, topY2: number, hex = '#1E1B24', lw = 1) {
    const [r, g, b] = hexToRgb(hex);
    this.current.push(
      `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${lw.toFixed(2)} w ${x1.toFixed(2)} ${this.y(topY1).toFixed(2)} m ${x2.toFixed(2)} ${this.y(topY2).toFixed(2)} l S`
    );
  }

  text(
    str: string,
    x: number,
    topY: number,
    size: number,
    hex = '#1E1B24',
    font: 'regular' | 'bold' | 'script' | 'spaced' = 'regular',
    align: 'left' | 'center' | 'right' = 'left',
    boxWidth = 0
  ) {
    const [r, g, b] = hexToRgb(hex);
    const safe = pdfTextEscape(str);
    const charFactor = font === 'bold' || font === 'spaced' ? 0.56 : font === 'script' ? 0.48 : 0.5;
    const tc = font === 'spaced' ? 1.6 : 0;
    const estWidth = str.length * size * charFactor + Math.max(0, str.length - 1) * tc;
    let drawX = x;
    if (align === 'center' && boxWidth > 0) drawX = x + (boxWidth - estWidth) / 2;
    else if (align === 'right' && boxWidth > 0) drawX = x + boxWidth - estWidth;
    const baselineY = this.y(topY + size * 0.78);
    const fontKey = font === 'bold' || font === 'spaced' ? '/F2' : font === 'script' ? '/F3' : '/F1';
    const tcCmd = tc > 0 ? `${tc.toFixed(2)} Tc ` : '0 Tc ';
    this.current.push(
      `BT ${fontKey} ${size.toFixed(1)} Tf ${tcCmd}${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${drawX.toFixed(2)} ${baselineY.toFixed(2)} Tm (${safe}) Tj ET`
    );
  }

  build(): Uint8Array {
    if (this.current.length > 0) {
      this.pages.push(this.current.join('\n'));
      this.current = [];
    }
    if (this.pages.length === 0) this.pages.push('');

    const objects: string[] = [];
    const addObj = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj('');
    const pagesId = addObj('');
    const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    const fontScriptId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-BoldItalic >>');

    const pageIds: number[] = [];
    for (const stream of this.pages) {
      const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.width} ${this.height}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R /F3 ${fontScriptId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
}

export function generateDiaryPdf(journal: JournalData, opts: PdfExportOptions): Uint8Array {
  const doc = new PdfBuilder();
  const stats = computeYearStats(journal, opts.year);
  const moodLabels = getMoodLabels(journal);
  const monthLetters = 'JFMAMJJASOND'.split('');

  let hasAnyPage = false;
  const ensurePage = () => {
    if (hasAnyPage) doc.newPage();
    hasAnyPage = true;
  };

  // Page 1: Bullet-Journal US Letter "Year in Pixels" Poster
  if (opts.includePoster) {
    ensurePage();
    doc.rect(0, 0, doc.width, doc.height, '#FFFFFF');
    doc.dotGrid(20, 0.85, '#CFCBD4');

    // Centered Display Heading
    const heading = opts.userName?.trim()
      ? `${opts.userName.trim()}'s Year in Pixels`
      : 'Year in Pixels';
    const titleSize = heading.length > 18 ? 38 : 46;
    doc.text(heading, 0, 32, titleSize, '#1E1B24', 'script', 'center', doc.width);

    // Left column: 12 x 31 crisp square pixel grid
    const cell = 19.5; // square pixels (234pt wide x 604.5pt tall)
    const gridX = 88;
    const gridY = 128;

    // Month letters across top: J F M A M J J A S O N D
    for (let m = 0; m < 12; m++) {
      doc.text(
        monthLetters[m],
        gridX + m * cell,
        gridY - 17,
        10.5,
        '#1E1B24',
        'bold',
        'center',
        cell
      );
    }

    // Day numbers 1..31 down left + 12x31 square grid
    for (let day = 1; day <= 31; day++) {
      const ry = gridY + (day - 1) * cell;
      doc.text(String(day), gridX - 24, ry + 5.5, 8.5, '#1E1B24', 'regular', 'right', 18);

      for (let m = 0; m < 12; m++) {
        const cx = gridX + m * cell;
        const dim = daysInMonth(opts.year, m);
        if (day > dim) {
          // Subtle light gray block for non-existent dates (e.g. Feb 30, Apr 31)
          doc.rect(cx, ry, cell, cell, '#F1EFEF', '#D8D4DC', 0.45);
          continue;
        }
        const key = `${opts.year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const e = journal.days[key];
        const hasMood = e && e.mood !== null && e.mood >= 0 && e.mood < journal.palette.length;
        const fill = hasMood ? journal.palette[e.mood!] : '#FFFFFF';
        doc.rect(cx, ry, cell, cell, fill, '#1E1B24', 0.75);
        if (hasMood && opts.includeSymbols) {
          doc.text(
            PDF_MARKS[e.mood! % PDF_MARKS.length],
            cx,
            ry + 5,
            9.5,
            getReadableInk(fill),
            'bold',
            'center',
            cell
          );
        }
      }
    }

    // Outer crisp black frame around the 12x31 grid
    doc.rect(gridX, gridY, cell * 12, cell * 31, undefined, '#1E1B24', 1.1);

    // Right column: Vertical bullet-journal legend with colored labels & underlines
    const legendX = 374;
    const lineEndX = 534;

    const legendItems: { label: string; color: string; symbol: string; isEmpty?: boolean }[] = [
      { label: 'UNLOGGED', color: '#FFFFFF', symbol: '', isEmpty: true },
      ...moodLabels.map((m, i) => ({
        label: m.toUpperCase(),
        color: journal.palette[i],
        symbol: PDF_MARKS[i % PDF_MARKS.length],
      })),
    ];
    // Auto-scale vertical legend spacing cleanly if user added many keys (e.g. 8–16 keys)
    const rowStep = Math.min(42, Math.max(22, Math.floor(420 / legendItems.length)));
    const legendY = Math.max(150, 236 - Math.max(0, legendItems.length - 6) * 8);
    const swatch = rowStep < 30 ? 15 : 20;
    const labelFontSize = rowStep < 30 ? 10.5 : 13;

    legendItems.forEach((item, idx) => {
      const iy = legendY + idx * rowStep;
      doc.rect(legendX, iy, swatch, swatch, item.color, '#1E1B24', 0.9);
      if (opts.includeSymbols && item.symbol) {
        doc.text(
          item.symbol,
          legendX,
          iy + (swatch > 16 ? 4.5 : 2.5),
          swatch > 16 ? 10.5 : 8.5,
          getReadableInk(item.color),
          'bold',
          'center',
          swatch
        );
      }
      const labelColor = item.isEmpty ? '#1E1B24' : getLegendTextColor(item.color);
      doc.text(item.label, legendX + swatch + 14, iy + (swatch > 16 ? 3 : 1.5), labelFontSize, labelColor, 'spaced', 'left');
      doc.line(legendX + swatch + 14, iy + swatch + 1, lineEndX, iy + swatch + 1, '#1E1B24', 1);
    });

    // Bottom-right "YEAR:" boxed badge (matching reference format)
    const yearBoxW = 104;
    const yearBoxH = 38;
    const yearBoxX = 402;
    const yearBoxY = 694;
    doc.text('YEAR:', yearBoxX, yearBoxY - 22, 13.5, '#1E1B24', 'spaced', 'center', yearBoxW);
    doc.rect(yearBoxX, yearBoxY, yearBoxW, yearBoxH, '#FFFFFF', '#1E1B24', 1.25);
    doc.text(String(opts.year), yearBoxX, yearBoxY + 9, 18, '#B84A39', 'spaced', 'center', yearBoxW);

    // Tiny discreet footer
    doc.text(
      `Pixel Diary  *  ${stats.loggedDays}/${stats.totalDays} days logged`,
      0,
      doc.height - 26,
      7.5,
      '#8D8794',
      'regular',
      'center',
      doc.width
    );
  }

  // Optional Page 2: Summary & Mood Distribution (matching dot-grid US Letter style)
  if (opts.includeSummary) {
    ensurePage();
    doc.rect(0, 0, doc.width, doc.height, '#FFFFFF');
    doc.dotGrid(20, 0.85, '#CFCBD4');
    doc.text(`${opts.year} Summary`, 0, 44, 34, '#1E1B24', 'script', 'center', doc.width);

    const kpis: [string, string][] = [
      ['DAYS LOGGED', `${stats.loggedDays} / ${stats.totalDays}`],
      ['BEST STREAK', `${stats.bestStreak} days`],
      ['AVG SLEEP', stats.avgSleep],
      ['TOP MOOD', stats.topMood],
    ];
    const cardW = (doc.width - 112 - 16) / 2;
    kpis.forEach(([label, val], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 56 + col * (cardW + 16);
      const y = 114 + row * 82;
      doc.rect(x, y, cardW, 66, '#FFFFFF', '#1E1B24', 1);
      doc.text(label, x + 16, y + 14, 9, '#6C6673', 'spaced');
      doc.text(val, x + 16, y + 34, 18, '#1E1B24', 'bold');
    });

    const chartY = 304;
    doc.text('MOOD BREAKDOWN', 56, chartY, 12, '#1E1B24', 'spaced');
    const totalMood = stats.moodCounts.reduce((a, b) => a + b, 0);
    const maxBarW = doc.width - 260;
    for (let i = 0; i < moodLabels.length; i++) {
      const ry = chartY + 34 + i * Math.min(38, Math.max(24, Math.floor(380 / moodLabels.length)));
      const count = stats.moodCounts[i] ?? 0;
      const pct = totalMood > 0 ? Math.round((count / totalMood) * 100) : 0;
      const barW = totalMood > 0 ? Math.max(2, (count / totalMood) * maxBarW) : 0;
      doc.rect(56, ry, 18, 18, journal.palette[i], '#1E1B24', 0.8);
      if (opts.includeSymbols) {
        doc.text(PDF_MARKS[i % PDF_MARKS.length], 56, ry + 4, 9.5, getReadableInk(journal.palette[i]), 'bold', 'center', 18);
      }
      doc.text(moodLabels[i].toUpperCase(), 82, ry + 4, 10, getLegendTextColor(journal.palette[i]), 'bold');
      doc.rect(164, ry, maxBarW, 18, '#FFFFFF', '#1E1B24', 0.6);
      if (barW > 0) doc.rect(164, ry, barW, 18, journal.palette[i]);
      doc.text(`${count} (${pct}%)`, 174 + maxBarW, ry + 4, 9.5, '#1E1B24', 'regular');
    }
  }

  // Optional Journal Pages (matching dot-grid US Letter style)
  if (opts.includeJournal) {
    const entries = Object.entries(journal.days)
      .filter(([k, e]) => {
        if (isEntryEmpty(e)) return false;
        if (opts.range === 'year') return k.startsWith(`${opts.year}-`);
        if (opts.range === 'last30') {
          const d = new Date();
          d.setDate(d.getDate() - 30);
          const cutoff = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          return k >= cutoff;
        }
        if (opts.startDate && k < opts.startDate) return false;
        if (opts.endDate && k > opts.endDate) return false;
        return true;
      })
      .sort(([a], [b]) => a.localeCompare(b));

    ensurePage();
    doc.rect(0, 0, doc.width, doc.height, '#FFFFFF');
    doc.dotGrid(20, 0.85, '#CFCBD4');
    doc.text('Journal Entries', 0, 38, 30, '#1E1B24', 'script', 'center', doc.width);
    let cy = 94;

    if (entries.length === 0) {
      doc.text('No logged entries match the selected range.', 56, cy, 11, '#6C6673', 'regular');
    } else {
      for (const [dateKey, entry] of entries) {
        const noteLines = entry.note.trim() ? wrapText(entry.note.trim(), 84) : [];
        const cardH = Math.max(48, 42 + noteLines.length * 13);

        if (cy + cardH > doc.height - 48) {
          doc.newPage();
          doc.rect(0, 0, doc.width, doc.height, '#FFFFFF');
          doc.dotGrid(20, 0.85, '#CFCBD4');
          cy = 48;
        }

        doc.rect(56, cy, doc.width - 112, cardH, '#FFFFFF', '#1E1B24', 0.75);
        const swatchHex = entry.mood !== null ? journal.palette[entry.mood] ?? '#FFFFFF' : '#FFFFFF';
        doc.rect(66, cy + 12, 14, 14, swatchHex, '#1E1B24', 0.75);
        const moodPart =
          entry.mood !== null && moodLabels[entry.mood]
            ? `${PDF_MARKS[entry.mood % PDF_MARKS.length]} ${moodLabels[entry.mood]}`
            : 'Unrated';
        const extras: string[] = [];
        if (entry.sleep !== null) extras.push(`Sleep ${(entry.sleep / 2).toFixed(1)}h`);
        if (entry.energy !== null) extras.push(`Energy ${entry.energy}/5`);
        if (entry.productivity !== null) extras.push(`Focus ${entry.productivity}/5`);
        const habitCount = Math.max(1, journal.labels.length);
        const habitsDone = entry.habits.slice(0, habitCount).filter(Boolean).length;
        if (habitsDone > 0) extras.push(`Habits ${habitsDone}/${habitCount}`);

        doc.text(`${dateKey}   ${moodPart}`, 88, cy + 12, 11, '#1E1B24', 'bold');
        if (extras.length > 0) {
          doc.text(extras.join('  |  '), 88, cy + 26, 8.5, '#6C6673', 'regular');
        }
        const noteStartY = extras.length > 0 ? cy + 40 : cy + 28;
        noteLines.forEach((ln, idx) => {
          doc.text(ln, 88, noteStartY + idx * 12.5, 9.5, '#1E1B24', 'regular');
        });
        cy += cardH + 10;
      }
    }
  }

  return doc.build();
}
