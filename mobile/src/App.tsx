import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Flame, LayoutGrid, NotebookPen, SlidersHorizontal, Trophy } from 'lucide-react';
import { registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  DEFAULT_HABITS,
  DEFAULT_LAYOUT,
  DEFAULT_PALETTE,
  DayEntry,
  JournalData,
  LayoutConfig,
  StandaloneNote,
  StreakReward,
  TabId,
} from './types';
import { THEMES } from './themes';
import { isEntryEmpty, toDateKey } from './utils';
import { computeBadges, computeGlobalStats, getCurrentWeekDays } from './badges';
import { scheduleDailyReminder, sendTestNotification } from './notifications';
import { AppLogo } from './components/AppLogo';
import { TodayView } from './components/TodayView';
import { YearGridView } from './components/YearGridView';
import { NotesView } from './components/NotesView';
import { AwardsView } from './components/AwardsView';
import { CustomizeView } from './components/CustomizeView';

interface WidgetBridgePlugin {
  updateWidget(options: {
    streak: number;
    loggedToday: boolean;
    subtitle: string;
    weekMask: string; // e.g. "1110100"
    weekCount: number;
  }): Promise<void>;
  requestPinWidget(): Promise<{ supported: boolean }>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

const JOURNAL_KEY = 'pixel_diary_journal_v1';
const LAYOUT_KEY = 'pixel_diary_layout_v1';

function loadJournal(): JournalData {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<JournalData>;
      return {
        version: 1,
        palette: parsed.palette ?? [...DEFAULT_PALETTE],
        labels: parsed.labels ?? [...DEFAULT_HABITS],
        days: parsed.days ?? {},
        standaloneNotes: parsed.standaloneNotes ?? [],
        streakRewards: parsed.streakRewards ?? [],
      };
    }
  } catch {
    // fallback
  }
  return {
    version: 1,
    palette: [...DEFAULT_PALETTE],
    labels: [...DEFAULT_HABITS],
    days: {},
    standaloneNotes: [],
    streakRewards: [],
  };
}

function loadLayout(): LayoutConfig {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY);
    if (raw) {
      return { ...DEFAULT_LAYOUT, ...JSON.parse(raw) };
    }
  } catch {
    // fallback
  }
  return { ...DEFAULT_LAYOUT };
}

