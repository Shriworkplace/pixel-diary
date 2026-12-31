import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Download,
  Flame,
  LayoutGrid,
  NotebookPen,
  SlidersHorizontal,
  Trophy,
  Undo2,
} from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  CustomTracker,
  DEFAULT_HABITS,
  DEFAULT_LAYOUT,
  DEFAULT_PALETTE,
  DayEntry,
  getMoodLabels,
  JournalData,
  LayoutConfig,
  MAX_HABITS,
  MAX_MOODS,
  MIN_MOODS,
  MOOD_COLOR_CHOICES,
  MOODS,
  StandaloneNote,
  StreakReward,
  TabId,
  TodaySectionId,
} from './types';
import { getReadableInk, THEMES } from './themes';
import { canLogDate, isEntryEmpty, toDateKey } from './utils';
import { computeBadges, computeGlobalStats, getCurrentWeekDays } from './badges';
import { scheduleDailyReminder, sendTestNotification } from './notifications';
import { AppLogo } from './components/AppLogo';
import { OnboardingFlow } from './components/OnboardingFlow';
import { TodayView } from './components/TodayView';
import { YearGridView } from './components/YearGridView';
import { NotesView } from './components/NotesView';
import { AwardsView } from './components/AwardsView';
import { ExportView } from './components/ExportView';
import { CustomizeView } from './components/CustomizeView';
import { TrackerManager } from './components/TrackerManager';

interface WidgetBridgePlugin {
  updateWidget(options: {
    streak: number;
    loggedToday: boolean;
    subtitle: string;
    weekMask: string;
    weekCount: number;
  }): Promise<void>;
  requestPinWidget(): Promise<{ supported: boolean }>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

const JOURNAL_KEY = 'pixel_diary_journal_v1';
const LAYOUT_KEY = 'pixel_diary_layout_v1';

interface ToastState {
  message: string;
  undo?: () => void;
}

function emptyJournal(): JournalData {
  return {
    version: 1,
    palette: [...DEFAULT_PALETTE],
    moodLabels: [...MOODS],
    labels: [...DEFAULT_HABITS],
    days: {},
    standaloneNotes: [],
    streakRewards: [],
    customTrackers: [],
  };
}

function loadJournal(): JournalData {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<JournalData>;
      const palette =
        Array.isArray(parsed.palette) && parsed.palette.length >= MIN_MOODS
          ? parsed.palette.slice(0, MAX_MOODS)
          : [...DEFAULT_PALETTE];
      return {
        version: 1,
        palette,
        moodLabels: getMoodLabels({ palette, moodLabels: parsed.moodLabels }),
        labels:
          Array.isArray(parsed.labels) && parsed.labels.length > 0
            ? parsed.labels.slice(0, MAX_HABITS)
            : [...DEFAULT_HABITS],
        days: parsed.days ?? {},
        standaloneNotes: parsed.standaloneNotes ?? [],
        streakRewards: parsed.streakRewards ?? [],
        customTrackers: Array.isArray(parsed.customTrackers) ? parsed.customTrackers : [],
      };
    }
  } catch {
    // fallback
  }
  return emptyJournal();
}

