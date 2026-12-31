# Pixel Diary: Product Architecture and Implementation Guide

A free, private, offline-first diary where each day becomes a coloured pixel.

---

## 1. Product definition

**Core loop (under 10 seconds):** open, tap a mood, optionally draw or write, done. The year grid fills and the streak grows.

| Feature | MVP | Later |
|---|:---:|:---:|
| Daily mood (5 levels) | ✅ | Custom palettes |
| Note and 16×16 pixel drawing | ✅ | Photos, tags |
| Year-in-pixels and month views | ✅ | Insights |
| Streak and home screen widgets | ✅ | Lock screen variants |
| PDF export, JSON backup/restore | ✅ | Themed PDFs |
| Reminders | ✅ | Smart timing |
| Cloud sync | | Optional, end-to-end encrypted |

**Principles:** no account, no ads, no paywall, no tracking. Data stays on the device unless the user exports it.

---

## 2. Technology choices

| Layer | Choice | Reason |
|---|---|---|
| App (iOS, Android, web) | Flutter | One codebase, precise grid rendering |
| State | Riverpod | Testable, reactive |
| Database | Drift (SQLite) | Typed queries, migrations, web support |
| Widgets | `home_widget` + SwiftUI / Jetpack Glance | Widget UI must be native |
| PDF | `pdf` + `printing` | On-device generation |
| Reminders | `flutter_local_notifications` | No push server |

The web version is an installable app for journalling and export. **Home screen widgets are available only in the iOS and Android builds.**

---

## 3. Architecture

```mermaid
flowchart TD
    UI[Presentation: screens and components] --> C[Controllers: Riverpod]
    C --> D[Domain: entries, streak rules]
    D --> R[Repository interface]
    R --> DB[(SQLite via Drift)]
    C --> P[PDF service]
    C --> W[Widget bridge]
    W --> S[(Shared storage)]
    S --> IOS[iOS WidgetKit]
    S --> AND[Android Glance]
```

Dependencies point inward: the domain layer imports no Flutter or database code. Sync can later be added behind the repository interface.

### Folder structure

```text
lib/
├── app/                 # routing, theme, localisation
├── core/                # date utilities, errors
├── features/
│   ├── entry/           # editor, mood picker, pixel canvas
│   ├── calendar/        # year and month grids
│   ├── streak/          # rules and badge
│   ├── export/          # PDF and JSON
│   └── settings/        # reminders, lock, palette
├── data/                # Drift tables, repositories
└── platform/            # widget bridge, notifications
ios/StreakWidget/        # SwiftUI extension
android/app/src/main/kotlin/.../widget/
```

---

## 4. Data model

```sql
CREATE TABLE entries (
  entry_date  TEXT PRIMARY KEY,          -- local calendar date, YYYY-MM-DD
  mood        INTEGER NOT NULL CHECK (mood BETWEEN 1 AND 5),
  note        TEXT NOT NULL DEFAULT '',
  pixels      BLOB,                      -- 256 bytes: 16x16 palette indices
  created_at  INTEGER NOT NULL,          -- UTC epoch ms
  updated_at  INTEGER NOT NULL,
  deleted_at  INTEGER                    -- soft delete, useful for sync
);
```

Store the diary day as a **local date string**, not a timestamp. An entry written on 3 March stays on 3 March when the user changes time zones.

```dart
class Entry {
  const Entry({
    required this.date,
    required this.mood,
    this.note = '',
    this.pixels,
  });

  final String date;      // YYYY-MM-DD
  final int mood;         // 1..5
  final String note;
  final List<int>? pixels;
}

abstract interface class EntryRepository {
  Stream<List<Entry>> watchYear(int year);
  Future<List<String>> allDates(); // excludes deleted entries
  Future<void> upsert(Entry entry);
  Future<void> delete(String date);
}
```

---

## 5. Streak logic

Rules:

1. A streak counts consecutive diary dates.
2. It stays alive if the latest entry is today **or yesterday**.
3. Backfilled days count. This is forgiving, which suits a diary.
4. Future dates are ignored.