export const App: React.FC = () => {
  const [personalJournal, setPersonalJournal] = useState<JournalData>(loadJournal);
  const [layout, setLayout] = useState<LayoutConfig>(loadLayout);
  const [tab, setTab] = useState<TabId>(() => loadLayout().startTab);
  const [dateKey, setDateKey] = useState<string>(() => toDateKey(new Date()));
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [toast, setToast] = useState<string | null>(null);

  const activeJournal = personalJournal;
  const theme = THEMES[layout.theme] ?? THEMES.lavender;

  useEffect(() => {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(personalJournal));
  }, [personalJournal]);

  useEffect(() => {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
  }, [layout]);

  useEffect(() => {
    const gStats = computeGlobalStats(activeJournal);
    const weekDays = getCurrentWeekDays(activeJournal);
    const weekMask = weekDays.map((d) => (d.completed ? '1' : '0')).join('');
    const weekCount = weekDays.filter((d) => d.completed).length;
    const nextReward = (activeJournal.streakRewards ?? []).find((r) => !r.claimedAt);
    const nextBadge = computeBadges(gStats).find((b) => !b.unlocked);
    const subtitle = nextReward
      ? `${nextReward.title} (${Math.min(nextReward.targetDays, gStats.currentStreak)}/${nextReward.targetDays}d)`
      : nextBadge
      ? `Next badge: ${nextBadge.title} (${nextBadge.current}/${nextBadge.target})`
      : 'All badges unlocked!';

    WidgetBridge.updateWidget({
      streak: gStats.currentStreak,
      loggedToday: gStats.loggedToday,
      subtitle,
      weekMask,
      weekCount,
    }).catch(() => {});
  }, [activeJournal]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--pd-bg', theme.bg);
    root.style.setProperty('--pd-card', theme.card);
    root.style.setProperty('--pd-card-alt', theme.cardAlt);
    root.style.setProperty('--pd-ink', theme.ink);
    root.style.setProperty('--pd-muted', theme.muted);
    root.style.setProperty('--pd-line', theme.line);
    root.style.setProperty('--pd-blank', theme.blank);
    root.style.setProperty('--pd-pale', theme.pale);
    root.style.setProperty('--pd-accent', layout.accentColor);

    StatusBar.setStyle({ style: theme.isDark ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: theme.bg }).catch(() => {});
  }, [theme, layout.accentColor]);

  useEffect(() => {
    const listenerPromise = CapApp.addListener('backButton', () => {
      if (tab !== 'today') {
        setTab('today');
      } else {
        CapApp.minimizeApp().catch(() => {});
      }
    });
    return () => {
      listenerPromise.then((h) => h.remove()).catch(() => {});
    };
  }, [tab]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const triggerHaptic = () => {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  };

  const mutateJournal = (updater: (prev: JournalData) => JournalData) => {
    setPersonalJournal((prev) => updater(prev));
  };

  const handleUpdateDay = (key: string, entry: DayEntry) => {
    mutateJournal((prev) => {
      const nextDays = { ...prev.days };
      if (isEntryEmpty(entry)) {
        delete nextDays[key];
      } else {
        nextDays[key] = entry;
      }
      return { ...prev, days: nextDays };
    });
  };

  const handleClearDay = (key: string) => {
    mutateJournal((prev) => {
      const nextDays = { ...prev.days };
      delete nextDays[key];
      return { ...prev, days: nextDays };
    });
    showToast('Day cleared');
  };

  const handleSaveNote = (note: StandaloneNote) => {
    mutateJournal((prev) => {
      const existing = prev.standaloneNotes ?? [];
      const idx = existing.findIndex((n) => n.id === note.id);
      const nextNotes =
        idx >= 0
          ? existing.map((n) => (n.id === note.id ? note : n))
          : [note, ...existing];
      return { ...prev, standaloneNotes: nextNotes };
    });
    showToast('Note saved');
  };

  const handleDeleteNote = (id: string) => {
    mutateJournal((prev) => ({
      ...prev,
      standaloneNotes: (prev.standaloneNotes ?? []).filter((n) => n.id !== id),
    }));
    showToast('Note deleted');
  };

  const handleAddReward = (reward: StreakReward) => {
    mutateJournal((prev) => ({
      ...prev,
      streakRewards: [reward, ...(prev.streakRewards ?? [])],
    }));
    showToast('Streak reward added!');
  };

  const handleClaimReward = (id: string) => {
    triggerHaptic();
    mutateJournal((prev) => ({
      ...prev,
      streakRewards: (prev.streakRewards ?? []).map((r) =>
        r.id === id ? { ...r, claimedAt: new Date().toISOString() } : r
      ),
    }));
    showToast('Award claimed!');
  };

  const handleDeleteReward = (id: string) => {
    mutateJournal((prev) => ({
      ...prev,
      streakRewards: (prev.streakRewards ?? []).filter((r) => r.id !== id),
    }));
    showToast('Reward removed');
  };

  const handlePinWidget = async () => {
    try {
      const res = await WidgetBridge.requestPinWidget();
      if (res?.supported) {
        showToast('Confirm widget placement on your home screen');
      } else {
        showToast('Long-press your home screen → Widgets → Pixel Diary');
      }
    } catch {
      showToast('Long-press your Android home screen → Widgets → Pixel Diary');
    }
  };

  const handleExportJson = async () => {
    const json = JSON.stringify(activeJournal, null, 2);
    const filename = `pixel-diary-${toDateKey(new Date())}.json`;

    try {
      const file = new File([json], filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Pixel Diary Backup',
          files: [file],
        });
        showToast('Backup shared');
        return;
      }
    } catch {
      // fall through to download / clipboard
    }

    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup downloaded');
    } catch {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(json).catch(() => {});
        showToast('Backup JSON copied to clipboard');
      }
    }
  };

  const handleImportJson = (text: string) => {
    try {
      const parsed = JSON.parse(text) as Partial<JournalData>;
      if (!parsed.days || typeof parsed.days !== 'object') {
        showToast('Invalid journal JSON file');
        return;
      }
      setPersonalJournal({
        version: 1,
        palette: parsed.palette ?? [...DEFAULT_PALETTE],
        labels: parsed.labels ?? [...DEFAULT_HABITS],
        days: parsed.days,
        standaloneNotes: parsed.standaloneNotes ?? [],
        streakRewards: parsed.streakRewards ?? [],
      });
      showToast('Journal imported!');
    } catch {
      showToast('Could not parse JSON file');
    }
  };

  return (
    <div className="pd-app">
      {/* Top App Bar */}
      <header className="pd-topbar">
        <div className="pd-brand">
          <AppLogo size={32} />
          <div>
            <div className="pd-app-title">Pixel Diary</div>
            {!layout.compactHeader && (
              <div className="pd-app-sub">Year in Pixels</div>
            )}
          </div>
        </div>

        <div className="pd-topbar-actions">
          <button
            type="button"
            className="pd-pill-btn"
            style={{ background: theme.pale, color: layout.accentColor, borderColor: 'transparent' }}
            onClick={() => setTab('awards')}
          >
            <Flame size={14} />
            <span>{computeGlobalStats(activeJournal).currentStreak}d</span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="pd-main">
        {tab === 'today' && (
          <TodayView
            dateKey={dateKey}
            onChangeDate={(k) => {
              setDateKey(k);
              setYear(Number(k.slice(0, 4)));
            }}
            journal={activeJournal}
            onUpdateDay={handleUpdateDay}
            onClearDay={handleClearDay}
            onOpenAwards={() => setTab('awards')}
            layout={layout}
            theme={theme}
            onHaptic={triggerHaptic}
          />
        )}

        {tab === 'year' && (
          <YearGridView
            year={year}
            onChangeYear={setYear}
            selectedDateKey={dateKey}
            onSelectDay={(k) => {
              triggerHaptic();
              setDateKey(k);
              setTab('today');
            }}
            journal={activeJournal}
            layout={layout}
            theme={theme}
          />
        )}

        {tab === 'notes' && (
          <NotesView
            journal={activeJournal}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onOpenDay={(k) => {
              setDateKey(k);
              setYear(Number(k.slice(0, 4)));
              setTab('today');
            }}
            layout={layout}
            theme={theme}
          />
        )}

        {tab === 'awards' && (
          <AwardsView
            journal={activeJournal}
            onAddReward={handleAddReward}
            onClaimReward={handleClaimReward}
            onDeleteReward={handleDeleteReward}
            onPinWidget={handlePinWidget}
            layout={layout}
            theme={theme}
          />
        )}

        {tab === 'customize' && (
          <CustomizeView
            layout={layout}
            onChangeLayout={setLayout}
            journal={activeJournal}
            onUpdatePalette={(idx, hex) =>
              mutateJournal((prev) => {
                const next = [...prev.palette] as [string, string, string, string, string];
                next[idx] = hex;
                return { ...prev, palette: next };
              })
            }
            onUpdateHabitLabel={(idx, label) =>
              mutateJournal((prev) => {
                const next = [...prev.labels] as [string, string, string];
                next[idx] = label;
                return { ...prev, labels: next };
              })
            }
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onToggleReminder={async (enabled, time) => {
              const gStats = computeGlobalStats(activeJournal);
              const res = await scheduleDailyReminder(enabled, time, gStats.currentStreak);
              if (enabled && !res.granted) {
                setLayout((prev) => ({ ...prev, reminderEnabled: false, reminderTime: time }));
              } else {
                setLayout((prev) => ({ ...prev, reminderEnabled: enabled, reminderTime: time }));
              }
              showToast(res.message);
            }}
            onTestReminder={async () => {
              const gStats = computeGlobalStats(activeJournal);
              const ok = await sendTestNotification(gStats.currentStreak);
              showToast(ok ? 'Test notification sent' : 'Enable notification permission first');
            }}
            theme={theme}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && <div className="pd-toast">{toast}</div>}

      {/* Bottom Navigation Bar */}
      <nav className="pd-bottom-nav">
        {(
          [
            { id: 'today', label: 'Today', Icon: CheckCircle2 },
            { id: 'year', label: 'Year', Icon: LayoutGrid },
            { id: 'notes', label: 'Notes', Icon: NotebookPen },
            { id: 'awards', label: 'Awards', Icon: Trophy },
            { id: 'customize', label: 'Layout', Icon: SlidersHorizontal },
          ] as { id: TabId; label: string; Icon: typeof CalendarDays }[]
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              className={`pd-nav-item ${active ? 'is-active' : ''}`}
              style={{ color: active ? layout.accentColor : theme.muted }}
              onClick={() => {
                triggerHaptic();
                setTab(id);
              }}
            >
              <span
                className="pd-nav-pill"
                style={active ? { background: theme.pale } : undefined}
              >
                <Icon size={20} />
              </span>
              <span className="pd-nav-label">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
