#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]
mod art;
mod calendar;
mod daily;
mod model;
mod paint;
mod store;

use chrono::{Local, NaiveDate as Date};
use eframe::egui::*;
use model::*;
use paint::*;
use std::time::Duration;
use store::Store;

const FULL: Vec2 = vec2(1240., 800.);
const MINI: Vec2 = vec2(360., 354.);
#[derive(Clone, Copy)]
enum Dialog {
    Settings,
    Clear,
}
struct Diary {
    store: Store,
    data: Journal,
    sample: Option<Journal>,
    today: Date,
    day: Date,
    metric: Metric,
    compact: bool,
    dialog: Option<Dialog>,
    art: TextureHandle,
    failure: Option<String>,
    backup_msg: String,
    previous: Option<Rect>,
    initial_fit: bool,
}
impl Diary {
    fn journal(&self) -> &Journal {
        self.sample.as_ref().unwrap_or(&self.data)
    }
    fn journal_mut(&mut self) -> &mut Journal {
        self.sample.as_mut().unwrap_or(&mut self.data)
    }
    fn save(&mut self) {
        if self.sample.is_none() {
            self.failure = self
                .store
                .save(&self.data, false)
                .err()
                .map(|e| e.to_string());
        }
    }
    fn toggle(&mut self, ctx: &Context) {
        use ViewportCommand as V;
        let zoom = ctx.zoom_factor();
        self.compact = !self.compact;
        if self.compact {
            self.day = self.today;
            self.previous = ctx.input(|i| {
                i.viewport().outer_rect.map(|r| {
                    Rect::from_min_size(
                        (r.min.to_vec2() * zoom).to_pos2(),
                        i.screen_rect().size() * zoom,
                    )
                })
            });
        }
        let full_size = self.previous.map_or_else(|| fit_screen(ctx), |r| r.size());
        ctx.send_viewport_cmd(V::Maximized(false));
        ctx.send_viewport_cmd(V::WindowLevel(if self.compact {
            WindowLevel::AlwaysOnTop
        } else {
            WindowLevel::Normal
        }));
        ctx.send_viewport_cmd(V::MinInnerSize(if self.compact {
            MINI / zoom
        } else {
            vec2(775., 500.) / zoom
        }));
        ctx.send_viewport_cmd(V::InnerSize(if self.compact {
            MINI / zoom
        } else {
            full_size / zoom
        }));
        if !self.compact {
            let pos = self.previous.map_or(pos2(28., 28.), |r| r.min);
            ctx.send_viewport_cmd(V::OuterPosition((pos.to_vec2() / zoom).to_pos2()));
        }
    }
    fn header(&mut self, ui: &Ui, p: Pos2) {
        logo(ui, p + vec2(0., 27.));
        txt(ui, p + vec2(44., 42.), "Year in Pixels", 26., true, INK);
        if self.sample.is_some() {
            if button(
                ui,
                rect(p + vec2(243., 24.), 174., 36.),
                "Exit sample journal",
                false,
            ) {
                self.sample = None;
                self.day = self.today;
            }
        } else if self.data.days.is_empty()
            && button(
                ui,
                rect(p + vec2(243., 24.), 157., 36.),
                "Try sample year",
                false,
            )
        {
            self.day = self.today;
            self.sample = Some(Journal::sample(self.today));
        }
        if button(ui, rect(p + vec2(873., 23.), 84., 38.), "Today", false) {
            self.day = self.today;
        }
        let r = rect(p + vec2(968., 23.), 161., 38.);
        let res = hit(ui, r, "desktop widget");
        fill(
            ui,
            r,
            10,
            if res.hovered() {
                C::from_rgb(87, 60, 169)
            } else {
                ACCENT
            },
        );
        let icon = rect(r.min + vec2(16., 11.), 18., 16.);
        edge(ui, icon, 3, 1.6, WHITE);
        fill(ui, rect(icon.min + vec2(4., 7.), 7., 5.), 1, WHITE);
        txt(
            ui,
            r.left_center() + vec2(44., 0.),
            "Desktop widget",
            14.,
            true,
            WHITE,
        );
        if res.clicked() {
            self.toggle(ui.ctx());
        }
        let r = rect(p + vec2(1140., 23.), 40., 38.);
        let res = hit(ui, r, "settings").on_hover_text("Palette, habits and backups");
        fill(ui, r, 10, if res.hovered() { PALE } else { WHITE });
        edge(ui, r, 10, 1., LINE);
        sliders(ui, r.center());
        if res.clicked() {
            self.dialog = Some(Dialog::Settings);
        }
    }
    fn settings(&mut self, ui: &mut Ui) -> bool {
        ui.set_width(435.);
        ui.spacing_mut().interact_size.y = 28.;
        ui.spacing_mut().item_spacing = vec2(10., 11.);
        ui.heading("Personalise your journal");
        ui.label("Choose a colour for each mood.");
        let palette = &mut self.journal_mut().palette;
        let old = *palette;
        ui.horizontal(|ui| {
            for i in 0..5 {
                ui.vertical(|ui| {
                    ui.set_width(75.);
                    ui.label(MOODS[i]);
                    ui.spacing_mut().interact_size = vec2(65., 28.);
                    ui.color_edit_button_srgb(&mut palette[i]);
                });
            }
        });
        if ui.button("Reset colours").clicked() {
            *palette = COLORS;
        }
        if *palette != old {
            self.save();
        }
        ui.separator();
        ui.strong("Daily habits");
        ui.label("Edit the names below to update habits across all years.");
        let sample = self.sample.is_some();
        ui.horizontal(|ui| {
            for i in 0..3 {
                if ui
                    .add(
                        TextEdit::singleline(&mut self.journal_mut().labels[i])
                            .id(Id::new(("label", sample, i)))
                            .background_color(BG)
                            .margin(Margin::symmetric(7, 6))
                            .hint_text(format!("Habit {}", i + 1))
                            .desired_width(121.)
                            .char_limit(10),
                    )
                    .changed()
                {
                    self.save();
                }
            }
        });
        ui.separator();
        if self.sample.is_none() {
            ui.strong("Local storage");
            ui.label(self.store.dir.display().to_string());
            ui.horizontal(|ui| {
                if ui.button("Copy folder path").clicked() {
                    ui.ctx().copy_text(self.store.dir.display().to_string());
                    self.backup_msg = "Folder path copied.".into();
                }
                if ui.button("Create backup").clicked() {
                    self.backup_msg = match self.store.save(&self.data, true) {
                        Ok(()) => "Backup saved in the journal folder.".into(),
                        Err(e) => format!("Backup failed. {e}"),
                    };
                }
            });
            if !self.backup_msg.is_empty() {
                ui.label(&self.backup_msg);
            }
        } else {
            ui.label("The sample journal is temporary. Your personal data stays separate.");
        }
        ui.separator();
        ui.horizontal(|ui| {
            if ui
                .button(if self.sample.is_some() {
                    "Exit sample journal"
                } else {
                    "Try sample year"
                })
                .clicked()
            {
                self.sample = if self.sample.is_some() {
                    None
                } else {
                    Some(Journal::sample(self.today))
                };
                self.day = self.today;
                return true;
            }
            ui.add_sized(
                [125., 32.],
                Button::new(RichText::new("Done").color(WHITE)).fill(ACCENT),
            )
            .clicked()
        })
        .inner
    }
    fn dialogs(&mut self, ctx: &Context) {
        if let Some(err) = self.failure.clone() {
            if ctx.input(|i| i.viewport().close_requested()) {
                ctx.send_viewport_cmd(ViewportCommand::CancelClose);
            }
            Modal::new(Id::new("error")).show(ctx, |ui| {
                ui.set_width(284.);
                ui.heading("Changes are unsaved");
                ui.label(err);
                ui.label("Check your disk space and folder permissions.");
                if ui.button("Retry save").clicked() {
                    self.save();
                }
                if ui.button("Quit and lose unsaved changes").clicked() {
                    self.failure = None;
                    ctx.send_viewport_cmd(ViewportCommand::Close);
                }
            });
            return;
        }
        if let Some(which) = self.dialog {
            let result = Modal::new(Id::new("dialog"))
                .frame(Frame::new().fill(WHITE).inner_margin(24).corner_radius(17))
                .show(ctx, |ui| match which {
                    Dialog::Settings => self.settings(ui),
                    Dialog::Clear => {
                        ui.heading(format!("Clear {}?", self.day.format("%d %B %Y")));
                        ui.label("This removes all metrics, habits and the note for this day.");
                        ui.add_space(10.);
                        ui.horizontal(|ui| {
                            if ui.button("Cancel").clicked() {
                                return true;
                            }
                            if ui.button("Clear entry").clicked() {
                                let d = self.day;
                                self.journal_mut().days.remove(&d);
                                self.save();
                                return true;
                            }
                            false
                        })
                        .inner
                    }
                });
            if result.inner || result.should_close() {
                self.dialog = None;
            }
        }
    }
}
// Reserve room for the title bar and desktop taskbar on smaller displays.
fn fit_screen(ctx: &Context) -> Vec2 {
    let zoom = ctx.zoom_factor();
    let monitor = ctx.input(|input| input.viewport().monitor_size);
    monitor.map_or(FULL, |size| {
        let limit = size * zoom - vec2(56., 110.);
        FULL * (limit.x / FULL.x).min(limit.y / FULL.y).clamp(0.625, 1.)
    })
}

