import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, FlipHorizontal2, Grid3x3, Redo2, Trash2, Undo2 } from 'lucide-react';
import { getPixelDrawPalette, MOODS, PIXEL_COUNT, PIXEL_GRID_SIZE } from '../types';
import { emptyPixels } from '../utils';
import { getReadableInk, ThemeTokens } from '../themes';

interface PixelThumbProps {
  pixels: number[];
  moodPalette: [string, string, string, string, string];
  size?: number;
  className?: string;
}

/** Crisp 16x16 read-only pixel art thumbnail. */
export const PixelThumb: React.FC<PixelThumbProps> = ({
  pixels,
  moodPalette,
  size = 44,
  className,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const palette = getPixelDrawPalette(moodPalette);
    ctx.clearRect(0, 0, PIXEL_GRID_SIZE, PIXEL_GRID_SIZE);
    for (let i = 0; i < Math.min(PIXEL_COUNT, pixels.length); i++) {
      const idx = pixels[i];
      if (!idx || idx <= 0 || idx >= palette.length) continue;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(i % PIXEL_GRID_SIZE, Math.floor(i / PIXEL_GRID_SIZE), 1, 1);
    }
  }, [pixels, moodPalette]);

  return (
    <canvas
      ref={canvasRef}
      width={PIXEL_GRID_SIZE}
      height={PIXEL_GRID_SIZE}
      className={className}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        display: 'block',
      }}
      aria-label="Pixel drawing preview"
    />
  );
};

interface PixelCanvasProps {
  pixels?: number[];
  moodPalette: [string, string, string, string, string];
  onChange: (next: number[] | undefined) => void;
  onClearWithUndo?: (previous: number[]) => void;
  accentColor: string;
  theme: ThemeTokens;
  onHaptic?: () => void;
}