function loadLayout(): LayoutConfig {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LayoutConfig> & { todayOrder?: string[] };
      const validIds: TodaySectionId[] = [
        'banner',
        'streak',
        'mood',
        'trackers',
        'note',
        'habits',
        'sleep',
        'energy',
        'productivity',
      ];
      const cleanedOrder = (parsed.todayOrder ?? DEFAULT_LAYOUT.todayOrder).filter(
        (id): id is TodaySectionId => validIds.includes(id as TodaySectionId)
      );
      if (!cleanedOrder.includes('trackers')) {
        const moodIdx = cleanedOrder.indexOf('mood');
        cleanedOrder.splice(moodIdx >= 0 ? moodIdx + 1 : 2, 0, 'trackers');
      }
      for (const id of validIds) {
        if (!cleanedOrder.includes(id)) cleanedOrder.push(id);
      }
      return {
        ...DEFAULT_LAYOUT,
        ...parsed,
        todayOrder: cleanedOrder,
      };
    }
  } catch {
    // fallback
  }
  return { ...DEFAULT_LAYOUT };
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: TabId; label: string; Icon: typeof CalendarDays; mobileVisible: boolean }[] = [
  { id: 'today', label: 'Today', Icon: CheckCircle2, mobileVisible: true },
  { id: 'year', label: 'Year', Icon: LayoutGrid, mobileVisible: true },
  { id: 'notes', label: 'Notes', Icon: NotebookPen, mobileVisible: true },
  { id: 'awards', label: 'Awards', Icon: Trophy, mobileVisible: true },
  { id: 'export', label: 'Download', Icon: Download, mobileVisible: false },
  { id: 'customize', label: 'Settings', Icon: SlidersHorizontal, mobileVisible: true },
];

