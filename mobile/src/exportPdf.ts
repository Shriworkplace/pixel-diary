import { getPixelDrawPalette, JournalData, MOODS, PIXEL_GRID_SIZE } from './types';
import { computeYearStats, daysInMonth, hasPixels, isEntryEmpty } from './utils';
import { getReadableInk } from './themes';

export interface PdfExportOptions {
  year: number;
  range: 'year' | 'last30' | 'custom';
  startDate?: string;
  endDate?: string;
  includePoster: boolean;
  includeSummary: boolean;
  includeJournal: boolean;
  includeDrawings: boolean;
  includeSymbols: boolean;
}

const PDF_MARKS = ['*', '+', '=', '-', 'x'] as const;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.5, 0.5, 0.5];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function pdfTextEscape(raw: string): string {
  // Built-in Helvetica covers ASCII / basic printable Latin cleanly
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

class PdfBuilder {
  private pages: string[] = [];
  private current: string[] = [];
  readonly width = 595.28; // A4 pt
  readonly height = 841.89; // A4 pt

  newPage() {
    if (this.current.length > 0) {
      this.pages.push(this.current.join('\n'));
      this.current = [];
    }
  }

  private y(topY: number): number {
    return this.height - topY;
  }

  rect(x: number, topY: number, w: number, h: number, fillHex?: string, strokeHex?: string, lw = 0.5) {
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

  text(
    str: string,
    x: number,
    topY: number,
    size: number,
    hex = '#221E28',
    bold = false,
    align: 'left' | 'center' | 'right' = 'left',
    boxWidth = 0
  ) {
    const [r, g, b] = hexToRgb(hex);
    const safe = pdfTextEscape(str);
    const estWidth = str.length * size * (bold ? 0.56 : 0.5);
    let drawX = x;
    if (align === 'center' && boxWidth > 0) drawX = x + (boxWidth - estWidth) / 2;
    else if (align === 'right' && boxWidth > 0) drawX = x + boxWidth - estWidth;
    const baselineY = this.y(topY + size * 0.8);
    const font = bold ? '/F2' : '/F1';
    this.current.push(
      `BT ${font} ${size.toFixed(1)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${drawX.toFixed(2)} ${baselineY.toFixed(2)} Tm (${safe}) Tj ET`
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
      return objects.length; // 1-indexed
    };

    const catalogId = addObj(''); // placeholder
    const pagesId = addObj(''); // placeholder
    const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

    const pageIds: number[] = [];
    for (const stream of this.pages) {
      const contentId = addObj(
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
      );
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.width.toFixed(2)} ${this.height.toFixed(2)}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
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
  const drawPalette = getPixelDrawPalette(journal.palette);
  const monthLetters = 'JFMAMJJASOND'.split('');

  let hasAnyPage = false;
  const ensurePage = () => {
    if (hasAnyPage) doc.newPage();
    hasAnyPage = true;
  };

  // Page 1: Year-in-Pixels Poster
  if (opts.includePoster) {
    ensurePage();
    doc.rect(0, 0, doc.width, doc.height, '#FAF5EC');
    doc.text(`My ${opts.year} in Pixels`, 0, 38, 22, '#221E28', true, 'center', doc.width);
    doc.text(
      `Pixel Diary  *  ${stats.loggedDays}/${stats.totalDays} days logged  *  Best streak: ${stats.bestStreak}d`,
      0,
      66,
      10,
      '#5D5663',
      false,
      'center',
      doc.width
    );

    const gridW = 12 * 36 + 24;
    const startX = (doc.width - gridW) / 2;
    const startY = 98;
    const cellW = 34;
    const cellH = 19;
    const gap = 2;

    // Month column headers
    for (let m = 0; m < 12; m++) {
      doc.text(
        monthLetters[m],
        startX + 24 + m * (cellW + gap),
        startY - 14,
        9.5,
        '#221E28',
        true,
        'center',
        cellW
      );
    }

    for (let day = 1; day <= 31; day++) {
      const ry = startY + (day - 1) * (cellH + gap);
      doc.text(String(day), startX, ry + 5, 8, '#5D5663', false, 'right', 18);
      for (let m = 0; m < 12; m++) {
        const cx = startX + 24 + m * (cellW + gap);
        const dim = daysInMonth(opts.year, m);
        if (day > dim) continue;
        const key = `${opts.year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const e = journal.days[key];
        const hasMood = e && e.mood !== null && e.mood >= 0 && e.mood < 5;
        const fill = hasMood ? journal.palette[e.mood!] : '#FFFDF8';
        doc.rect(cx, ry, cellW, cellH, fill, '#DDD3C3', 0.5);
        if (hasMood && opts.includeSymbols) {
          const ink = getReadableInk(fill);
          doc.text(PDF_MARKS[e.mood!], cx, ry + 4.5, 9, ink, true, 'center', cellW);
        } else if (e && !isEntryEmpty(e)) {
          doc.rect(cx + cellW / 2 - 2, ry + cellH / 2 - 2, 4, 4, '#5D5663');
        }
      }
    }

    // Legend row
    const ly = startY + 31 * (cellH + gap) + 18;
    const itemW = 86;
    const lx0 = (doc.width - itemW * 5) / 2;
    for (let i = 0; i < 5; i++) {
      const ix = lx0 + i * itemW;
      const hex = journal.palette[i];
      doc.rect(ix, ly, 16, 16, hex, '#DDD3C3', 0.5);
      if (opts.includeSymbols) {
        doc.text(PDF_MARKS[i], ix, ly + 3.5, 9, getReadableInk(hex), true, 'center', 16);
      }
      doc.text(MOODS[i], ix + 22, ly + 3.5, 10, '#221E28', false);
    }

    doc.text(
      'Generated offline by Pixel Diary. Exported PDFs are unencrypted.',
      0,
      doc.height - 32,
      8,
      '#5D5663',
      false,
      'center',
      doc.width
    );
  }

  // Summary Page
  if (opts.includeSummary) {
    ensurePage();
    doc.rect(0, 0, doc.width, doc.height, '#FAF5EC');
    doc.text(`${opts.year} Summary`, 44, 48, 22, '#221E28', true);
    doc.text('Mood distribution and yearly highlights', 44, 76, 11, '#5D5663', false);

    const kpis: [string, string][] = [
      ['Days logged', `${stats.loggedDays} / ${stats.totalDays}`],
      ['Best streak', `${stats.bestStreak} days`],
      ['Avg sleep', stats.avgSleep],
      ['Top mood', stats.topMood],
      ['Pixel drawings', `${stats.drawingsCount}`],
    ];
    const cardW = (doc.width - 88 - 16) / 3;
    kpis.forEach(([label, val], idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 44 + col * (cardW + 8);
      const y = 110 + row * 72;
      doc.rect(x, y, cardW, 60, '#FFFDF8', '#E4DACB', 0.75);
      doc.text(label, x + 14, y + 14, 9, '#5D5663', false);
      doc.text(val, x + 14, y + 32, 16, '#221E28', true);
    });

    // Mood bar chart
    const chartY = 278;
    doc.text('Mood Distribution', 44, chartY, 14, '#221E28', true);
    const totalMood = stats.moodCounts.reduce((a, b) => a + b, 0);
    const maxBarW = doc.width - 200;
    for (let i = 0; i < 5; i++) {
      const ry = chartY + 30 + i * 32;
      const count = stats.moodCounts[i];
      const pct = totalMood > 0 ? Math.round((count / totalMood) * 100) : 0;
      const barW = totalMood > 0 ? Math.max(2, (count / totalMood) * maxBarW) : 2;
      doc.text(`${PDF_MARKS[i]} ${MOODS[i]}`, 44, ry + 4, 10.5, '#221E28', true);
      doc.rect(124, ry, maxBarW, 18, '#EDE4D6');
      if (count > 0) doc.rect(124, ry, barW, 18, journal.palette[i]);
      doc.text(`${count} (${pct}%)`, 132 + maxBarW, ry + 4, 9.5, '#5D5663', false);
    }

    doc.text(
      'Generated offline by Pixel Diary. Note: non-Latin scripts require system print.',
      44,
      doc.height - 32,
      8,
      '#5D5663',
      false
    );
  }

  // Journal Entries Pages
  if (opts.includeJournal) {
    let entries = Object.entries(journal.days)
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
    doc.rect(0, 0, doc.width, doc.height, '#FAF5EC');
    doc.text(`Journal Entries (${entries.length})`, 44, 42, 18, '#221E28', true);
    let cy = 78;

    if (entries.length === 0) {
      doc.text('No logged entries match the selected range.', 44, cy, 11, '#5D5663', false);
    } else {
      for (const [dateKey, entry] of entries) {
        const noteLines = entry.note.trim() ? wrapText(entry.note.trim(), 76) : [];
        const hasArt = opts.includeDrawings && hasPixels(entry);
        const cardH = Math.max(hasArt ? 76 : 44, 40 + noteLines.length * 13);

        if (cy + cardH > doc.height - 48) {
          doc.newPage();
          doc.rect(0, 0, doc.width, doc.height, '#FAF5EC');
          cy = 44;
        }

        doc.rect(44, cy, doc.width - 88, cardH, '#FFFDF8', '#E4DACB', 0.6);

        const textX = hasArt ? 116 : 56;
        if (hasArt && entry.pixels) {
          const artX = 54;
          const artY = cy + 10;
          const pSize = 3.2;
          doc.rect(artX - 1, artY - 1, PIXEL_GRID_SIZE * pSize + 2, PIXEL_GRID_SIZE * pSize + 2, '#FAF5EC', '#E4DACB', 0.4);
          for (let i = 0; i < Math.min(256, entry.pixels.length); i++) {
            const val = entry.pixels[i];
            if (!val || val <= 0 || val >= drawPalette.length) continue;
            const px = artX + (i % PIXEL_GRID_SIZE) * pSize;
            const py = artY + Math.floor(i / PIXEL_GRID_SIZE) * pSize;
            doc.rect(px, py, pSize, pSize, drawPalette[val]);
          }
        }

        const moodPart =
          entry.mood !== null ? `${PDF_MARKS[entry.mood]} ${MOODS[entry.mood]}` : 'Unrated';
        const extras: string[] = [];
        if (entry.sleep !== null) extras.push(`Sleep ${(entry.sleep / 2).toFixed(1)}h`);
        if (entry.energy !== null) extras.push(`E:${entry.energy}/5`);
        if (entry.productivity !== null) extras.push(`P:${entry.productivity}/5`);
        const habitsDone = entry.habits.filter(Boolean).length;
        if (habitsDone > 0) extras.push(`Habits ${habitsDone}/3`);

        doc.text(`${dateKey}  *  ${moodPart}`, textX, cy + 12, 11, '#221E28', true);
        if (extras.length > 0) {
          doc.text(extras.join('  |  '), textX, cy + 26, 8.5, '#5D5663', false);
        }

        const noteStartY = extras.length > 0 ? cy + 40 : cy + 28;
        noteLines.forEach((ln, idx) => {
          doc.text(ln, textX, noteStartY + idx * 12.5, 9.5, '#221E28', false);
        });

        cy += cardH + 10;
      }
    }
  }

  return doc.build();
}
