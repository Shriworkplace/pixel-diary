import React, { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Crown,
  Flame,
  Gem,
  Gift,
  Lock,
  NotebookPen,
  Plus,
  Shield,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { JournalData, LayoutConfig, StreakReward } from '../types';
import { BadgeDef, computeBadges, computeGlobalStats, TIER_STYLES } from '../badges';
import { ThemeTokens } from '../themes';
import { REWARD_ICON_KEYS, RewardIcon } from './RewardIcon';

interface AwardsViewProps {
  journal: JournalData;
  onAddReward: (reward: StreakReward) => void;
  onClaimReward: (id: string) => void;
  onDeleteReward: (id: string) => void;
  onPinWidget?: () => void;
  layout: LayoutConfig;
  theme: ThemeTokens;
}

const BadgeEmblem: React.FC<{ badge: BadgeDef }> = ({ badge }) => {
  const tier = TIER_STYLES[badge.tier];
  const IconComp = {
    flame: Flame,
    spark: Sparkles,
    shield: Shield,
    crown: Crown,
    gem: Gem,
    note: NotebookPen,
    check: CheckCircle2,
    star: Star,
  }[badge.icon];

  return (
    <div
      className={`pd-badge-hex ${badge.unlocked ? 'is-unlocked' : 'is-locked'}`}
      style={{
        background: badge.unlocked ? tier.bg : 'var(--pd-blank)',
        borderColor: badge.unlocked ? tier.border : 'var(--pd-line)',
        boxShadow: badge.unlocked ? `0 6px 16px ${tier.glow}` : 'none',
      }}
    >
      <IconComp size={24} color={badge.unlocked ? '#FFFFFF' : 'var(--pd-muted)'} />
      {!badge.unlocked && (
        <span className="pd-badge-lock">
          <Lock size={10} />
        </span>
      )}
    </div>
  );
};

export const AwardsView: React.FC<AwardsViewProps> = ({
  journal,
  onAddReward,
  onClaimReward,
  onDeleteReward,
  onPinWidget,
  layout,
  theme,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [targetDays, setTargetDays] = useState(7);
  const [icon, setIcon] = useState<string>('coffee');

  const stats = computeGlobalStats(journal);
  const badges = computeBadges(stats);
  const rewards = journal.streakRewards ?? [];
  const activeRewards = rewards.filter((r) => !r.claimedAt);
  const claimedRewards = rewards.filter((r) => Boolean(r.claimedAt));
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddReward({
      id: `reward-${Date.now()}`,
      title: title.trim(),
      targetDays: Math.max(1, Math.min(365, targetDays)),
      icon,
      claimedAt: null,
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setTargetDays(7);
    setShowAdd(false);
  };

  return (
    <div className="pd-stack">
      {/* Streak Hero Card */}
      <div className="pd-card pd-streak-hero">
        <div className="pd-row-between">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="pd-flame-circle" style={{ background: theme.pale }}>
              <Flame size={28} color={layout.accentColor} />
            </div>
            <div>
              <div className="pd-streak-big">{stats.currentStreak} day streak</div>
              <div className="pd-muted-xs">
                {stats.loggedToday ? 'Today is logged' : 'Log today to keep your streak alive'}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="pd-muted-xs">Best</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{stats.bestStreak}d</div>
          </div>
        </div>

        <div className="pd-streak-mini-stats">
          <div className="pd-mini-stat" style={{ background: theme.cardAlt }}>
            <span className="pd-muted-xs">Days logged</span>
            <strong>{stats.totalLoggedDays}</strong>
          </div>
          <div className="pd-mini-stat" style={{ background: theme.cardAlt }}>
            <span className="pd-muted-xs">Badges</span>
            <strong>{unlockedCount} / {badges.length}</strong>
          </div>
          <div className="pd-mini-stat" style={{ background: theme.cardAlt }}>
            <span className="pd-muted-xs">Awards won</span>
            <strong>{claimedRewards.length}</strong>
          </div>
        </div>

        {onPinWidget && (
          <button
            type="button"
            className="pd-widget-pin-btn"
            style={{ background: theme.pale, color: layout.accentColor }}
            onClick={onPinWidget}
          >
            <Smartphone size={15} />
            <span>Add Streak Widget to Phone Home Screen</span>
          </button>
        )}
      </div>

      {/* Custom Streak Rewards Section */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Gift size={18} color={layout.accentColor} />
            <span className="pd-section-title" style={{ marginBottom: 0 }}>Streak Rewards</span>
          </div>
          <button
            type="button"
            className="pd-primary-pill"
            style={{ background: layout.accentColor }}
            onClick={() => setShowAdd(!showAdd)}
          >
            {showAdd ? <X size={15} /> : <Plus size={15} />}
            <span>{showAdd ? 'Cancel' : 'Add Reward'}</span>
          </button>
        </div>

        {showAdd && (
          <form className="pd-reward-form" style={{ background: theme.cardAlt }} onSubmit={handleCreate}>
            <div className="pd-muted-xs" style={{ marginBottom: 6 }}>Choose reward icon</div>
            <div className="pd-emoji-row">
              {REWARD_ICON_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`pd-emoji-btn ${icon === key ? 'is-selected' : ''}`}
                  style={icon === key ? { borderColor: layout.accentColor, background: theme.pale } : undefined}
                  onClick={() => setIcon(key)}
                >
                  <RewardIcon name={key} size={18} color={icon === key ? layout.accentColor : theme.ink} />
                </button>
              ))}
            </div>
            <input
              type="text"
              className="pd-input"
              placeholder="e.g. Iced coffee, New book, Movie night..."
              maxLength={48}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ marginTop: 10 }}
              required
            />
            <div className="pd-row-between" style={{ marginTop: 10 }}>
              <label className="pd-muted-xs" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Target streak (days):</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={targetDays}
                  onChange={(e) => setTargetDays(Number(e.target.value) || 1)}
                  className="pd-input"
                  style={{ width: 72, padding: '6px 8px', textAlign: 'center' }}
                />
              </label>
              <button
                type="submit"
                className="pd-primary-pill"
                style={{ background: layout.accentColor }}
              >
                Save Reward
              </button>
            </div>
          </form>
        )}

        {activeRewards.length === 0 && !showAdd && (
          <div className="pd-muted-xs" style={{ padding: '6px 0' }}>
            Set a personal reward (like a treat or break) to unlock when you hit your streak goal!
          </div>
        )}

        <div className="pd-rewards-list">
          {activeRewards.map((r) => {
            const progress = Math.min(r.targetDays, stats.currentStreak);
            const pct = Math.min(100, Math.round((progress / r.targetDays) * 100));
            const ready = stats.currentStreak >= r.targetDays;
            return (
              <div key={r.id} className="pd-reward-item" style={{ background: theme.cardAlt }}>
                <div className="pd-reward-icon">
                  <RewardIcon name={r.icon} size={20} color={layout.accentColor} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="pd-row-between">
                    <span className="pd-order-title">{r.title}</span>
                    <span className="pd-muted-xs">{progress}/{r.targetDays}d</span>
                  </div>
                  <div className="pd-reward-bar">
                    <div
                      className="pd-reward-fill"
                      style={{
                        width: `${pct}%`,
                        background: ready ? '#3CBF9D' : layout.accentColor,
                      }}
                    />
                  </div>
                  {ready && (
                    <button
                      type="button"
                      className="pd-claim-btn"
                      onClick={() => onClaimReward(r.id)}
                    >
                      <Trophy size={13} /> Claim Award!
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="pd-icon-btn-sm"
                  onClick={() => onDeleteReward(r.id)}
                  aria-label="Delete reward"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>

        {claimedRewards.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="pd-muted-xs" style={{ marginBottom: 6 }}>Claimed Awards</div>
            <div className="pd-chip-row" style={{ marginTop: 0 }}>
              {claimedRewards.map((r) => (
                <span
                  key={r.id}
                  className="pd-chip pd-chip-sm"
                  style={{ background: theme.pale, color: layout.accentColor, borderColor: layout.accentColor }}
                >
                  <RewardIcon name={r.icon} size={12} color={layout.accentColor} />
                  <span>{r.title}</span>
                  <Check size={12} />
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Matiks-style Badges Grid */}
      <div className="pd-card">
        <div className="pd-row-between" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Award size={18} color={layout.accentColor} />
            <span className="pd-section-title" style={{ marginBottom: 0 }}>Badges &amp; Milestones</span>
          </div>
          <span className="pd-muted-xs">{unlockedCount} of {badges.length} unlocked</span>
        </div>

        <div className="pd-badges-grid">
          {badges.map((b) => {
            const tier = TIER_STYLES[b.tier];
            const pct = Math.min(100, Math.round((b.current / b.target) * 100));
            return (
              <div
                key={b.id}
                className={`pd-badge-card ${b.unlocked ? 'is-unlocked' : ''}`}
                style={{ background: theme.cardAlt }}
              >
                <BadgeEmblem badge={b} />
                <div className="pd-badge-tier" style={{ color: b.unlocked ? layout.accentColor : theme.muted }}>
                  {tier.label}
                </div>
                <div className="pd-badge-title">{b.title}</div>
                <div className="pd-muted-xs" style={{ textAlign: 'center', fontSize: 11 }}>
                  {b.subtitle}
                </div>
                <div className="pd-badge-prog-wrap">
                  <div className="pd-reward-bar" style={{ marginTop: 6 }}>
                    <div
                      className="pd-reward-fill"
                      style={{
                        width: `${pct}%`,
                        background: b.unlocked ? '#3CBF9D' : layout.accentColor,
                      }}
                    />
                  </div>
                  <span className="pd-muted-xs" style={{ fontSize: 10.5 }}>
                    {b.unlocked ? 'Unlocked' : `${b.current} / ${b.target}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
