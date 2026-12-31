import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  CustomTracker,
  CustomTrackerKey,
  MOOD_COLOR_CHOICES,
  TRACKER_TEMPLATES,
} from '../types';
import { getReadableInk, ThemeTokens } from '../themes';

interface TrackerManagerProps {
  initial?: CustomTracker | null;
  accentColor: string;
  theme: ThemeTokens;
  onSave: (tracker: CustomTracker) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export const TrackerManager: React.FC<TrackerManagerProps> = ({
  initial,
  accentColor,
  theme,
  onSave,
  onDelete,
  onClose,
}) => {
  const isEditing = Boolean(initial);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [multiSelect, setMultiSelect] = useState(initial?.multiSelect ?? true);
  const [keys, setKeys] = useState<CustomTrackerKey[]>(
    initial?.keys ?? [
      { id: makeId('k'), label: 'Great', color: '#3CBF9D' },
      { id: makeId('k'), label: 'Okay', color: '#FFE66D' },
      { id: makeId('k'), label: 'Low', color: '#3B6FB6' },
    ]
  );
  const [activeKeyColorIdx, setActiveKeyColorIdx] = useState<number | null>(null);
  const accentInk = getReadableInk(accentColor);

  const applyTemplate = (tplId: string) => {
    const tpl = TRACKER_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setTitle(tpl.title);
    setMultiSelect(tpl.multiSelect);
    setKeys(tpl.keys.map((k) => ({ id: makeId('k'), label: k.label, color: k.color })));
    setActiveKeyColorIdx(null);
  };

  const addKey = () => {
    if (keys.length >= 20) return;
    const nextColor = MOOD_COLOR_CHOICES[keys.length % MOOD_COLOR_CHOICES.length];
    setKeys((prev) => [...prev, { id: makeId('k'), label: `Key ${prev.length + 1}`, color: nextColor }]);
  };

  const updateKey = (idx: number, patch: Partial<CustomTrackerKey>) => {
    setKeys((prev) => prev.map((k, i) => (i === idx ? { ...k, ...patch } : k)));
  };

  const removeKey = (idx: number) => {
    if (keys.length <= 2) return;
    setKeys((prev) => prev.filter((_, i) => i !== idx));
    if (activeKeyColorIdx === idx) setActiveKeyColorIdx(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const validKeys = keys
      .map((k, i) => ({ ...k, label: k.label.trim() || `Key ${i + 1}` }))
      .slice(0, 20);
    onSave({
      id: initial?.id ?? makeId('trk'),
      title: cleanTitle,
      multiSelect,
      keys: validKeys,
      logs: initial?.logs ?? {},
    });
    onClose();
  };

  return (
    <div className="pd-modal-backdrop" role="dialog" aria-modal="true" aria-label={isEditing ? 'Edit tracker' : 'New pixel tracker'}>
      <form
        className="pd-modal-card"
        style={{ background: theme.card, borderColor: theme.line, color: theme.ink }}
        onSubmit={handleSave}
      >
        <div className="pd-row-between" style={{ marginBottom: 14 }}>
          <h2 className="pd-section-title" style={{ margin: 0, fontSize: 18 }}>
            {isEditing ? 'Edit tracker' : 'New pixel tracker'}
          </h2>
          <button type="button" className="pd-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* 1-tap Templates when creating */}
        {!isEditing && (
          <div style={{ marginBottom: 14 }}>
            <div className="pd-muted-xs" style={{ marginBottom: 6 }}>
              Quick templates
            </div>
            <div className="pd-chip-row" style={{ marginTop: 0 }}>
              {TRACKER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="pd-chip pd-chip-sm"
                  onClick={() => applyTemplate(tpl.id)}
                >
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="pd-muted-xs" style={{ display: 'block', marginBottom: 5 }}>
          Tracker name
        </label>
        <input
          type="text"
          className="pd-input"
          placeholder="e.g. Workouts, Stress, Water, Symptoms…"
          maxLength={28}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          style={{ marginBottom: 12 }}
        />

        {/* Multi-key toggle (Pixa's signature split-pixel feature!) */}
        <button
          type="button"
          className="pd-toggle-row"
          style={{
            background: multiSelect ? theme.pale : theme.cardAlt,
            borderColor: multiSelect ? accentColor : 'transparent',
            marginBottom: 14,
          }}
          onClick={() => setMultiSelect((v) => !v)}
          aria-pressed={multiSelect}
        >
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div className="pd-order-title">Allow multiple colors per day</div>
            <div className="pd-muted-xs">Shows split pixels when you pick 2+ keys on the same day</div>
          </div>
          <span
            className="pd-switch-track"
            style={{ background: multiSelect ? accentColor : theme.line }}
            aria-hidden="true"
          >
            <span className={`pd-switch-thumb ${multiSelect ? 'is-on' : ''}`} />
          </span>
        </button>

        {/* Keys list */}
        <div className="pd-row-between" style={{ marginBottom: 8 }}>
          <span className="pd-muted-xs" style={{ fontWeight: 700 }}>
            Colors &amp; labels ({keys.length}/20)
          </span>
          {keys.length < 20 && (
            <button type="button" className="pd-btn-sm" onClick={addKey}>
              <Plus size={13} /> Add key
            </button>
          )}
        </div>

        <div className="pd-tracker-keys-list">
          {keys.map((k, idx) => {
            const picking = activeKeyColorIdx === idx;
            return (
              <div
                key={k.id}
                className="pd-tracker-key-wrap"
                style={{ background: theme.cardAlt, borderColor: picking ? accentColor : 'transparent' }}
              >
                <div className="pd-tracker-key-row">
                  <button
                    type="button"
                    className="pd-tracker-swatch-btn"
                    style={{ background: k.color, borderColor: theme.ink }}
                    onClick={() => setActiveKeyColorIdx(picking ? null : idx)}
                    aria-label={`Pick color for ${k.label}`}
                    title="Change color"
                  />
                  <input
                    type="text"
                    className="pd-input"
                    style={{ padding: '7px 10px', fontSize: 13.5 }}
                    maxLength={22}
                    value={k.label}
                    onChange={(e) => updateKey(idx, { label: e.target.value })}
                    aria-label={`Key ${idx + 1} label`}
                  />
                  <button
                    type="button"
                    className="pd-icon-btn-sm"
                    disabled={keys.length <= 2}
                    onClick={() => removeKey(idx)}
                    aria-label={`Remove ${k.label}`}
                  >
                    <X size={14} />
                  </button>
                </div>
                {picking && (
                  <div className="pd-tracker-color-drawer">
                    <div className="pd-onboard-swatches">
                      {MOOD_COLOR_CHOICES.map((hex) => {
                        const active = k.color.toLowerCase() === hex.toLowerCase();
                        return (
                          <button
                            key={hex}
                            type="button"
                            className={`pd-onboard-swatch ${active ? 'is-selected' : ''}`}
                            style={{
                              background: hex,
                              borderColor: active ? theme.ink : 'rgba(0,0,0,0.12)',
                            }}
                            onClick={() => updateKey(idx, { color: hex })}
                            aria-label={`Set color ${hex}`}
                          >
                            {active && <Check size={14} color={getReadableInk(hex)} strokeWidth={3} />}
                          </button>
                        );
                      })}
                    </div>
                    <label className="pd-custom-picker-row">
                      <span className="pd-muted-xs">Custom hex color</span>
                      <input
                        type="color"
                        value={k.color}
                        onChange={(e) => updateKey(idx, { color: e.target.value })}
                        className="pd-color-picker"
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {keys.length < 20 && (
          <button
            type="button"
            className="pd-action-btn"
            style={{ width: '100%', marginTop: 10, borderStyle: 'dashed' }}
            onClick={addKey}
          >
            <Plus size={15} />
            <span>Add key</span>
          </button>
        )}

        <div className="pd-modal-footer">
          {isEditing && onDelete && initial ? (
            <button
              type="button"
              className="pd-ghost-danger"
              onClick={() => {
                onDelete(initial.id);
                onClose();
              }}
            >
              <Trash2 size={15} /> Delete
            </button>
          ) : (
            <span />
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="pd-btn-sm" style={{ minHeight: 42, padding: '0 14px' }} onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="pd-primary-pill"
              style={{ background: accentColor, color: accentInk, minHeight: 42, padding: '0 18px' }}
            >
              Save tracker
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
