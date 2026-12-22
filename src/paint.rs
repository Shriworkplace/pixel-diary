use eframe::egui::*;
pub type C = Color32;
pub const INK: C = C::from_rgb(42, 39, 64);
pub const MUTED: C = C::from_rgb(106, 105, 127);
pub const ACCENT: C = C::from_rgb(104, 77, 190);
pub const PALE: C = C::from_rgb(240, 236, 254);
pub const LINE: C = C::from_rgb(230, 229, 239);
pub const BLANK: C = C::from_rgb(237, 237, 244);
pub const BG: C = C::from_rgb(247, 247, 252);
pub const WHITE: C = C::WHITE;
pub fn fonts(ctx: &Context) {
    let mut fonts = FontDefinitions::default();
    for (key, bytes, family) in [
        (
            "dm",
            include_bytes!("../assets/DMSans_400Regular.ttf").as_slice(),
            FontFamily::Proportional,
        ),
        (
            "bold",
            include_bytes!("../assets/DMSans_700Bold.ttf").as_slice(),
            FontFamily::Name("bold".into()),
        ),
    ] {
        fonts
            .font_data
            .insert(key.into(), FontData::from_static(bytes).into());
        let mut names = fonts.families[&FontFamily::Proportional].clone();
        names.insert(0, key.into());
        fonts.families.insert(family, names);
    }
    ctx.set_fonts(fonts);
    ctx.set_visuals(Visuals::light());
    ctx.style_mut(|s| {
        s.visuals.selection.bg_fill = C::from_rgb(205, 194, 252);
        s.visuals.selection.stroke = Stroke::new(1.5, ACCENT);
        s.visuals.override_text_color = Some(INK);
        s.text_styles
            .insert(TextStyle::Body, FontId::proportional(15.));
        s.text_styles
            .insert(TextStyle::Button, FontId::proportional(15.));
    });
    ctx.options_mut(|o| o.zoom_with_keyboard = false);
}
pub fn font(sz: f32, b: bool) -> FontId {
    FontId::new(
        sz,
        if b {
            FontFamily::Name("bold".into())
        } else {
            FontFamily::Proportional
        },
    )
}
pub fn rect(p: Pos2, w: f32, h: f32) -> Rect {
    Rect::from_min_size(p, vec2(w, h))
}
pub fn fill(ui: &Ui, r: Rect, round: u8, c: C) {
    ui.painter().rect_filled(r, round, c);
}
pub fn edge(ui: &Ui, r: Rect, round: u8, width: f32, c: C) {
    ui.painter()
        .rect_stroke(r, round, Stroke::new(width, c), StrokeKind::Inside);
}
pub fn card(ui: &Ui, r: Rect) {
    fill(ui, r.translate(vec2(0., 3.)), 19, C::from_black_alpha(5));
    fill(ui, r, 19, WHITE);
    edge(ui, r, 19, 1., LINE);
}
pub fn txt(ui: &Ui, p: Pos2, s: impl ToString, sz: f32, b: bool, c: C) {
    ui.painter()
        .text(p, Align2::LEFT_CENTER, s.to_string(), font(sz, b), c);
}
pub fn center(ui: &Ui, p: Pos2, s: impl ToString, sz: f32, b: bool, c: C) {
    ui.painter()
        .text(p, Align2::CENTER_CENTER, s.to_string(), font(sz, b), c);
}
pub fn stroke(ui: &Ui, a: Pos2, b: Pos2, w: f32, c: C) {
    ui.painter().line_segment([a, b], Stroke::new(w, c));
}
pub fn hit(ui: &Ui, r: Rect, key: impl std::hash::Hash) -> Response {
    let res = ui
        .interact(r, ui.id().with(key), Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand);
    if res.has_focus() && ui.input(|i| i.modifiers.any() || i.pointer.hover_pos().is_none()) {
        edge(ui, r.expand(2.), 6, 1., ACCENT);
    }
    res
}
pub fn arrow(ui: &Ui, p: Pos2, right: bool, key: &str) -> bool {
    let r = Rect::from_center_size(p, vec2(29., 29.));
    let res = hit(ui, r, key);
    fill(ui, r, 9, if res.hovered() { PALE } else { WHITE });
    edge(ui, r, 9, 1., LINE);
    let d = if right { 1. } else { -1. };
    for s in [-1., 1.] {
        stroke(
            ui,
            p + vec2(-2. * d, s * 4.),
            p + vec2(2. * d, 0.),
            1.8,
            INK,
        );
    }
    res.clicked()
}
pub fn button(ui: &Ui, r: Rect, s: &str, primary: bool) -> bool {
    let res = hit(ui, r, s);
    let bg = match (primary, res.hovered()) {
        (true, true) => C::from_rgb(83, 57, 171),
        (true, false) => ACCENT,
        (false, true) => PALE,
        _ => WHITE,
    };
    fill(ui, r, 10, bg);
    if !primary {
        edge(ui, r, 10, 1., LINE);
    }
    center(
        ui,
        r.center(),
        s,
        14.,
        true,
        if primary { WHITE } else { INK },
    );
    res.clicked()
}
pub fn logo(ui: &Ui, p: Pos2) {
    for (i, c) in [
        [114, 89, 203],
        [246, 171, 119],
        [70, 190, 170],
        [181, 154, 234],
    ]
    .iter()
    .enumerate()
    {
        fill(
            ui,
            rect(
                p + vec2((i % 2) as f32 * 17., (i / 2) as f32 * 17.),
                14.,
                14.,
            ),
            4,
            C::from_rgb(c[0], c[1], c[2]),
        );
    }
}
pub fn color(rgb: [u8; 3]) -> C {
    C::from_rgb(rgb[0], rgb[1], rgb[2])
}
// Draw the expression in contrasting ink even for a user-defined dark colour.
pub fn face(ui: &Ui, p: Pos2, r: f32, i: usize, c: C) {
    let pen = if c.r() as usize * 3 + c.g() as usize * 6 + (c.b() as usize) > 1170 {
        INK
    } else {
        WHITE
    };
    let point = |x: f32, y: f32| p + vec2(x * r, y * r);
    ui.painter().circle_filled(p, r, c);
    ui.painter()
        .circle_stroke(p, r, Stroke::new(1., C::from_black_alpha(15)));
    let w = (r * 0.106).max(1.2);
    for sign in [-1., 1.] {
        let x = sign * 0.33;
        if i == 0 {
            for dx in [-0.12, 0.12] {
                stroke(ui, point(x, -0.27), point(x + dx, -0.13), w, pen);
            }
        } else {
            stroke(ui, point(x, -0.24), point(x, -0.11), w * 1.16, pen);
        }
        if i == 4 {
            stroke(
                ui,
                point(x - sign * 0.1, -0.47),
                point(x + sign * 0.13, -0.36),
                w * 0.82,
                pen,
            );
        }
    }
    let dy = [0.24, 0.14, 0., -0.12, -0.2][i];
    let width = [0.42, 0.32, 0.24, 0.27, 0.33][i];
    let pts = (0..=14)
        .map(|k| {
            let t = k as f32 / 7. - 1.;
            point(width * t, 0.29 + dy * (0.5 - t * t))
        })
        .collect();
    ui.painter().add(Shape::line(pts, Stroke::new(w, pen)));
}
pub fn check(ui: &Ui, p: Pos2, c: C) {
    stroke(ui, p + vec2(-4., 0.), p + vec2(-1., 3.), 1.8, c);
    stroke(ui, p + vec2(-1., 3.), p + vec2(5., -3.), 1.8, c);
}
pub fn sliders(ui: &Ui, p: Pos2) {
    for (i, x) in [-3., 4., -2.].into_iter().enumerate() {
        let a = p + vec2(0., (i as f32 - 1.) * 6.);
        stroke(ui, a - vec2(8., 0.), a + vec2(8., 0.), 1.6, INK);
        ui.painter()
            .circle(a + vec2(x, 0.), 2.2, WHITE, Stroke::new(1.5, INK));
    }
}