export const App: React.FC = () => {
  const [personalJournal, setPersonalJournal] = useState<JournalData>(loadJournal);
  const [layout, setLayout] = useState<LayoutConfig>(loadLayout);
  const [tab, setTab] = useState<TabId>(() => loadLayout().startTab);
  const [dateKey, setDateKey] = useState<string>(() => toDateKey(new Date()));
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [toast, setToast] = useState<ToastState | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [trackerModalOpen, setTrackerModalOpen] = useState(false);
  const [editingTracker, setEditingTracker] = useState<CustomTracker | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        showToast('App installed!');
        setInstallPrompt(null);
      }
      return;
    }
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    showToast(
      isIos
        ? 'Tap Share → Add to Home Screen to install'
        : 'Open browser menu → Install app / Add to Home Screen'
    );
  };

  const activeJournal = personalJournal;
  const theme = THEMES[layout.theme] ?? THEMES.warm;
  const accentInk = getReadableInk(layout.accentColor);
  const gStats = computeGlobalStats(activeJournal);

  useEffect(() => {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(personalJournal));
  }, [personalJournal]);

  useEffect(() => {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
  }, [layout]);

  useEffect(() => {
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
  }, [activeJournal, gStats]);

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
    root.style.setProperty('--pd-accent-ink', accentInk);

    StatusBar.setStyle({ style: theme.isDark ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: theme.bg }).catch(() => {});
  }, [theme, layout.accentColor, accentInk]);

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

  const showToast = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = window.setTimeout(() => setToast(null), undo ? 5200 : 2800);
  };

  const dismissToast = () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  };

  const triggerHaptic = () => {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  };

  const mutateJournal = (updater: (prev: JournalData) => JournalData) => {
    setPersonalJournal((prev) => updater(prev));
  };

  const handleUpdateDay = (key: string, entry: DayEntry) => {
    if (!canLogDate(key)) {
      showToast('You can only log today, yesterday, or 2 days ago');
      return;
    }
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
    if (!canLogDate(key)) {
      showToast('Past entries older than 2 days are locked');
      return;
    }
    const previous = activeJournal.days[key];
    if (!previous) return;
    triggerHaptic();
    mutateJournal((prev) => {
      const nextDays = { ...prev.days };
      delete nextDays[key];
      return { ...prev, days: nextDays };
    });
    showToast('Day cleared', () => {
      mutateJournal((prev) => ({
        ...prev,
        days: { ...prev.days, [key]: previous },
      }));
    });
  };

  const handleSaveTracker = (tracker: CustomTracker) => {
    mutateJournal((prev) => {
      const list = prev.customTrackers ?? [];
      const exists = list.some((t) => t.id === tracker.id);
      return {
        ...prev,
        customTrackers: exists
          ? list.map((t) => (t.id === tracker.id ? tracker : t))
          : [...list, tracker],
      };
    });
    showToast(`Saved “${tracker.title}” tracker`);
  };

  const handleDeleteTracker = (id: string) => {
    const previous = (activeJournal.customTrackers ?? []).find((t) => t.id === id);
    if (!previous) return;
    mutateJournal((prev) => ({
      ...prev,
      customTrackers: (prev.customTrackers ?? []).filter((t) => t.id !== id),
    }));
    showToast(`Deleted “${previous.title}”`, () => {
      mutateJournal((prev) => ({
        ...prev,
        customTrackers: [...(prev.customTrackers ?? []), previous],
      }));
    });
  };

  const handleToggleTrackerKey = (trackerId: string, dKey: string, keyId: string) => {
    if (!canLogDate(dKey)) {
      showToast('You can only log today, yesterday, or 2 days ago');
      return;
    }
    mutateJournal((prev) => ({
      ...prev,
      customTrackers: (prev.customTrackers ?? []).map((t) => {
        if (t.id !== trackerId) return t;
        const cur = t.logs[dKey] ?? [];
        const has = cur.includes(keyId);
        let nextSel: string[];
        if (t.multiSelect) {
          nextSel = has ? cur.filter((id) => id !== keyId) : [...cur, keyId];
        } else {
          nextSel = has ? [] : [keyId];
        }
        const nextLogs = { ...t.logs };
        if (nextSel.length === 0) delete nextLogs[dKey];
        else nextLogs[dKey] = nextSel;
        return { ...t, logs: nextLogs };
      }),
    }));
  };

  const handleSaveNote = (note: StandaloneNote) => {
    mutateJournal((prev) => {
      const existing = prev.standaloneNotes ?? [];
      const idx = existing.findIndex((n) => n.id === note.id);
      const nextNotes =
        idx >= 0 ? existing.map((n) => (n.id === note.id ? note : n)) : [note, ...existing];
      return { ...prev, standaloneNotes: nextNotes };
    });
    showToast('Note saved');
  };

  const handleDeleteNote = (id: string) => {
    const previous = (activeJournal.standaloneNotes ?? []).find((n) => n.id === id);
    if (!previous) return;
    mutateJournal((prev) => ({
      ...prev,
      standaloneNotes: (prev.standaloneNotes ?? []).filter((n) => n.id !== id),
    }));
    showToast('Note deleted', () => {
      mutateJournal((prev) => ({
        ...prev,
        standaloneNotes: [previous, ...(prev.standaloneNotes ?? [])],
      }));
    });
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
    const previous = (activeJournal.streakRewards ?? []).find((r) => r.id === id);
    if (!previous) return;
    mutateJournal((prev) => ({
      ...prev,
      streakRewards: (prev.streakRewards ?? []).filter((r) => r.id !== id),
    }));
    showToast('Reward removed', () => {
      mutateJournal((prev) => ({
        ...prev,
        streakRewards: [previous, ...(prev.streakRewards ?? [])],
      }));
    });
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
        await navigator.share({ title: 'Pixel Diary Backup', files: [file] });
        showToast('Backup shared');
        return;
      }
    } catch {
      // fall through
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
      if (!parsed || typeof parsed !== 'object' || !parsed.days || typeof parsed.days !== 'object') {
        showToast('Invalid journal JSON file');
        return;
      }
      if (
        parsed.palette &&
        (!Array.isArray(parsed.palette) ||
          parsed.palette.length < MIN_MOODS ||
          parsed.palette.length > MAX_MOODS)
      ) {
        showToast('Invalid palette format in backup');
        return;
      }
      const previous = activeJournal;
      const palette = parsed.palette ?? [...DEFAULT_PALETTE];
      setPersonalJournal({
        version: 1,
        palette,
        moodLabels: getMoodLabels({ palette, moodLabels: parsed.moodLabels }),
        labels:
          Array.isArray(parsed.labels) && parsed.labels.length > 0
            ? parsed.labels.slice(0, MAX_HABITS)
            : [...DEFAULT_HABITS],
        days: parsed.days,
        standaloneNotes: Array.isArray(parsed.standaloneNotes) ? parsed.standaloneNotes : [],
        streakRewards: Array.isArray(parsed.streakRewards) ? parsed.streakRewards : [],
        customTrackers: Array.isArray(parsed.customTrackers) ? parsed.customTrackers : [],
      });
      showToast('Backup restored', () => setPersonalJournal(previous));
    } catch {
      showToast('Could not parse JSON file');
    }
  };

  const handleDeleteAllData = () => {
    const previous = activeJournal;
    setPersonalJournal(emptyJournal());
    showToast('All diary data deleted', () => setPersonalJournal(previous));
  };

  return (
    <div className="pd-shell">
      {/* Starting Interview / Onboarding Flow */}
      {!layout.onboardingComplete && (
        <OnboardingFlow
          initialName={layout.userName}
          initialPalette={activeJournal.palette}
          initialMoodLabels={getMoodLabels(activeJournal)}
          initialTheme={layout.theme}
          accentColor={layout.accentColor}
          theme={theme}
          onComplete={({ userName, palette, moodLabels, theme: pickedTheme }) => {
            setPersonalJournal((prev) => ({ ...prev, palette, moodLabels }));
            setLayout((prev) => ({
              ...prev,
              userName,
              theme: pickedTheme,
              onboardingComplete: true,
            }));
            setTab('today');
            showToast(userName ? `Welcome, ${userName}!` : 'You’re all set!');
          }}
          onSkip={() => {
            setLayout((prev) => ({ ...prev, onboardingComplete: true }));
          }}
        />
      )}

      {/* Tablet / Desktop Navigation Rail (>= 600px) */}
      <aside className="pd-rail" aria-label="Primary navigation">
        <div className="pd-rail-logo" title="Pixel Diary">
          <AppLogo size={32} />
        </div>
        <nav className="pd-rail-nav">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                className={`pd-rail-item ${active ? 'is-active' : ''}`}
                style={{ color: active ? layout.accentColor : theme.muted }}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  triggerHaptic();
                  setTab(id);
                }}
              >
                <span
                  className="pd-rail-pill"
                  style={active ? { background: theme.pale } : undefined}
                >
                  <Icon size={20} />
                </span>
                <span className="pd-rail-label">{label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="pd-app">
        <header className="pd-topbar">
          <div className="pd-brand">
            <span className="pd-topbar-logo">
              <AppLogo size={30} />
            </span>
            <div>
              <div className="pd-app-title">Pixel Diary</div>
              {!layout.compactHeader && (
                <div className="pd-app-sub">Private · Offline</div>
              )}
            </div>
          </div>

          <div className="pd-topbar-actions">
            <button
              type="button"
              className="pd-pill-btn pd-topbar-download"
              onClick={() => setTab('export')}
              aria-label="Download PDF, backup, or app"
              title="Download PDF, Backup & App"
            >
              <Download size={14} />
              <span>Download</span>
            </button>
            <button
              type="button"
              className="pd-pill-btn pd-tabular"
              style={{
                background: theme.pale,
                color: layout.accentColor,
                borderColor: 'transparent',
              }}
              onClick={() => setTab('awards')}
              aria-label={`${gStats.currentStreak} day streak. Open awards.`}
            >
              <Flame size={14} />
              <span>{gStats.currentStreak}d</span>
            </button>
          </div>
        </header>

        <main className="pd-main">
          {tab === 'today' && (
            <div className="pd-single-col">
              <TodayView
                dateKey={dateKey}
                onChangeDate={(k) => {
                  setDateKey(k);
                  setYear(Number(k.slice(0, 4)));
                }}
                journal={activeJournal}
                onUpdateDay={handleUpdateDay}
                onClearDay={handleClearDay}
                onToggleTrackerKey={handleToggleTrackerKey}
                onOpenNewTracker={() => {
                  setEditingTracker(null);
                  setTrackerModalOpen(true);
                }}
                onEditTracker={(trk) => {
                  setEditingTracker(trk);
                  setTrackerModalOpen(true);
                }}
                onOpenAwards={() => setTab('awards')}
                onShowToast={(msg) => showToast(msg)}
                layout={layout}
                theme={theme}
                onHaptic={triggerHaptic}
              />
            </div>
          )}

          {tab === 'year' && (
            <div className="pd-year-col">
              <YearGridView
                year={year}
                onChangeYear={setYear}
                selectedDateKey={dateKey}
                onSelectDay={(k) => {
                  triggerHaptic();
                  setDateKey(k);
                }}
                onEditDay={(k) => {
                  setDateKey(k);
                  setTab('today');
                }}
                onBackToToday={() => setTab('today')}
                onOpenDownload={() => setTab('export')}
                onOpenNewTracker={() => {
                  setEditingTracker(null);
                  setTrackerModalOpen(true);
                }}
                onEditTracker={(trk) => {
                  setEditingTracker(trk);
                  setTrackerModalOpen(true);
                }}
                onAddMoodKey={(label, color) => {
                  mutateJournal((prev) => {
                    if (prev.palette.length >= MAX_MOODS) return prev;
                    const labels = [...getMoodLabels(prev)];
                    const nextColor =
                      color ?? MOOD_COLOR_CHOICES[prev.palette.length % MOOD_COLOR_CHOICES.length];
                    return {
                      ...prev,
                      palette: [...prev.palette, nextColor],
                      moodLabels: [...labels, label.trim() || `Key ${prev.palette.length + 1}`],
                    };
                  });
                  showToast(`Added “${label}” key`);
                }}
                journal={activeJournal}
                layout={layout}
                theme={theme}
              />
            </div>
          )}

          {tab === 'notes' && (
            <div className="pd-single-col">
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
            </div>
          )}

          {tab === 'awards' && (
            <div className="pd-single-col">
              <AwardsView
                journal={activeJournal}
                onAddReward={handleAddReward}
                onClaimReward={handleClaimReward}
                onDeleteReward={handleDeleteReward}
                onPinWidget={handlePinWidget}
                layout={layout}
                theme={theme}
              />
            </div>
          )}

          {tab === 'export' && (
            <div className="pd-single-col">
              <ExportView
                year={year}
                onChangeYear={setYear}
                journal={activeJournal}
                layout={layout}
                theme={theme}
                isNative={isNative}
                canInstallPwa={Boolean(installPrompt)}
                onInstallPwa={handleInstallPwa}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onShowToast={(msg) => showToast(msg)}
              />
            </div>
          )}

          {tab === 'customize' && (
            <div className="pd-single-col">
              <CustomizeView
                layout={layout}
                onChangeLayout={setLayout}
                journal={activeJournal}
                onUpdatePalette={(idx, hex) =>
                  mutateJournal((prev) => {
                    const next = [...prev.palette];
                    next[idx] = hex;
                    return { ...prev, palette: next };
                  })
                }
                onUpdateMoodLabel={(idx, label) =>
                  mutateJournal((prev) => {
                    const labels = [...getMoodLabels(prev)];
                    labels[idx] = label;
                    return { ...prev, moodLabels: labels };
                  })
                }
                onAddMoodKey={(label, color) =>
                  mutateJournal((prev) => {
                    if (prev.palette.length >= MAX_MOODS) return prev;
                    const labels = [...getMoodLabels(prev)];
                    const nextColor =
                      color ?? MOOD_COLOR_CHOICES[prev.palette.length % MOOD_COLOR_CHOICES.length];
                    return {
                      ...prev,
                      palette: [...prev.palette, nextColor],
                      moodLabels: [...labels, label.trim() || `Key ${prev.palette.length + 1}`],
                    };
                  })
                }
                onRemoveMoodKey={(idx) =>
                  mutateJournal((prev) => {
                    if (prev.palette.length <= MIN_MOODS) return prev;
                    const nextPalette = prev.palette.filter((_, i) => i !== idx);
                    const nextLabels = getMoodLabels(prev).filter((_, i) => i !== idx);
                    const nextDays: Record<string, DayEntry> = {};
                    for (const [k, e] of Object.entries(prev.days)) {
                      let nextMood = e.mood;
                      if (nextMood === idx) nextMood = null;
                      else if (nextMood !== null && nextMood > idx) nextMood = nextMood - 1;
                      const updated = { ...e, mood: nextMood };
                      if (!isEntryEmpty(updated)) nextDays[k] = updated;
                    }
                    return { ...prev, palette: nextPalette, moodLabels: nextLabels, days: nextDays };
                  })
                }
                onApplyPalettePreset={(colors) => {
                  mutateJournal((prev) => ({
                    ...prev,
                    palette: [...colors],
                    moodLabels: [...MOODS],
                  }));
                  showToast('Mood colors updated');
                }}
                onUpdateHabitLabel={(idx, label) =>
                  mutateJournal((prev) => {
                    const next = [...prev.labels];
                    next[idx] = label;
                    return { ...prev, labels: next };
                  })
                }
                onAddHabit={(name) =>
                  mutateJournal((prev) => {
                    if (prev.labels.length >= MAX_HABITS) return prev;
                    return { ...prev, labels: [...prev.labels, name] };
                  })
                }
                onRemoveHabit={(idx) =>
                  mutateJournal((prev) => {
                    if (prev.labels.length <= 1) return prev;
                    const nextLabels = prev.labels.filter((_, i) => i !== idx);
                    const nextDays: Record<string, DayEntry> = {};
                    for (const [k, e] of Object.entries(prev.days)) {
                      const nextHabits = e.habits.filter((_, i) => i !== idx);
                      const updated = { ...e, habits: nextHabits };
                      if (!isEntryEmpty(updated)) nextDays[k] = updated;
                    }
                    return { ...prev, labels: nextLabels, days: nextDays };
                  })
                }
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onOpenExport={() => setTab('export')}
                onReplayOnboarding={() =>
                  setLayout((prev) => ({ ...prev, onboardingComplete: false }))
                }
                onDeleteAllData={handleDeleteAllData}
                onToggleReminder={async (enabled, time) => {
                  const res = await scheduleDailyReminder(enabled, time, gStats.currentStreak);
                  if (enabled && !res.granted) {
                    setLayout((prev) => ({ ...prev, reminderEnabled: false, reminderTime: time }));
                  } else {
                    setLayout((prev) => ({ ...prev, reminderEnabled: enabled, reminderTime: time }));
                  }
                  showToast(res.message);
                }}
                onTestReminder={async () => {
                  const ok = await sendTestNotification(gStats.currentStreak);
                  showToast(ok ? 'Test notification sent' : 'Enable notification permission first');
                }}
                theme={theme}
              />
            </div>
          )}
        </main>
      </div>

      {/* Custom Pixel Tracker Modal (Pixa-style) */}
      {trackerModalOpen && (
        <TrackerManager
          initial={editingTracker}
          accentColor={layout.accentColor}
          theme={theme}
          onSave={handleSaveTracker}
          onDelete={handleDeleteTracker}
          onClose={() => {
            setTrackerModalOpen(false);
            setEditingTracker(null);
          }}
        />
      )}

      {/* Undoable Toast Notification */}
      {toast && (
        <div className="pd-toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              className="pd-toast-undo"
              onClick={() => {
                toast.undo?.();
                dismissToast();
              }}
            >
              <Undo2 size={13} /> Undo
            </button>
          )}
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (< 600px) */}
      <nav className="pd-bottom-nav" aria-label="Primary navigation">
        {NAV_ITEMS.filter((i) => i.mobileVisible).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              className={`pd-nav-item ${active ? 'is-active' : ''}`}
              style={{ color: active ? layout.accentColor : theme.muted }}
              aria-current={active ? 'page' : undefined}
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
