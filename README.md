# Pixel Diary • Year in Pixels

A private desktop & mobile journal. It works offline and starts with an empty calendar.

## Download for Android & Mobile Web

- **Download Android APK (Android 8.0+):** [PixelDiary.apk](https://shriworkplace.github.io/pixel-diary/download/PixelDiary.apk) ([GitHub Raw Mirror](https://github.com/Shriworkplace/pixel-diary/raw/main/download/PixelDiary.apk))
- **Phone Download Page:** https://shriworkplace.github.io/pixel-diary/download/
- **Open Mobile Web App:** https://shriworkplace.github.io/pixel-diary/

### Mobile App Features
- **Today Check-in:** Mood faces, half-hour sleep stepper & presets, 1–5 energy/productivity ratings, 3 customizable habits, and daily notes with `#tags`.
- **Android Home Screen Widgets (2 Styles):**
  - **Streak & Mascot Widget:** Shows your live streak and switches between a cheerful mascot when today is logged and a worried, droopy mascot when your streak is incomplete.
  - **Weekly Progress Widget:** Displays your `M T W T F S S` completed days for the current week (`X / 7 days`).
- **Streak Rewards & Badges:** Create custom personal streak rewards, claim them when you hit your goal, and unlock 8 tiered milestone badges (*Bronze* to *Cosmic*).
- **Daily Push Reminders:** Schedule local check-in notifications at your chosen time so you never break your streak.
- **Notes Hub:** Standalone quick notes (pinned, tagged, color-tinted) plus a searchable Daily Notes timeline.
- **Year in Pixels:** Classic `12 × 31` grid, Monthly Cards, or Compact Strips with streaks, average sleep, top mood, and mood mix.
- **Layout Customizer:** Reorder or hide Today cards, switch themes (*Lavender*, *Midnight Pixel*, *Warm Paper*, *Sage Mist*), customize mood colors and habit names, and import/export `journal.json`.

## Open on Windows x64 (Desktop)

1. Extract the Windows ZIP into a folder. The program needs a graphics driver that supports OpenGL.
2. Open `PixelDiary.exe` for the year, or `DailyWidget.cmd` to start directly in today's compact view. Rust is only needed if you want to compile the source.
3. Use **Try sample year** for a temporary, editable example. Select **Exit sample journal** before entering your own information. You can also find sample mode through the sliders in the top right.

The Windows executable is unsigned. It was cross-compiled and its format and imported DLLs were inspected. The interactive tests ran on Linux. The source is available in a separate download so you can review and build it yourself.

## First check-in

- Pick a day in the grid. Each row is a month and each column is a day number. Use the arrows next to the year or date to browse. **Today** brings you back.
- Click a face to log a mood. Click the selected face or a selected rating again to clear it. Energy and productivity use 1 for the lowest level and 5 for the highest.
- Click **Set hours** to begin at 8 hours. The plus and minus controls change sleep by 30 minutes, from 0 to 24 hours. Clicking the recorded duration clears it.
- Tick any of the three habits and add a note of up to 2,000 characters. A day can have only a note or metric. Changes save automatically. **Clear day** asks before removing the entire entry.
- Use **Edit palette** or the sliders button to choose colours or rename the three habits. Names and colours apply to all years. Each habit is tracked by position, so use the same position for the same habit over time.
- Switch tabs above the grid to see a different metric. Hover over a cell for its value. A dot means other information was logged for that day. For habits, a recorded day with no checks counts as zero. A completely empty day is unlogged.
- The summary covers the selected year. The best streak counts consecutive days with any saved entry. Average sleep excludes missing nights. Mood mix uses only days with a mood. Ties for top mood follow the order in the legend.

## Daily widget

Click **Desktop widget** to switch the existing window to a 360 × 354 compact view of today. Drag its title bar to position it. The window requests always-on-top status from the OS. Some window managers may ignore it. Click **Full year** for notes, history, settings and backups.

The widget follows the local calendar date, checking at least every 30 seconds while running. It is a floating app window. Closing it quits the app. Only one window can own the personal journal. To start in compact mode from a Windows shortcut, append a space and `--widget` after the closing quote of the executable path.

## Personal data and backups

Open the sliders and use **Copy folder path** to locate your journal. The folder depends on the OS.

| System | Default folder |
| --- | --- |
| Windows | `%LOCALAPPDATA%\Daybook\PixelDiary\data` |
| Linux | `$XDG_DATA_HOME/pixeldiary` or `~/.local/share/pixeldiary` |
| macOS | `~/Library/Application Support/app.Daybook.PixelDiary` |

The single **journal.json** file includes all years, habits and palette settings. Dates are local calendar dates. Notes and backups are **plain text**, with no app password, encryption or cloud sync. Keep them in a private user account.

**Create backup** writes a timestamped JSON copy to the same folder. Copy important backups to another private drive for protection against disk loss. To restore, close Pixel Diary, keep a separate copy of the current journal, then copy the desired backup into this folder under the name `journal.json`. Reopen the app. The lock file can remain in place between sessions.

## Build from source

Open the extracted source folder containing Cargo.toml in VS Code. Use Rust 1.90 or newer with Cargo. On Windows the standard MSVC Rust toolchain uses the Visual Studio C++ build tools and Windows SDK. Linux builds need a C linker, pkg-config and desktop graphics support. The first build downloads dependencies. The lockfile pins the versions used here.

```sh
cargo run --locked
cargo run --locked -- --widget
cargo run --locked -- --demo
cargo test --locked
cargo build --locked --release
```

Run one command at a time. Exit the app before starting another instance. The optimised native output is `target/release/pixel-diary.exe` on Windows or `target/release/pixel-diary` on Linux and macOS. For linting, install the rustfmt and clippy components, then run `cargo fmt --check` and `cargo clippy --locked --all-targets -- -D warnings`.

## Project structure and design

Rust and eframe/egui provide a native desktop window with control over size, position and always-on-top behaviour. The same editor and journal serve both layouts. There is no web server or account. Versioned JSON is suitable for a single person's daily records and easy to copy. Writes replace the full file, so very large collections of long notes may eventually benefit from SQLite.

| Path | Responsibility |
| --- | --- |
| Cargo.toml and Cargo.lock | Build configuration and pinned dependencies |
| src/main.rs | Window lifecycle, day rollover, settings, error handling and sample mode |
| src/model.rs | Calendar iterator, metrics, validation, annual statistics and tests |
| src/store.rs | Exclusive file lock, JSON validation, atomic replacement, backups and tests |
| src/calendar.rs | Interactive 12 × 31 grid, selected layer, legend and summary |
| src/daily.rs | Daily controls shared by the widget and full editor |
| src/paint.rs and src/art.rs | Drawing helpers, faces, typography, app icon and original pixel landscape |
| assets/ | DM Sans regular and bold with the SIL Open Font License |

The calendar uses valid Gregorian dates, so invalid cells cannot create entries. The data model stores mood indices independently from colours. The storage layer validates incoming data and writes a synced temporary file alongside the journal before replacing it. Invalid files cause a visible read error. Failed saves offer a retry. The sample journal exists only in memory.
