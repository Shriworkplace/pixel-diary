import React, { useEffect, useRef } from 'react';

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function mix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  const c = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * c),
    Math.round(a[1] + (b[1] - a[1]) * c),
    Math.round(a[2] + (b[2] - a[2]) * c),
  ];
}

export const PixelLandscape: React.FC<{ className?: string }> = ({ className }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 410;
    const H = 66;
    const img = ctx.createImageData(W, H);
    const data = img.data;

    const setPx = (x: number, y: number, rgb: [number, number, number]) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const idx = (y * W + x) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    };

    let seed = 155;
    const rnd = (m: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return ((seed >>> 10) % m) | 0;
    };

    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        const dist = Math.hypot(x - 286, y - 29);
        let sky = mix(hexToRgb(0xa69ae8), hexToRgb(0xffb1b2), y / 29);
        sky = mix(sky, hexToRgb(0xffdf9a), (y - 23) / 18);
        sky = mix(sky, hexToRgb(0xffe29b), 1 - dist / 48);
        if (dist < 10) sky = hexToRgb(0xfff9d7);
        setPx(x, y, sky);
      }
    }

    const clouds: [number, number][] = [
      [217, 12], [313, 18], [359, 7], [160, 23], [256, 22], [193, 28],
    ];
    for (const [cx, cy] of clouds) {
      for (let k = 0; k < 9; k++) {
        const a = cx + rnd(26);
        const b = cy + rnd(4);
        const len = 4 + rnd(13);
        for (let i = a; i < a + len; i++) {
          setPx(i, b, hexToRgb(0xffd6c9));
        }
      }
    }

    for (const [bx, by] of [[241, 16], [250, 13], [255, 18], [333, 10]]) {
      for (let dx = 0; dx < 5; dx++) {
        setPx(bx + dx, by + (dx >= 1 && dx < 4 ? 1 : 0), hexToRgb(0x66517e));
      }
    }

    for (let x = 0; x < W; x++) {
      const t = x;
      const ridge = (freq: number) =>
        Math.abs(Math.sin(t / freq) + 0.38 * Math.cos(t / 6.3) + 0.2 * Math.sin(t / 2.8));
      const far = 41 - Math.floor(ridge(22) * 8) - rnd(2);
      const mid = 44 - Math.floor(ridge(32) * 6) - rnd(2);
      for (let y = far; y < 47; y++) setPx(x, y, hexToRgb(0xbd87b4));
      for (let y = mid; y < 47; y++) setPx(x, y, hexToRgb(0x936eaf));
      for (let y = 47; y < H; y++) {
        let water = mix(hexToRgb(0xffbdb6), hexToRgb(0x8579cb), (y - 47) / 18);
        if (rnd(13) === 0) water = hexToRgb(0xffcabb);
        if (Math.abs(x - 286) < rnd(Math.max(1, y - 39)) && rnd(4) > 0) {
          water = hexToRgb(0xffecab);
        }
        setPx(x, y, water);
      }
    }

    const layers: [number, number][] = [
      [0, 0x705799],
      [1, 0x493d7a],
      [2, 0x322c5a],
    ];
    for (const [layer, color] of layers) {
      const rgb = hexToRgb(color);
      for (let x = 0; x < W; x++) {
        const d = Math.abs(x - 282);
        if (d < 24 + layer * 38) continue;
        const y = Math.max(18, 48 + layer * 8 - Math.floor((d - 24 - layer * 38) / 5));
        for (let j = y; j <= 49 + layer * 8; j++) setPx(x, j, rgb);
        if (rnd(4) === 0) {
          const h = 3 + rnd(4 + layer * 6) + (x >= 390 ? 8 : 0);
          for (let k = 0; k < h; k++) {
            const w = Math.floor(((k % 5) + Math.floor(k / 2)) / 3);
            const row = Math.max(0, y + k - (h - 1));
            for (let i = Math.max(0, x - w); i <= Math.min(409, x + w); i++) {
              setPx(i, row, rgb);
            }
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={410}
      height={66}
      className={className}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
