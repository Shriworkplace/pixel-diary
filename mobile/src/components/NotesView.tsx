import React, { useMemo, useState } from 'react';
import { Calendar, Edit3, Pin, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { JournalData, LayoutConfig, MOOD_SYMBOLS, MOODS, StandaloneNote } from '../types';
import { formatShortDate, hasPixels } from '../utils';
import { getReadableInk, ThemeTokens } from '../themes';
import { MoodFace } from './MoodFace';
import { PixelThumb } from './PixelCanvas';

interface NotesViewProps {
  journal: JournalData;
  onSaveNote: (note: StandaloneNote) => void;
  onDeleteNote: (id: string) => void;
  onOpenDay: (dateKey: string) => void;
  layout: LayoutConfig;
  theme: ThemeTokens;
}

const NOTE_COLORS: { id: StandaloneNote['color']; label: string; tint: string }[] = [
  { id: 'default', label: 'Default', tint: 'transparent' },
  { id: 'lavender', label: 'Lavender', tint: 'rgba(75, 46, 131, 0.10)' },
  { id: 'mint', label: 'Mint', tint: 'rgba(127, 167, 160, 0.18)' },
  { id: 'amber', label: 'Amber', tint: 'rgba(242, 180, 65, 0.18)' },
  { id: 'coral', label: 'Coral', tint: 'rgba(232, 111, 90, 0.14)' },
];

export const NotesView: React.FC<NotesViewProps> = ({
  journal,
  onSaveNote,
  onDeleteNote,
  onOpenDay,
  layout,
  theme,
}) => {
  const [subTab, setSubTab] = useState<'quick' | 'daily'>('quick');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<StandaloneNote | null>(null);
  const [tagInput, setTagInput] = useState('');
  const accentInk = getReadableInk(layout.accentColor);

  const q = query.trim().toLowerCase();

  const quickNotes = useMemo(() => {
    const list = [...(journal.standaloneNotes ?? [])];
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
    if (!q) return list;
    return list.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [journal.standaloneNotes, q]);

  const dailyNotes = useMemo(() => {
    const entries = Object.entries(journal.days)
      .filter(([, e]) => e.note.trim().length > 0 || hasPixels(e))
      .sort(([a], [b]) => b.localeCompare(a));
    if (!q) return entries;
    return entries.filter(([dateKey, e]) => {
      const moodName = e.mood !== null ? MOODS[e.mood].toLowerCase() : '';
      return (
        dateKey.includes(q) ||
        e.note.toLowerCase().includes(q) ||
        moodName.includes(q) ||
        (e.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [journal.days, q]);

  const startNewNote = () => {
    const now = new Date().toISOString();
    setEditing({
      id: `note-${Date.now()}`,
      title: '',
      content: '',
      tags: [],
      pinned: false,
      color: 'default',
      createdAt: now,
      updatedAt: now,
    });
    setTagInput('');
  };

  const handleSave = () => {
    if (!editing) return;
    if (!editing.title.trim() && !editing.content.trim()) {
      setEditing(null);
      return;
    }
    onSaveNote({
      ...editing,
      title: editing.title.trim() || 'Untitled note',
      updatedAt: new Date().toISOString(),
    });
    setEditing(null);
  };

  const addTagToEditing = () => {
    if (!editing) return;
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!clean || editing.tags.includes(clean)) {
      setTagInput('');
      return;
    }
    setEditing({ ...editing, tags: [...editing.tags, clean] });
    setTagInput('');
  };

  return (
    <div className="pd-stack">
      {/* Search + Sub-tabs */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 12 }}>
          <div className="pd-segment" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'quick'}
              className={`pd-segment-btn ${subTab === 'quick' ? 'is-active' : ''}`}
              style={
                subTab === 'quick'
                  ? { background: layout.accentColor, color: accentInk }
                  : { color: theme.muted }
              }
              onClick={() => setSubTab('quick')}
            >
              Quick ({journal.standaloneNotes?.length ?? 0})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'daily'}
              className={`pd-segment-btn ${subTab === 'daily' ? 'is-active' : ''}`}
              style={
                subTab === 'daily'
                  ? { background: layout.accentColor, color: accentInk }
                  : { color: theme.muted }
              }
              onClick={() => setSubTab('daily')}
            >
              Daily ({dailyNotes.length})
            </button>
          </div>
          {subTab === 'quick' && (
            <button
              type="button"
              className="pd-primary-pill"
              style={{ background: layout.accentColor, color: accentInk }}
              onClick={startNewNote}
            >
              <Plus size={16} /> New
            </button>
          )}
        </div>

        <div className="pd-search-box" style={{ background: theme.cardAlt }}>
          <Search size={16} color={theme.muted} />
          <input
            type="text"
            className="pd-search-input"
            placeholder="Search notes, #tags, moods, or dates…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search notes"
          />
          {query && (
            <button
              type="button"
              className="pd-clear-search"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Quick Note Editor Card */}
      {editing && (
        <div className="pd-card pd-note-editor" style={{ borderColor: layout.accentColor }}>
          <div className="pd-row-between" style={{ marginBottom: 8 }}>
            <span className="pd-section-title" style={{ marginBottom: 0 }}>
              {journal.standaloneNotes.some((n) => n.id === editing.id) ? 'Edit Note' : 'New Note'}
            </span>
            <button
              type="button"
              className="pd-icon-btn"
              onClick={() => setEditing(null)}
              aria-label="Close note editor"
            >
              <X size={16} />
            </button>
          </div>

          <input
            type="text"
            className="pd-input"
            placeholder="Note title…"
            value={editing.title}
            onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            style={{ marginBottom: 8, fontWeight: 700 }}
          />
          <textarea
            className="pd-textarea"
            rows={5}
            placeholder="Write your thoughts, lists, or ideas…"
            value={editing.content}
            onChange={(e) => setEditing({ ...editing, content: e.target.value })}
          />

          <div className="pd-tag-editor">
            <Tag size={14} color={theme.muted} />
            <input
              type="text"
              className="pd-tag-input"
              placeholder="Add tag (press Enter)"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTagToEditing();
                }
              }}
            />
            <button type="button" className="pd-btn-sm" onClick={addTagToEditing}>
              Add
            </button>
          </div>
          {editing.tags.length > 0 && (
            <div className="pd-chip-row" style={{ marginTop: 8 }}>
              {editing.tags.map((t) => (
                <span
                  key={t}
                  className="pd-chip pd-chip-sm"
                  style={{ background: theme.pale, color: layout.accentColor }}
                >
                  #{t}
                  <button
                    type="button"
                    className="pd-chip-x"
                    onClick={() =>
                      setEditing({ ...editing, tags: editing.tags.filter((x) => x !== t) })
                    }
                    aria-label={`Remove tag ${t}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="pd-row-between" style={{ marginTop: 12 }}>
            <div className="pd-color-dots">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`pd-color-dot ${editing.color === c.id ? 'is-selected' : ''}`}
                  style={{
                    background:
                      c.id === 'default' ? theme.blank : c.tint.replace(/0\.\d+\)/, '0.75)'),
                    borderColor: editing.color === c.id ? layout.accentColor : theme.line,
                  }}
                  onClick={() => setEditing({ ...editing, color: c.id })}
                  title={c.label}
                  aria-label={`${c.label} note color`}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="pd-btn-sm"
                style={
                  editing.pinned ? { background: theme.pale, color: layout.accentColor } : undefined
                }
                onClick={() => setEditing({ ...editing, pinned: !editing.pinned })}
              >
                <Pin size={13} /> {editing.pinned ? 'Pinned' : 'Pin'}
              </button>
              <button
                type="button"
                className="pd-primary-pill"
                style={{ background: layout.accentColor, color: accentInk }}
                onClick={handleSave}
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Notes List */}
      {subTab === 'quick' && (
        <>
          {quickNotes.length === 0 ? (
            <div className="pd-card pd-empty-state">
              <Edit3 size={28} color={theme.muted} />
              <div className="pd-empty-title">No quick notes yet</div>
              <div className="pd-muted-xs">
                Tap "New" to jot down ideas, gratitude lists, or reminders.
              </div>
            </div>
          ) : (
            quickNotes.map((note) => {
              const tint = NOTE_COLORS.find((c) => c.id === note.color)?.tint ?? 'transparent';
              return (
                <div
                  key={note.id}
                  className="pd-card pd-note-card"
                  style={{ backgroundImage: `linear-gradient(${tint}, ${tint})` }}
                >
                  <div className="pd-row-between">
                    <div className="pd-note-title-row">
                      {note.pinned && <Pin size={14} color={layout.accentColor} />}
                      <span className="pd-note-title">{note.title}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="pd-icon-btn-sm"
                        onClick={() => setEditing(note)}
                        aria-label="Edit note"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="pd-icon-btn-sm"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label="Delete note"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  {note.content && <p className="pd-note-body">{note.content}</p>}
                  {note.tags.length > 0 && (
                    <div className="pd-chip-row" style={{ marginTop: 8 }}>
                      {note.tags.map((t) => (
                        <span
                          key={t}
                          className="pd-chip pd-chip-sm"
                          style={{ background: theme.pale, color: layout.accentColor }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </>
      )}

      {/* Daily Notes & Drawings Timeline */}
      {subTab === 'daily' && (
        <>
          {dailyNotes.length === 0 ? (
            <div className="pd-card pd-empty-state">
              <Calendar size={28} color={theme.muted} />
              <div className="pd-empty-title">No daily notes or drawings yet</div>
              <div className="pd-muted-xs">
                Write a note or sketch a 16×16 pixel memory in Today to see it here.
              </div>
            </div>
          ) : (
            dailyNotes.map(([dateKey, entry]) => (
              <button
                key={dateKey}
                type="button"
                className="pd-card pd-daily-note-card"
                onClick={() => onOpenDay(dateKey)}
              >
                <div className="pd-row-between" style={{ marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {entry.mood !== null && (
                      <MoodFace mood={entry.mood} color={journal.palette[entry.mood]} size={26} />
                    )}
                    <span className="pd-note-title">{formatShortDate(dateKey)}</span>
                    {entry.mood !== null && layout.showSymbols && (
                      <span className="pd-muted-xs">
                        {MOOD_SYMBOLS[entry.mood]} {MOODS[entry.mood]}
                      </span>
                    )}
                  </div>
                  <span className="pd-muted-xs pd-tabular">{dateKey}</span>
                </div>

                <div className="pd-timeline-content">
                  {hasPixels(entry) && entry.pixels && (
                    <div className="pd-thumb-frame" style={{ borderColor: theme.line, background: theme.cardAlt }}>
                      <PixelThumb
                        pixels={entry.pixels}
                        moodPalette={journal.palette}
                        size={48}
                      />
                    </div>
                  )}
                  {entry.note.trim() ? (
                    <p className="pd-note-body" style={{ textAlign: 'left', margin: 0 }}>
                      {entry.note}
                    </p>
                  ) : (
                    <span className="pd-muted-xs">16×16 pixel drawing</span>
                  )}
                </div>

                {(entry.tags ?? []).length > 0 && (
                  <div className="pd-chip-row" style={{ marginTop: 8 }}>
                    {(entry.tags ?? []).map((t) => (
                      <span
                        key={t}
                        className="pd-chip pd-chip-sm"
                        style={{ background: theme.pale, color: layout.accentColor }}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            ))
          )}
        </>
      )}
    </div>
  );
};
