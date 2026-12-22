//! The widget and full editor deliberately share the same input controls.
use crate::{model::*, paint::*, Dialog, Diary};
use chrono::Datelike;
use eframe::egui::*;

fn moods(ui: &Ui, p: Pos2, e: &mut Entry, palette: [[u8; 3]; 5]) {
    for (i, name) in MOODS.iter().enumerate() {
        let a = p + vec2(64. * i as f32, 0.);
        let r = rect(a, 58., 77.);
        let res = hit(ui, r, ("mood", i));
        let active = e.mood == Some(i);
        let c = color(palette[i]);
        if active || res.hovered() {
            fill(ui, r, 13, if active { PALE } else { BG });
            if active {
                edge(ui, r, 13, 1.6, ACCENT);
            }
        }
        face(ui, a + vec2(29., 28.), 19., i, c);
        center(
            ui,
            a + vec2(29., 60.),
            name,
            13.,
            true,
            if active { ACCENT } else { INK },
        );
        if res.clicked() {
            e.mood = if active { None } else { Some(i) };
        }
    }
}
fn metric(ui: &Ui, p: Pos2, label: &str, v: &mut Option<u8>) {
    txt(ui, p, label, 15., true, INK);
    for n in 1..=5 {
        let r = rect(p + vec2(118. + (n - 1) as f32 * 40., -15.), 36., 30.);
        let res = hit(ui, r, (label, n));
        let active = v.is_some_and(|i| i >= n);
        fill(
            ui,
            r,
            7,
            if active {
                ACCENT
            } else if res.hovered() {
                PALE
            } else {
                BLANK
            },
        );
        center(
            ui,
            r.center(),
            n,
            14.,
            true,
            if active { WHITE } else { MUTED },
        );
        if res.clicked() {
            *v = if *v == Some(n) { None } else { Some(n) };
        }
    }
}
fn sleep(ui: &Ui, p: Pos2, v: &mut Option<u8>) {
    txt(ui, p, "Sleep", 15., true, INK);
    let mid = p + vec2(216., 0.);
    let r = Rect::from_center_size(mid, vec2(114., 32.));
    let res = hit(ui, r, "sleep");
    center(
        ui,
        mid,
        v.map(hours).unwrap_or_else(|| "Set hours".into()),
        15.,
        true,
        ACCENT,
    );
    if res.clicked() {
        *v = if v.is_some() { None } else { Some(16) };
    }
    res.on_hover_text("Click to set 8 hours or clear. Adjust in 30 minute steps.");
    for (idx, dx) in [-80., 80.].into_iter().enumerate() {
        let a = mid + vec2(dx, 0.);
        let r = Rect::from_center_size(a, vec2(36., 30.));
        let res = hit(ui, r, ("sleep", idx));
        fill(ui, r, 7, if res.hovered() { PALE } else { BLANK });
        stroke(ui, a - vec2(5., 0.), a + vec2(5., 0.), 1.8, INK);
        if idx == 1 {
            stroke(ui, a - vec2(0., 5.), a + vec2(0., 5.), 1.8, INK);
        }
        if res.clicked() {
            *v = Some(match (*v, idx) {
                (None, 0) => 15,
                (None, _) => 16,
                (Some(n), 0) => n.saturating_sub(1),
                (Some(n), _) => (n + 1).min(48),
            });
        }
    }
}
fn habits(ui: &Ui, p: Pos2, e: &mut Entry, labels: &[String; 3]) {
    for (i, label) in labels.iter().enumerate() {
        let r = rect(p + vec2(107. * i as f32, 0.), 101., 34.);
        let res = hit(ui, r, ("habit", i));
        let active = e.habits[i];
        fill(
            ui,
            r,
            9,
            if active {
                PALE
            } else if res.hovered() {
                BG
            } else {
                WHITE
            },
        );
        edge(ui, r, 9, 1., if active { PALE } else { LINE });
        let a = r.left_center() + vec2(15., 0.);
        let sq = Rect::from_center_size(a, vec2(14., 14.));
        if active {
            fill(ui, sq, 4, ACCENT);
            check(ui, a, WHITE);
        } else {
            edge(ui, sq, 4, 1.2, MUTED);
        }
        let name = if label.trim().is_empty() {
            format!("Habit {}", i + 1)
        } else {
            label.clone()
        };
        let galley = ui
            .painter()
            .layout_no_wrap(name.clone(), font(13., true), INK);
        let textrect = rect(a + vec2(11., -13.), 70., 26.);
        ui.painter().with_clip_rect(textrect).galley(
            textrect.left_center() - vec2(0., galley.size().y * 0.5),
            galley,
            INK,
        );
        if res.clicked() {
            e.habits[i] = !active;
        }
        if res.hovered() {
            res.on_hover_text(name);
        }
    }
}
impl Diary {
    pub fn daily(&mut self, ui: &mut Ui, p: Pos2) {
        let compact = self.compact;
        if !compact {
            card(ui, rect(p, 360., 692.));
        }
        let a = p + vec2(23., 0.);
        if compact {
            txt(
                ui,
                a + vec2(0., 27.),
                self.day.format("%a, %d %b %Y"),
                18.,
                true,
                INK,
            );
            if button(ui, rect(a + vec2(213., 11.), 101., 32.), "Full year", true) {
                self.toggle(ui.ctx());
                return;
            }
        } else {
            if arrow(ui, a + vec2(260., 39.), false, "prevday") {
                self.step(false);
            }
            if arrow(ui, a + vec2(300., 39.), true, "nextday") {
                self.step(true);
            }
            let title = if self.day == self.today {
                "Today".to_owned()
            } else {
                self.day.format("%A").to_string()
            };
            txt(ui, a + vec2(0., 36.), title, 26., true, INK);
            let date = if self.day == self.today {
                self.day.format("%A, %d %B %Y")
            } else {
                self.day.format("%d %B %Y")
            };
            txt(ui, a + vec2(0., 66.), date, 15., false, MUTED);
            stroke(ui, a + vec2(0., 92.), a + vec2(314., 92.), 1., LINE);
            txt(
                ui,
                a + vec2(0., 121.),
                if self.day == self.today {
                    "How are you feeling?"
                } else {
                    "How did you feel?"
                },
                17.,
                true,
                INK,
            );
        }
        let old = self
            .journal()
            .days
            .get(&self.day)
            .cloned()
            .unwrap_or_default();
        let mut entry = old.clone();
        moods(
            ui,
            a + vec2(0., if compact { 53. } else { 144. }),
            &mut entry,
            self.journal().palette,
        );
        let y = if compact { 159. } else { 257. };
        let step = if compact { 40. } else { 47. };
        sleep(ui, a + vec2(0., y), &mut entry.sleep);
        metric(ui, a + vec2(0., y + step), "Energy", &mut entry.energy);
        metric(
            ui,
            a + vec2(0., y + 2. * step),
            "Productivity",
            &mut entry.productivity,
        );
        if !compact {
            stroke(ui, a + vec2(0., 387.), a + vec2(314., 387.), 1., LINE);
            txt(ui, a + vec2(0., 416.), "Daily habits", 17., true, INK);
            txt(
                ui,
                a + vec2(278., 416.),
                format!("{} / 3", entry.count()),
                14.,
                true,
                ACCENT,
            );
        }
        habits(
            ui,
            a + vec2(0., if compact { 274. } else { 439. }),
            &mut entry,
            &self.journal().labels,
        );
        if !compact {
            txt(ui, a + vec2(0., 509.), "Daily note", 17., true, INK);
            let r = rect(a + vec2(0., 531.), 314., 92.);
            fill(ui, r, 10, BG);
            edge(ui, r, 10, 1., LINE);
            let mut child = ui.new_child(UiBuilder::new().max_rect(r.shrink(10.)));
            ScrollArea::vertical()
                .id_salt(("scroll", self.day))
                .max_height(72.)
                .show(&mut child, |ui| {
                    ui.add(
                        TextEdit::multiline(&mut entry.note)
                            .id(Id::new(("note", self.day, self.sample.is_some())))
                            .desired_width(282.)
                            .desired_rows(3)
                            .char_limit(2000)
                            .frame(false)
                            .hint_text("A moment to remember…"),
                    );
                });
            if old != Entry::default()
                && button(ui, rect(a + vec2(227., 641.), 87., 31.), "Clear day", false)
            {
                self.dialog = Some(Dialog::Clear);
            }
        }
        if entry != old {
            let date = self.day;
            self.journal_mut().put(date, entry);
            self.save();
        }
        let b = a + vec2(0., if compact { 331. } else { 657. });
        let msg = if self.sample.is_some() {
            "Sample · Changes are temporary"
        } else if self.journal().days.contains_key(&self.day) {
            "Saved on this device"
        } else {
            "Saves automatically"
        };
        check(ui, b + vec2(6., 0.), ACCENT);
        txt(
            ui,
            b + vec2(21., 0.),
            msg,
            if compact || self.sample.is_some() {
                12.5
            } else {
                14.
            },
            false,
            MUTED,
        );
    }
    pub fn step(&mut self, next: bool) {
        if let Some(d) = if next {
            self.day.succ_opt()
        } else {
            self.day.pred_opt()
        } {
            if (1..=9999).contains(&d.year()) {
                self.day = d;
            }
        }
    }
    pub fn year(&mut self, offset: i32) {
        let year = self.day.year() + offset;
        if (1..=9999).contains(&year) {
            // Clamp Feb 29 to the final day of February in a non-leap year.
            self.day = self
                .day
                .with_year(year)
                .unwrap_or_else(|| self.day.with_day(28).unwrap().with_year(year).unwrap());
        }
    }
}