export const PixelCanvas: React.FC<PixelCanvasProps> = ({
  pixels,
  moodPalette,
  onChange,
  onClearWithUndo,
  accentColor,
  theme,
  onHaptic,
}) => {
  const palette = getPixelDrawPalette(moodPalette);
  const current = pixels && pixels.length === PIXEL_COUNT ? pixels : emptyPixels();
  const hasAnyInk = current.some((v) => v !== 0);

  const [colorIdx, setColorIdx] = useState<number>(6); // Ink by default
  const [mirrorX, setMirrorX] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [undoStack, setUndoStack] = useState<number[][]>([]);
  const [redoStack, setRedoStack] = useState<number[][]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const strokeStartRef = useRef<number[] | null>(null);
  const workingRef = useRef<number[]>(current);

  useEffect(() => {
    workingRef.current = current;
  }, [current]);

  // Reset undo stacks if external entry switches to a completely different array reference
  const prevLenRef = useRef<string>('');
  useEffect(() => {
    const sig = pixels ? `${pixels.length}:${pixels[0]}:${pixels[255]}` : 'empty';
    if (prevLenRef.current && prevLenRef.current !== sig && !drawingRef.current) {
      // Keep local undo lightweight; no aggressive clearing on own edits
    }
    prevLenRef.current = sig;
  }, [pixels]);

  const drawCanvas = useCallback(
    (data: number[]) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const scale = 16; // internal 256x256 buffer for crisp edges
      const cell = scale;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle checkerboard background so empty cells read clearly in light & dark mode
      for (let y = 0; y < PIXEL_GRID_SIZE; y++) {
        for (let x = 0; x < PIXEL_GRID_SIZE; x++) {
          const isAlt = (x + y) % 2 === 0;
          ctx.fillStyle = isAlt ? theme.card : theme.cardAlt;
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }

      // Draw pixels
      for (let i = 0; i < PIXEL_COUNT; i++) {
        const val = data[i];
        if (!val || val <= 0 || val >= palette.length) continue;
        const x = i % PIXEL_GRID_SIZE;
        const y = Math.floor(i / PIXEL_GRID_SIZE);
        ctx.fillStyle = palette[val];
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }

      // Subtle pixel grid lines
      if (showGrid) {
        ctx.strokeStyle = theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(34,30,40,0.08)';
        ctx.lineWidth = 1;
        for (let i = 1; i < PIXEL_GRID_SIZE; i++) {
          const p = i * cell + 0.5;
          ctx.beginPath();
          ctx.moveTo(p, 0);
          ctx.lineTo(p, canvas.height);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, p);
          ctx.lineTo(canvas.width, p);
          ctx.stroke();
        }
      }
    },
    [palette, showGrid, theme]
  );

  useEffect(() => {
    drawCanvas(current);
  }, [current, drawCanvas]);

  const getCellIndex = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * PIXEL_GRID_SIZE);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * PIXEL_GRID_SIZE);
    if (x < 0 || x >= PIXEL_GRID_SIZE || y < 0 || y >= PIXEL_GRID_SIZE) return null;
    return y * PIXEL_GRID_SIZE + x;
  };

  const paintAt = (idx: number) => {
    const next = [...workingRef.current];
    let changed = false;
    if (next[idx] !== colorIdx) {
      next[idx] = colorIdx;
      changed = true;
    }
    if (mirrorX) {
      const x = idx % PIXEL_GRID_SIZE;
      const y = Math.floor(idx / PIXEL_GRID_SIZE);
      const mx = PIXEL_GRID_SIZE - 1 - x;
      const mIdx = y * PIXEL_GRID_SIZE + mx;
      if (next[mIdx] !== colorIdx) {
        next[mIdx] = colorIdx;
        changed = true;
      }
    }
    if (changed) {
      workingRef.current = next;
      drawCanvas(next);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const idx = getCellIndex(e);
    if (idx === null) return;
    drawingRef.current = true;
    strokeStartRef.current = [...workingRef.current];
    paintAt(idx);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const idx = getCellIndex(e);
    if (idx === null) return;
    paintAt(idx);
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const before = strokeStartRef.current;
    const after = workingRef.current;
    strokeStartRef.current = null;
    if (before && before.some((v, i) => v !== after[i])) {
      setUndoStack((prev) => [...prev.slice(-19), before]);
      setRedoStack([]);
      onHaptic?.();
      onChange(after.some((v) => v !== 0) ? [...after] : undefined);
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, [...current]]);
    setUndoStack((u) => u.slice(0, -1));
    onHaptic?.();
    onChange(previous.some((v) => v !== 0) ? previous : undefined);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, [...current]]);
    setRedoStack((r) => r.slice(0, -1));
    onHaptic?.();
    onChange(next.some((v) => v !== 0) ? next : undefined);
  };

  const handleClear = () => {
    if (!hasAnyInk) return;
    const snapshot = [...current];
    setUndoStack((u) => [...u.slice(-19), snapshot]);
    setRedoStack([]);
    onHaptic?.();
    onChange(undefined);
    onClearWithUndo?.(snapshot);
  };

  return (
    <div className="pd-canvas-wrap">
      {/* Toolbar */}
      <div className="pd-canvas-toolbar">
        <div className="pd-canvas-tool-group">
          <button
            type="button"
            className="pd-icon-btn-sm"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            aria-label="Undo pixel stroke"
            title="Undo"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="pd-icon-btn-sm"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            aria-label="Redo pixel stroke"
            title="Redo"
          >
            <Redo2 size={14} />
          </button>
          <button
            type="button"
            className="pd-icon-btn-sm"
            style={
              mirrorX
                ? { background: theme.pale, color: accentColor, borderColor: accentColor }
                : undefined
            }
            onClick={() => setMirrorX((v) => !v)}
            aria-label="Toggle horizontal mirror symmetry"
            aria-pressed={mirrorX}
            title="Mirror X"
          >
            <FlipHorizontal2 size={14} />
          </button>
          <button
            type="button"
            className="pd-icon-btn-sm"
            style={
              showGrid
                ? { background: theme.pale, color: accentColor, borderColor: accentColor }
                : undefined
            }
            onClick={() => setShowGrid((v) => !v)}
            aria-label="Toggle pixel grid lines"
            aria-pressed={showGrid}
            title="Grid lines"
          >
            <Grid3x3 size={14} />
          </button>
        </div>

        <button
          type="button"
          className="pd-btn-sm"
          onClick={handleClear}
          disabled={!hasAnyInk}
          style={{ opacity: hasAnyInk ? 1 : 0.4 }}
          aria-label="Clear pixel drawing"
        >
          <Trash2 size={13} /> Clear
        </button>
      </div>

      {/* Interactive Canvas */}
      <div className="pd-canvas-stage" style={{ borderColor: theme.line }}>
        <canvas
          ref={canvasRef}
          width={256}
          height={256}
          className="pd-pixel-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          aria-label="16 by 16 pixel drawing canvas"
          role="img"
        />
      </div>

      {/* Color Palette Row */}
      <div className="pd-canvas-palette" role="radiogroup" aria-label="Pixel brush color">
        <button
          type="button"
          className={`pd-swatch-btn ${colorIdx === 0 ? 'is-selected' : ''}`}
          style={{
            background: theme.cardAlt,
            color: theme.ink,
            borderColor: colorIdx === 0 ? accentColor : theme.line,
          }}
          onClick={() => setColorIdx(0)}
          aria-label="Eraser"
          aria-checked={colorIdx === 0}
          role="radio"
          title="Eraser"
        >
          <Eraser size={14} />
        </button>
        {palette.slice(1).map((hex, i) => {
          const idx = i + 1;
          const active = colorIdx === idx;
          const label = i < 5 ? `${MOODS[i]} mood color` : `Color ${idx}`;
          return (
            <button
              key={idx}
              type="button"
              className={`pd-swatch-btn ${active ? 'is-selected' : ''}`}
              style={{
                background: hex,
                color: getReadableInk(hex),
                borderColor: active ? theme.ink : 'rgba(0,0,0,0.14)',
              }}
              onClick={() => setColorIdx(idx)}
              aria-label={label}
              aria-checked={active}
              role="radio"
              title={label}
            >
              {active && <span className="pd-swatch-dot" style={{ background: getReadableInk(hex) }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