```dart
int dayNumber(String isoDate) {
  final d = DateTime.parse(isoDate);
  // UTC arithmetic avoids daylight-saving errors.
  return DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch ~/
      Duration.millisecondsPerDay;
}

({int current, int best, String? lastDate}) computeStreak(
  Iterable<String> dates,
  String today,
) {
  final now = dayNumber(today);
  final sorted = dates.toSet().where((d) => dayNumber(d) <= now).toList()
    ..sort();

  var run = 0, best = 0;
  int? previous;
  for (final date in sorted) {
    final day = dayNumber(date);
    run = (previous != null && day == previous + 1) ? run + 1 : 1;
    if (run > best) best = run;
    previous = day;
  }

  final alive = previous != null && now - previous <= 1;
  return (
    current: alive ? run : 0,
    best: best,
    lastDate: sorted.isEmpty ? null : sorted.last,
  );
}
```

---

## 6. UI/UX and components

### Screens

| Screen | Key components |
|---|---|
| Today | `MoodPicker`, `NoteField`, `PixelCanvas`, `StreakBadge` |
| Year | `YearGrid`, `MoodLegend`, `YearSwitcher` |
| Entry detail | `EntryCard`, edit and delete |
| Export | `RangeSelector`, `ContentToggles`, preview |
| Settings | Reminder, app lock, palette, backup |

### Responsive layout

| Width | Layout |
|---|---|
| < 600 dp | Single column, bottom navigation |
| 600–1023 dp | Navigation rail, wider editor |
| ≥ 1024 dp | Year grid and editor side by side |

### Design tokens

| Mood | Colour | Symbol |
|---|---|:---:|
| 1 Awful | `#4B2E83` | × |
| 2 Bad | `#3B6FB6` | − |
| 3 Okay | `#7FA7A0` | = |
| 4 Good | `#F2B441` | + |
| 5 Great | `#FFE66D` | * |

Spacing uses a 4/8 dp scale, with rounded cards and one accent colour. Autosave as the user types, and offer undo instead of confirmation dialogs.

### Pixel canvas

```dart
class PixelPainter extends CustomPainter {
  PixelPainter(this.pixels, this.palette);
  final List<int> pixels;    // length 256; 0 = empty
  final List<Color> palette;

  @override
  void paint(Canvas canvas, Size size) {
    final cell = size.shortestSide / 16;
    final paint = Paint()..isAntiAlias = false;
    for (var i = 0; i < pixels.length; i++) {
      if (pixels[i] == 0) continue;
      paint.color = palette[pixels[i]];
      canvas.drawRect(
        Rect.fromLTWH((i % 16) * cell, (i ~/ 16) * cell, cell, cell),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(PixelPainter old) => true;
}
```

Pass a new list on each stroke so the widget rebuilds predictably.

---

## 7. Home screen widgets

"Live" here means the widget updates when the diary changes and when the date rolls over. It does not run continuously, and the operating system controls exact refresh timing.

### 7.1 Data contract

| Key | Type | Example |
|---|---|---|
| `streak` | int | `12` |
| `lastDate` | String | `2026-12-30` |

The widget derives its state from these two values, so it stays correct even if the app is not opened.

| Days since `lastDate` | Display |
|---|---|
| 0 | Streak, "Done today" |
| 1 | Streak, "Log today" |
| 2 or more | 0, "Start again" |

Never put note text in widget storage, since home screens are visible to others.

### 7.2 Flutter bridge

```dart
import 'package:home_widget/home_widget.dart';

class WidgetBridge {
  static const appGroup = 'group.com.example.pixeldiary';

  Future<void> init() => HomeWidget.setAppGroupId(appGroup);

  Future<void> publish(int streak, String? lastDate) async {
    await HomeWidget.saveWidgetData<int>('streak', streak);
    await HomeWidget.saveWidgetData<String>('lastDate', lastDate);
    await HomeWidget.updateWidget(
      iOSName: 'StreakWidget',
      qualifiedAndroidName:
          'com.example.pixeldiary.widget.StreakWidgetReceiver',
    );
  }
}
```

