//! Calendar and journal rules. No UI, filesystem or local clock dependencies.
use chrono::{Datelike, NaiveDate as Date};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub const MOODS: [&str; 5] = ["Great", "Good", "Okay", "Low", "Rough"];
pub const COLORS: [[u8; 3]; 5] = [
    [60, 191, 157],
    [155, 212, 122],
    [255, 207, 98],
    [255, 145, 121],
    [165, 143, 224],
];
pub const MONTHS: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Entry {
    pub mood: Option<usize>, // palette index, independent of the current RGB colours
    pub energy: Option<u8>,
    pub productivity: Option<u8>,
    pub sleep: Option<u8>, // half-hours. Zero hours differs from no measurement.
    pub habits: [bool; 3],
    pub note: String,
}
impl Entry {
    pub fn count(&self) -> usize {
        self.habits.iter().filter(|&&v| v).count()
    }
    fn valid(&self) -> bool {
        self.mood.is_none_or(|m| m < 5)
            && self.sleep.is_none_or(|n| n <= 48)
            && [self.energy, self.productivity]
                .into_iter()
                .flatten()
                .all(|n| (1..=5).contains(&n))
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Journal {
    pub version: u8,
    pub palette: [[u8; 3]; 5],
    pub labels: [String; 3],
    pub days: BTreeMap<Date, Entry>,
}
impl Default for Journal {
    fn default() -> Self {
        Self {
            version: 1,
            palette: COLORS,
            labels: ["Move", "Read", "Meditate"].map(String::from),
            days: BTreeMap::new(),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Metric {
    Mood,
    Sleep,
    Energy,
    Productivity,
    Habits,
}
impl Metric {
    pub const ALL: [Self; 5] = [
        Self::Mood,
        Self::Sleep,
        Self::Energy,
        Self::Productivity,
        Self::Habits,
    ];
    pub fn title(self) -> &'static str {
        match self {
            Self::Mood => "Mood",
            Self::Sleep => "Sleep",
            Self::Energy => "Energy",
            Self::Productivity => "Productivity",
            Self::Habits => "Habits",
        }
    }
    // All layers have a separate blank state for missing data.
    pub fn bucket(self, e: &Entry) -> Option<usize> {
        match self {
            Self::Mood => e.mood,
            Self::Energy => e.energy.map(|n| n as usize - 1),
            Self::Productivity => e.productivity.map(|n| n as usize - 1),
            Self::Sleep => e.sleep.map(|n| match n {
                0..=9 => 0,
                10..=11 => 1,
                12..=13 => 2,
                14..=15 => 3,
                _ => 4,
            }),
            Self::Habits => Some(e.count()),
        }
    }
    pub fn legend(self) -> &'static [&'static str] {
        match self {
            Self::Mood => &MOODS,
            Self::Sleep => &["< 5 h", "5–5.5 h", "6–6.5 h", "7–7.5 h", "8+ h"],
            Self::Habits => &["0 of 3", "1 of 3", "2 of 3", "3 of 3"],
            _ => &["1 / 5", "2 / 5", "3 / 5", "4 / 5", "5 / 5"],
        }
    }
}

pub fn hours(n: u8) -> String {
    format!("{} h", n as f32 / 2.)
}

// Iterate by calendar coordinates, not 24-hour timestamps. Invalid cells never
// become clickable, including February 29 in non-leap years.
pub fn grid(year: i32) -> impl Iterator<Item = (usize, usize, Date)> {
    (0..12).flat_map(move |row| {
        (0..31).filter_map(move |col| {
            Date::from_ymd_opt(year, row + 1, col + 1)
                .map(|date| (row as usize, col as usize, date))
        })
    })
}
pub struct Stats {
    pub total: usize,
    pub streak: usize,
    pub sleep: Option<f64>,
    pub moods: [usize; 5],
}
impl Journal {
    pub fn valid(&self) -> bool {
        self.version == 1
            && self
                .days
                .iter()
                .all(|(d, e)| (1..=9999).contains(&d.year()) && e.valid())
    }
    pub fn put(&mut self, date: Date, e: Entry) {
        if e == Entry::default() {
            self.days.remove(&date);
        } else {
            self.days.insert(date, e);
        }
    }
    pub fn stats(&self, year: i32) -> Stats {
        let mut s = Stats {
            total: 0,
            streak: 0,
            sleep: None,
            moods: [0; 5],
        };
        let (mut nights, mut sum, mut run) = (0, 0, 0usize);
        for (_, _, d) in grid(year) {
            if let Some(e) = self.days.get(&d) {
                s.total += 1;
                run += 1;
                s.streak = s.streak.max(run);
                if let Some(i) = e.mood {
                    s.moods[i] += 1;
                }
                if let Some(n) = e.sleep {
                    sum += n as usize;
                    nights += 1;
                }
            } else {
                run = 0;
            }
        }
        if nights > 0 {
            s.sleep = Some(sum as f64 / (2. * nights as f64));
        }
        s
    }
    // Example data stays in memory. Never insert sample days into personal files.
    pub fn sample(today: Date) -> Self {
        let mut j = Self::default();
        let mut seed = 781u32;
        let mut pick = |n| {
            seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
            (seed >> 8) % n
        };
        for (_, _, d) in grid(today.year()).take_while(|&(_, _, d)| d <= today) {
            if pick(17u32) == 0 && d != today {
                continue;
            }
            let mood = match pick(100) {
                0..=21 => 0,
                22..=57 => 1,
                58..=77 => 2,
                78..=90 => 3,
                _ => 4,
            };
            let mut e = Entry {
                mood: Some(mood),
                energy: Some(1 + pick(5) as u8),
                productivity: Some(1 + pick(5) as u8),
                sleep: Some(11 + pick(8) as u8),
                habits: [pick(2) == 0, pick(2) == 0, pick(2) == 0],
                note: String::new(),
            };
            if d == today {
                e = Entry {
                    mood: Some(0),
                    energy: Some(4),
                    productivity: Some(3),
                    sleep: Some(15),
                    habits: [true, true, false],
                    note: "A long walk at sunset and a few pages of a new book.".into(),
                };
            }
            j.put(d, e);
        }
        j
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn leap_centuries_and_short_months() {
        assert_eq!(grid(2000).count(), 366);
        assert_eq!(grid(2100).count(), 365);
        assert!(grid(2024).any(|(r, c, _)| (r, c) == (1, 28)));
        assert!(!grid(2026).any(|(r, c, _)| (r, c) == (3, 30)));
    }
    #[test]
    fn missing_is_distinct_from_zero() {
        let mut e = Entry::default();
        assert_eq!(Metric::Sleep.bucket(&e), None);
        e.sleep = Some(0);
        assert_eq!(Metric::Sleep.bucket(&e), Some(0));
        e.sleep = Some(16);
        assert_eq!(Metric::Sleep.bucket(&e), Some(4));
    }
    #[test]
    fn summaries_are_per_year() {
        let mut j = Journal::default();
        for d in ["2025-12-31", "2026-01-01", "2026-01-02", "2026-01-04"] {
            j.put(
                d.parse().unwrap(),
                Entry {
                    mood: Some(2),
                    ..Default::default()
                },
            );
        }
        let s = j.stats(2026);
        assert_eq!((s.total, s.streak, s.sleep, s.moods[2]), (3, 2, None, 3));
        j.put("2026-01-02".parse().unwrap(), Entry::default());
        assert_eq!(j.stats(2026).streak, 1);
    }
}

#[cfg(test)]
mod validation_tests {
    use super::*;

    #[test]
    fn validation_rejects_out_of_range_values() {
        let date = Date::from_ymd_opt(2025, 1, 1).unwrap();
        for invalid in [
            Entry {
                energy: Some(0),
                ..Default::default()
            },
            Entry {
                productivity: Some(6),
                ..Default::default()
            },
            Entry {
                sleep: Some(49),
                ..Default::default()
            },
            Entry {
                mood: Some(5),
                ..Default::default()
            },
        ] {
            let mut journal = Journal::default();
            journal.put(date, invalid);
            assert!(!journal.valid());
        }
    }

    #[test]
    fn sleep_average_skips_missing_nights_but_counts_zero() {
        let mut j = Journal::default();
        for (day, sleep) in [(1, None), (2, Some(0)), (3, Some(15))] {
            j.put(
                Date::from_ymd_opt(2026, 1, day).unwrap(),
                Entry {
                    mood: Some(0),
                    sleep,
                    ..Default::default()
                },
            );
        }
        assert_eq!(j.stats(2026).sleep, Some(3.75));
    }
}