impl eframe::App for Diary {
    fn update(&mut self, ctx: &Context, _: &mut eframe::Frame) {
        if self.initial_fit {
            self.initial_fit = false;
            let target = fit_screen(ctx);
            if !self.compact && target != FULL {
                ctx.send_viewport_cmd(ViewportCommand::InnerSize(target));
                ctx.send_viewport_cmd(ViewportCommand::OuterPosition(pos2(24., 30.)));
            }
        }
        let now = Local::now().date_naive();
        if self.today != now {
            if self.compact || self.day == self.today {
                self.day = now;
            }
            self.today = now;
        }
        ctx.request_repaint_after(Duration::from_secs(30));
        // Keep calendar cells square on high-DPI and smaller displays.
        let size = if self.compact { MINI } else { FULL };
        let screen = ctx.screen_rect();
        let scale = ctx.zoom_factor() * (screen.width() / size.x).min(screen.height() / size.y);
        if scale > 0.2 && (scale - ctx.zoom_factor()).abs() > 0.003 {
            ctx.set_zoom_factor(scale);
        }
        let p = screen.center() - size / 2.;
        CentralPanel::default()
            .frame(Frame::new().fill(if self.compact { WHITE } else { BG }))
            .show(ctx, |ui| {
                if self.compact {
                    self.daily(ui, p);
                } else {
                    self.header(ui, p + vec2(30., 0.));
                    self.calendar(ui, p + vec2(30., 82.));
                    self.daily(ui, p + vec2(850., 82.));
                }
            });
        self.dialogs(ctx);
    }
}

