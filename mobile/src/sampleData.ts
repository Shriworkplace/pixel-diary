import { DEFAULT_HABITS, DEFAULT_PALETTE, JournalData, StandaloneNote, StreakReward } from './types';
import { toDateKey } from './utils';

const SAMPLE_SNIPPETS = [
  'A long walk at sunset and a few pages of a new book.',
  'Morning coffee on the balcony. Felt calm and focused.',
  'Wrapped up a tricky project ahead of schedule!',
  'Rainy afternoon, stayed indoors and cooked a warm meal.',
  'Good workout session, energy stayed steady all day.',
  'Quiet evening listening to music and sketching ideas.',
  'Caught up with an old friend over video call.',
  'Early night with zero screens before bed.',
];

export function createSampleJournal(year = new Date().getFullYear()): JournalData {
  const days: JournalData['days'] = {};
  const today = new Date();
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let m = 0; m < 12; m++) {
    const dim = new Date(year, m + 1, 0).getDate();
    for (let d = 1; d <= dim; d++) {
      const date = new Date(year, m, d);
      if (year === today.getFullYear() && date > today) continue;
      if (rand() < 0.11) continue; // natural gaps

      const r = rand();
      const mood = r < 0.24 ? 0 : r < 0.58 ? 1 : r < 0.80 ? 2 : r < 0.93 ? 3 : 4;
      const energy = Math.min(5, Math.max(1, 5 - mood + (rand() > 0.6 ? 0 : -1) + (rand() > 0.5 ? 1 : 0)));
      const productivity = Math.min(5, Math.max(1, 4 - Math.floor(mood / 2) + (rand() > 0.5 ? 1 : 0)));
      const sleep = Math.min(20, Math.max(10, Math.round((6.5 + rand() * 2.5) * 2)));
      const habits: [boolean, boolean, boolean] = [
        rand() > 0.3,
        rand() > 0.4,
        rand() > 0.5,
      ];
      const hasNote = rand() > 0.68 || toDateKey(date) === toDateKey(today);
      const note = hasNote ? SAMPLE_SNIPPETS[Math.floor(rand() * SAMPLE_SNIPPETS.length)] : '';

      days[toDateKey(date)] = {
        mood,
        energy,
        productivity,
        sleep,
        habits,
        note,
        tags: hasNote ? ['reflection'] : [],
      };
    }
  }

  const nowIso = new Date().toISOString();
  const standaloneNotes: StandaloneNote[] = [
    {
      id: 'sample-note-1',
      title: 'Things that lift my mood',
      content: '1. Morning sunlight for 15 minutes\n2. Walking without headphones\n3. Writing down 3 small wins before sleep.',
      tags: ['wellbeing', 'habits'],
      pinned: true,
      color: 'lavender',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-note-2',
      title: 'Reading list & ideas',
      content: 'Keep evenings screen-free after 9:30 PM. Finish the current chapter before checking messages.',
      tags: ['reading', 'focus'],
      pinned: false,
      color: 'mint',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const streakRewards: StreakReward[] = [
    {
      id: 'sample-reward-1',
      title: 'Iced coffee & pastry treat',
      targetDays: 7,
      icon: '☕',
      claimedAt: null,
      createdAt: nowIso,
    },
    {
      id: 'sample-reward-2',
      title: 'Buy a new book from wishlist',
      targetDays: 21,
      icon: '📚',
      claimedAt: null,
      createdAt: nowIso,
    },
  ];

  return {
    version: 1,
    palette: [...DEFAULT_PALETTE],
    labels: [...DEFAULT_HABITS],
    days,
    standaloneNotes,
    streakRewards,
  };
}
