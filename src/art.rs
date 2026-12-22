//! Original low-resolution landscape. Rasterize once, then use nearest-neighbour
//! sampling so the little steps stay crisp at different window sizes.
use eframe::egui::{Color32 as C, ColorImage, Context, IconData, TextureHandle, TextureOptions};
fn rgb(v: u32) -> C {
    C::from_rgb((v >> 16) as u8, (v >> 8) as u8, v as u8)
}
fn mix(a: C, b: C, t: f32) -> C {
    let channel = |i: usize| (a[i] as f32 + (b[i] as f32 - a[i] as f32) * t.clamp(0., 1.)) as u8;
    C::from_rgb(channel(0), channel(1), channel(2))
}
pub fn landscape(ctx: &Context) -> TextureHandle {
    let mut im = ColorImage::new([410, 66], C::WHITE);
    let mut seed = 155u32;
    let mut rnd = |m| {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (seed as usize >> 10) % m
    };
    for x in 0..410i32 {
        for y in 0..66i32 {
            let dist = (((x - 286).pow(2) + (y - 29).pow(2)) as f32).sqrt();
            let mut sky = mix(rgb(0xa69ae8), rgb(0xffb1b2), y as f32 / 29.);
            sky = mix(sky, rgb(0xffdf9a), (y - 23) as f32 / 18.);
            sky = mix(sky, rgb(0xffe29b), 1. - dist / 48.);
            if dist < 10. {
                sky = rgb(0xfff9d7);
            }
            im[(x as usize, y as usize)] = sky;
        }
    }
    for (x, y) in [
        (217, 12),
        (313, 18),
        (359, 7),
        (160, 23),
        (256, 22),
        (193, 28),
    ] {
        for _ in 0..9 {
            let a = x + rnd(26);
            let b = y + rnd(4);
            for i in a..a + 4 + rnd(13) {
                im[(i, b)] = rgb(0xffd6c9);
            }
        }
    }
    for (x, y) in [(241, 16), (250, 13), (255, 18), (333, 10)] {
        for dx in 0usize..5 {
            im[(x + dx, y + usize::from((1..4).contains(&dx)))] = rgb(0x66517e);
        }
    }
    for x in 0..410 {
        let t = x as f32;
        let ridge =
            |freq: f32| ((t / freq).sin() + 0.38 * (t / 6.3).cos() + 0.2 * (t / 2.8).sin()).abs();
        let far = 41 - (ridge(22.) * 8.) as usize - rnd(2);
        let mid = 44 - (ridge(32.) * 6.) as usize - rnd(2);
        for y in far..47 {
            im[(x, y)] = rgb(0xbd87b4);
        }
        for y in mid..47 {
            im[(x, y)] = rgb(0x936eaf);
        }
        for y in 47..66 {
            let mut water = mix(rgb(0xffbdb6), rgb(0x8579cb), (y - 47) as f32 / 18.);
            if rnd(13) == 0 {
                water = rgb(0xffcabb);
            }
            if x.abs_diff(286) < rnd(y - 39) && rnd(4) > 0 {
                water = rgb(0xffecab);
            }
            im[(x, y)] = water;
        }
    }
    // Tree lines on opposing shores.
    for (layer, color) in [0x705799, 0x493d7a, 0x322c5a].into_iter().enumerate() {
        for x in 0usize..410 {
            let d = x.abs_diff(282);
            if d < 24 + layer * 38 {
                continue;
            }
            let y = (48 + layer * 8)
                .saturating_sub((d - 24 - layer * 38) / 5)
                .max(18);
            for j in y..=49 + layer * 8 {
                im[(x, j)] = rgb(color);
            }
            if rnd(4) == 0 {
                let h = 3 + rnd(4 + layer * 6) + if x >= 390 { 8 } else { 0 };
                for k in 0..h {
                    let w = (k % 5 + k / 2) / 3;
                    let row = (y + k).saturating_sub(h - 1);
                    for i in x.saturating_sub(w)..=(x + w).min(409) {
                        im[(i, row)] = rgb(color);
                    }
                }
            }
        }
    }
    for x in 0..220 {
        for y in 0..66 {
            let t = ((x as f32 - 75.) / 145.).clamp(0., 1.);
            im[(x, y)] = mix(rgb(0xeeeaff), im[(x, y)], t * t * (3. - 2. * t));
        }
    }
    ctx.load_texture("lake", im, TextureOptions::NEAREST)
}
pub fn icon() -> IconData {
    let mut rgba = Vec::new();
    for y in 0..64 {
        for x in 0..64 {
            let c = if (3..29).contains(&(x % 32)) && (3..29).contains(&(y % 32)) {
                rgb([0x7259cb, 0xf6ab77, 0x46beaa, 0xb59aea][x / 32 + 2 * (y / 32)])
            } else {
                C::TRANSPARENT
            };
            rgba.extend(c.to_array());
        }
    }
    IconData {
        rgba,
        width: 64,
        height: 64,
    }
}