Call `publish` after every save, delete and restore, and when the app resumes.

### 7.3 iOS (WidgetKit, iOS 17+)

Add a Widget Extension target and enable the same App Group on both targets.

```swift
import WidgetKit
import SwiftUI

struct StreakEntry: TimelineEntry {
    let date: Date
    let streak: Int
    let status: String
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> StreakEntry {
        StreakEntry(date: .now, streak: 7, status: "Done today")
    }

    func getSnapshot(in context: Context,
                     completion: @escaping (StreakEntry) -> Void) {
        completion(entry(at: .now))
    }

    func getTimeline(in context: Context,
                     completion: @escaping (Timeline<StreakEntry>) -> Void) {
        let cal = Calendar.current
        let start = cal.startOfDay(for: .now)
        // Now plus the next two midnights covers "log today" and "expired".
        let midnights = (1...2).compactMap {
            cal.date(byAdding: .day, value: $0, to: start)
        }
        let entries = ([Date.now] + midnights).map { entry(at: $0) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }

    private func entry(at date: Date) -> StreakEntry {
        let store = UserDefaults(suiteName: "group.com.example.pixeldiary")
        let streak = store?.integer(forKey: "streak") ?? 0

        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.calendar = Calendar(identifier: .gregorian)
        f.dateFormat = "yyyy-MM-dd"

        guard let raw = store?.string(forKey: "lastDate"),
              let last = f.date(from: raw) else {
            return StreakEntry(date: date, streak: 0, status: "Start today")
        }
        let cal = Calendar.current
        let gap = cal.dateComponents([.day],
                                     from: cal.startOfDay(for: last),
                                     to: cal.startOfDay(for: date)).day ?? 99
        switch gap {
        case ...0: return StreakEntry(date: date, streak: streak, status: "Done today")
        case 1:    return StreakEntry(date: date, streak: streak, status: "Log today")
        default:   return StreakEntry(date: date, streak: 0, status: "Start again")
        }
    }
}

struct StreakView: View {
    let entry: StreakEntry
    var body: some View {
        VStack(spacing: 4) {
            Text("\(entry.streak)")
                .font(.system(size: 44, weight: .bold, design: .monospaced))
            Text("day streak").font(.caption)
            Text(entry.status).font(.caption2).foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
        .containerBackground(.background, for: .widget)
        .widgetURL(URL(string: "pixeldiary://today?homeWidget"))
    }
}

struct StreakWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "StreakWidget", provider: Provider()) {
            StreakView(entry: $0)
        }
        .configurationDisplayName("Diary streak")
        .description("Your streak at a glance.")
        .supportedFamilies([.systemSmall])
    }
}

@main
struct StreakWidgetBundle: WidgetBundle {
    var body: some Widget { StreakWidget() }
}
```

### 7.4 Android (Jetpack Glance)

```kotlin
package com.example.pixeldiary.widget

// Glance, java.time and home_widget imports omitted for brevity.

class StreakWidget : GlanceAppWidget() {
    override val stateDefinition = HomeWidgetGlanceStateDefinition()

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            val prefs = currentState<HomeWidgetGlanceState>().preferences
            val saved = prefs.getInt("streak", 0)
            val gap = prefs.getString("lastDate", null)?.let {
                ChronoUnit.DAYS.between(LocalDate.parse(it), LocalDate.now())
            }
            val (streak, status) = when {
                gap == null -> 0 to "Start today"
                gap <= 0L -> saved to "Done today"
                gap == 1L -> saved to "Log today"
                else -> 0 to "Start again"
            }

            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(Color(0xFFFFF8E7))
                    .clickable(actionStartActivity<MainActivity>(
                        context, Uri.parse("pixeldiary://today?homeWidget"))),
                verticalAlignment = Alignment.CenterVertically,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                val ink = ColorProvider(Color(0xFF222222))
                Text("$streak", style = TextStyle(color = ink, fontSize = 36.sp,
                    fontWeight = FontWeight.Bold))
                Text("day streak", style = TextStyle(color = ink))
                Text(status, style = TextStyle(color = ink, fontSize = 12.sp))
            }
        }
    }
}

class StreakWidgetReceiver : HomeWidgetGlanceWidgetReceiver<StreakWidget>() {
    override val glanceAppWidget = StreakWidget()
}
```

