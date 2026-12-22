use crate::{model::*, paint::*, Dialog, Diary};
use chrono::Datelike;
use eframe::egui::*;

impl Diary {
    fn shade(&self, i: usize) -> C {
        if self.metric == Metric::Mood {
            return color(self.journal().palette[i]);
        }
        let t = if self.metric == Metric::Habits {
            [0, 1, 3, 4][i]
        } else {
            i
        };
        color(
            [
                [221, 214, 252],
                [191, 177, 246],
                [155, 132, 232],
                [119, 93, 207],
                [80, 54, 161],
            ][t],
        )
    }
    pub fn calendar(&mut self, ui: &Ui, p: Pos2) {
        let year = self.day.year();
        let stats = self.journal().stats(year);
        let banner = rect(p, 800., 128.);
        Image::new((self.art.id(), banner.size()))
            .corner_radius(18.)
            .paint_at(ui, banner);
        if arrow(ui, p + vec2(41., 46.), false, "prevyear") {
            self.year(-1);
        }
        center(ui, p + vec2(126., 46.), year, 43., true, INK);
        if arrow(ui, p + vec2(211., 46.), true, "nextyear") {
            self.year(1);
        }
        let total = grid(year).count();
        txt(
            ui,
            p + vec2(28., 87.),
            format!("{} of {} days logged", stats.total, total),
            16.,
            true,
            INK,
        );
        let bar = rect(p + vec2(28., 104.), 196., 5.);
        fill(ui, bar, 3, C::from_rgb(214, 207, 240));
        if stats.total > 0 {
            fill(
                ui,
                rect(
                    bar.min,
                    (196. * stats.total as f32 / total as f32).max(4.),
                    5.,
                ),
                3,
                ACCENT,
            );
        }
        let g = p + vec2(0., 144.);
        card(ui, rect(g, 800., 432.));
        let mut x = 22.;
        for (m, w) in Metric::ALL.into_iter().zip([77., 77., 88., 128., 84.]) {
            let r = rect(g + vec2(x, 16.), w, 33.);
            let res = hit(ui, r, m.title());
            if res.clicked() {
                self.metric = m;
            }
            let active = self.metric == m;
            if active || res.hovered() {
                fill(ui, r, 9, if active { PALE } else { BG });
            }
            center(
                ui,
                r.center(),
                m.title(),
                15.,
                true,
                if active { ACCENT } else { MUTED },
            );
            x += w + 3.;
        }
        if button(
            ui,
            rect(g + vec2(666., 16.), 110., 33.),
            "Edit palette",
            false,
        ) {
            self.dialog = Some(Dialog::Settings);
        }
        let cell =
            |row: usize, col: usize| g + vec2(66. + 23. * col as f32, 86. + 24. * row as f32);
        for col in 0..31 {
            let active = self.day.day0() as usize == col;
            center(
                ui,
                cell(0, col) + vec2(9.5, -17.),
                col + 1,
                12.5,
                active,
                if active { ACCENT } else { MUTED },
            );
        }
        for (row, m) in MONTHS.iter().enumerate() {
            let active = self.day.month0() as usize == row;
            txt(
                ui,
                cell(row, 0) + vec2(-43., 9.5),
                m,
                14.,
                true,
                if active { ACCENT } else { MUTED },
            );
        }
        // A date key remains stable even when a different metric is selected.
        for (row, col, d) in grid(year) {
            let r = rect(cell(row, col), 19., 19.);
            let e = self.journal().days.get(&d);
            let bucket = e.and_then(|e| self.metric.bucket(e));
            fill(ui, r, 4, bucket.map(|i| self.shade(i)).unwrap_or(BLANK));
            if e.is_some() && bucket.is_none() {
                ui.painter().circle_filled(r.center(), 2., MUTED);
            }
            let res = hit(ui, r.expand(1.5), d);
            if d == self.day || res.hovered() {
                edge(
                    ui,
                    r.expand(2.),
                    6,
                    2.,
                    if d == self.day { ACCENT } else { INK },
                );
            } else if d == self.today {
                edge(ui, r, 4, 1.5, ACCENT);
            }
            if res.hovered() {
                let value = match (self.metric, e, bucket) {
                    (Metric::Sleep, Some(e), Some(_)) => hours(e.sleep.unwrap()),
                    (_, _, Some(i)) => self.metric.legend()[i].to_owned(),
                    (_, None, _) => "No entry".into(),
                    _ => "Not logged".into(),
                };
                res.clone().on_hover_text(format!(
                    "{}  ·  {}  ·  {}",
                    d.format("%a, %d %b"),
                    self.metric.title(),
                    value
                ));
            }
            if res.clicked() {
                self.day = d;
            }
        }
        stroke(ui, g + vec2(24., 381.), g + vec2(776., 381.), 1., LINE);
        for (i, label) in self.metric.legend().iter().enumerate() {
            let a = g + vec2(25. + 113. * i as f32, 406.);
            fill(ui, rect(a - vec2(0., 7.), 14., 14.), 4, self.shade(i));
            txt(ui, a + vec2(21., 0.), label, 14., false, INK);
        }
        fill(ui, rect(g + vec2(663., 399.), 14., 14.), 4, BLANK);
        txt(ui, g + vec2(684., 406.), "Not logged", 14., false, MUTED);
        let base = p + vec2(0., 592.);
        card(ui, rect(base, 800., 100.));
        let mut top = "—";
        let mut most = 0;
        for (i, &n) in stats.moods.iter().enumerate() {
            if n > most {
                most = n;
                top = MOODS[i];
            }
        }
        let values = [
            (
                "Best streak",
                format!(
                    "{} day{}",
                    stats.streak,
                    if stats.streak == 1 { "" } else { "s" }
                ),
            ),
            (
                "Average sleep",
                stats
                    .sleep
                    .map(|h| format!("{h:.1} h"))
                    .unwrap_or_else(|| "—".into()),
            ),
            ("Top mood", top.to_string()),
        ];
        for (i, (label, value)) in values.iter().enumerate() {
            let a = base + vec2(26. + i as f32 * 185., 0.);
            if i > 0 {
                stroke(ui, a + vec2(-24., 22.), a + vec2(-24., 78.), 1., LINE);
            }
            txt(ui, a + vec2(0., 31.), label, 14., false, MUTED);
            txt(ui, a + vec2(0., 63.), value, 23., true, INK);
        }
        let a = base + vec2(550., 31.);
        txt(ui, a, "Mood mix", 14., false, MUTED);
        let n: usize = stats.moods.iter().sum();
        let mut offset = 0.;
        for (i, name) in MOODS.iter().enumerate() {
            let w = if n == 0 {
                44.
            } else {
                220. * stats.moods[i] as f32 / n as f32
            };
            if w > 0. {
                let col = if n == 0 {
                    BLANK
                } else {
                    color(self.journal().palette[i])
                };
                let r = rect(a + vec2(offset, 24.), (w - 2.).max(1.), 15.);
                fill(ui, r, 3, col);
                ui.interact(r, ui.id().with(("mix", i)), Sense::hover())
                    .on_hover_text(format!("{} · {} days", name, stats.moods[i]));
            }
            offset += w;
        }
    }
}