struct StartupError(String);
impl eframe::App for StartupError {
    fn update(&mut self, ctx: &Context, _: &mut eframe::Frame) {
        CentralPanel::default().show(ctx, |ui| {
            ui.heading("Could not open your journal");
            ui.label(&self.0);
            ui.label("The existing file was left unchanged.");
        });
    }
}
fn main() -> eframe::Result {
    let compact = std::env::args().any(|a| a == "--widget");
    let demo = std::env::args().any(|a| a == "--demo");
    let mut viewport = ViewportBuilder::default()
        .with_icon(art::icon())
        .with_inner_size(if compact { MINI } else { FULL })
        .with_min_inner_size(if compact { MINI } else { vec2(775., 500.) });
    if compact {
        viewport = viewport.with_always_on_top();
    }
    let options = eframe::NativeOptions {
        viewport,
        centered: true,
        ..Default::default()
    };
    eframe::run_native(
        "Pixel Diary · Year in Pixels",
        options,
        Box::new(move |cc| {
            let ctx = &cc.egui_ctx;
            fonts(ctx);
            let today = Local::now().date_naive();
            let (store, data) = match Store::open() {
                Ok(pair) => pair,
                Err(e) => return Ok(Box::new(StartupError(e.to_string()))),
            };
            Ok(Box::new(Diary {
                store,
                data,
                today,
                day: today,
                metric: Metric::Mood,
                compact,
                sample: demo.then(|| Journal::sample(today)),
                art: art::landscape(ctx),
                dialog: None,
                failure: None,
                backup_msg: String::new(),
                previous: None,
                initial_fit: true,
            }))
        }),
    )
}