Register the receiver:

```xml
<receiver android:name=".widget.StreakWidgetReceiver" android:exported="true">
  <intent-filter>
    <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
  </intent-filter>
  <meta-data android:name="android.appwidget.provider"
             android:resource="@xml/streak_widget_info" />
</receiver>
```

```xml
<!-- res/xml/streak_widget_info.xml -->
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="110dp"
    android:minHeight="110dp"
    android:resizeMode="horizontal|vertical"
    android:updatePeriodMillis="3600000"
    android:initialLayout="@layout/glance_default_loading_layout" />
```

The hourly update handles date rollover without extra code, though it may be delayed. If you need it closer to midnight, schedule a WorkManager job that calls `StreakWidget().updateAll(context)`.

---

## 8. PDF export

### Options

| Type | Contents |
|---|---|
| Year poster | One A4 page: 12 months × 31 days |
| Journal | Date, mood, note and drawing for a chosen range |
| Summary | Entry count, mood distribution, best streak |

Generation happens on the device. Bundle a Unicode font, because the built-in PDF fonts cover limited characters. Test each supported script, since complex scripts such as Devanagari may not shape correctly in the `pdf` package. For those, render text as images or use a native print engine.

### Implementation

```dart
import 'package:flutter/services.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';

const moodColors = [0xFF4B2E83, 0xFF3B6FB6, 0xFF7FA7A0, 0xFFF2B441, 0xFFFFE66D];
const moodNames = ['Awful', 'Bad', 'Okay', 'Good', 'Great'];
const moodMarks = ['×', '−', '=', '+', '*'];

Future<void> exportYear(int year, List<Entry> entries) async {
  final regular = pw.Font.ttf(
      await rootBundle.load('assets/fonts/NotoSans-Regular.ttf'));
  final bold =
      pw.Font.ttf(await rootBundle.load('assets/fonts/NotoSans-Bold.ttf'));
  final doc = pw.Document(
    theme: pw.ThemeData.withFont(base: regular, bold: bold),
  );
  final inYear = entries.where((e) => e.date.startsWith('$year-')).toList()
    ..sort((a, b) => a.date.compareTo(b.date));
  final byDate = {for (final e in inYear) e.date: e};

  pw.Widget cell(int month, int day) {
    final valid = DateTime.utc(year, month, day).month == month;
    final key = '$year-${'$month'.padLeft(2, '0')}-${'$day'.padLeft(2, '0')}';
    final e = byDate[key];
    return pw.Container(
      width: 36,
      height: 18,
      margin: const pw.EdgeInsets.all(1),
      alignment: pw.Alignment.center,
      decoration: valid
          ? pw.BoxDecoration(
              color: e == null ? null : PdfColor.fromInt(moodColors[e.mood - 1]),
              border: pw.Border.all(color: PdfColors.grey400, width: 0.5),
            )
          : null,
      child: e == null
          ? null
          : pw.Text(
              moodMarks[e.mood - 1],
              style: pw.TextStyle(
                  fontSize: 9,
                  color: e.mood <= 2 ? PdfColors.white : PdfColors.black),
            ),
    );
  }

  // Page 1: year in pixels
  doc.addPage(pw.Page(
    pageFormat: PdfPageFormat.a4,
    margin: const pw.EdgeInsets.all(28),
    build: (_) => pw.Column(children: [
      pw.Text('My $year in Pixels',
          style: pw.TextStyle(fontSize: 20, fontWeight: pw.FontWeight.bold)),
      pw.SizedBox(height: 10),
      pw.Row(mainAxisAlignment: pw.MainAxisAlignment.center, children: [
        pw.SizedBox(width: 20),
        for (final m in 'JFMAMJJASOND'.split(''))
          pw.SizedBox(width: 38, child: pw.Center(child: pw.Text(m))),
      ]),
      for (var day = 1; day <= 31; day++)
        pw.Row(mainAxisAlignment: pw.MainAxisAlignment.center, children: [
          pw.SizedBox(
              width: 20,
              child: pw.Text('$day', style: const pw.TextStyle(fontSize: 8))),
          for (var month = 1; month <= 12; month++) cell(month, day),
        ]),
      pw.SizedBox(height: 10),
      pw.Text([
        for (var i = 0; i < 5; i++) '${moodMarks[i]} ${moodNames[i]}'
      ].join('    ')),
    ]),
  ));

  // Following pages: journal, with automatic page breaks
  if (inYear.isNotEmpty) {
    doc.addPage(pw.MultiPage(
      pageFormat: PdfPageFormat.a4,
      maxPages: 500,
      footer: (c) => pw.Align(
        alignment: pw.Alignment.centerRight,
        child: pw.Text('${c.pageNumber} / ${c.pagesCount}'),
      ),
      build: (_) => [
        for (final e in inYear) ...[
          pw.Header(level: 1, text: '${e.date}  ·  ${moodNames[e.mood - 1]}'),
          if (e.note.isNotEmpty)
            pw.Text(e.note, overflow: pw.TextOverflow.span),
          pw.SizedBox(height: 14),
        ],
      ],
    ));
  }

  await Printing.sharePdf(
    bytes: await doc.save(),
    filename: 'pixel-diary-$year.pdf',
  );
}
```

For the journal drawings, add a 16×16 grid of `pw.Container` cells using the app palette. For multi-year exports, move generation to a background isolate.

---

## 9. Accessibility, privacy and reliability

**Accessibility**
- Pair every mood colour with a symbol and a text label.
- Give each day a screen reader label, such as "3 March, Good, has note".
- Use touch targets of at least 48 dp. On small phones, make the year grid zoomable or open a month view.
- Support large text, dark mode, reduced motion and keyboard navigation.
- Target WCAG 2.2 AA contrast.

**Privacy and safety**
- Offer biometric or PIN app lock. A lock alone does not encrypt the database; add SQLCipher if you need encryption.
- Warn that exported PDF and JSON files are readable by anyone who has them.
- Provide "Delete all data".

**Backup**
- Offer versioned JSON export and import, with validation before anything is overwritten.
- Web storage can be cleared by the browser, so remind web users to back up.

---

## 10. Testing and quality

| Area | Must cover |
|---|---|
| Streak | Gaps, backfill, deletion, leap day, year boundary |
| Time | Midnight, daylight saving, travel across time zones |
| Widgets | Real devices, reboot, two days without opening the app |
| PDF | Empty year, very long note, all supported scripts |
| Data | Migrations and backup round trip |
| Accessibility | TalkBack, VoiceOver, 200% text |

```dart
test('streak survives until the end of the next day', () {
  final dates = ['2026-12-29', '2026-12-30'];
  expect(computeStreak(dates, '2026-12-31').current, 2);
  expect(computeStreak(dates, '2027-01-01').current, 0);
});
```

---

## 11. Distribution

| Channel | Notes |
|---|---|
| Web (GitHub Pages, Cloudflare Pages) | Free hosting tiers |
| Google Play | One-time developer fee; new personal accounts have closed-testing requirements |
| Apple App Store | Annual developer fee |
| F-Droid / GitHub Releases | Suits an open-source Android build |

Free to users does not mean free to publish, so check the current store fees and rules. Choose a licence early (MIT for permissive reuse, GPL-3.0 to keep forks open).

---

## 12. Roadmap

1. **Foundation:** database, mood logging, year grid, streak tests.
2. **Expression:** notes, pixel canvas, themes, reminders.
3. **Widgets:** shared storage, iOS and Android widgets, deep links.
4. **Export:** PDF options and JSON backup.
5. **Release:** accessibility audit, beta, store listings.
6. **Later:** optional encrypted sync, insights, translations.

> The code here is a starting point and has not been compiled or run. Pin current package versions and follow each package's platform setup instructions.
