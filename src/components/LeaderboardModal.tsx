import { Trash2, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnimalAvatar } from '../game/animals';
import { soundEngine } from '../game/audio';
import {
  clearAllLeaderboards,
  clearTrackLeaderboard,
  formatShortDate,
  formatTimeMs,
  getTrackLeaderboard,
} from '../game/storage';
import { getTrackById, getTracksByDifficulty } from '../game/tracks';
import {
  DIFFICULTY_META,
  GENDER_LABELS,
  type Difficulty,
  type LeaderboardEntry,
} from '../game/types';

interface LeaderboardModalProps {
  open: boolean;
  initialTrackId: string;
  currentRunId: string | null;
  onClose: () => void;
  onDataChanged: () => void;
}

export function LeaderboardModal({
  open,
  initialTrackId,
  currentRunId,
  onClose,
  onDataChanged,
}: LeaderboardModalProps) {
  const initialTrack = getTrackById(initialTrackId);
  const [difficulty, setDifficulty] = useState<Difficulty>(
    initialTrack.difficulty
  );
  const [trackId, setTrackId] = useState<string>(initialTrack.id);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [confirmMode, setConfirmMode] = useState<'none' | 'track' | 'all'>(
    'none'
  );

  useEffect(() => {
    if (open) {
      const t = getTrackById(initialTrackId);
      setDifficulty(t.difficulty);
      setTrackId(t.id);
      setConfirmMode('none');
      setEntries(getTrackLeaderboard(t.id));
    }
  }, [open, initialTrackId]);

  useEffect(() => {
    if (open) {
      setEntries(getTrackLeaderboard(trackId));
      setConfirmMode('none');
    }
  }, [open, trackId]);

  if (!open) return null;

  const tracks = getTracksByDifficulty(difficulty);
  const activeTrack = getTrackById(trackId);

  const handleDifficultyChange = (d: Difficulty) => {
    soundEngine.playClick();
    setDifficulty(d);
    const first = getTracksByDifficulty(d)[0];
    setTrackId(first.id);
  };

  const handleClearTrack = () => {
    soundEngine.playClick();
    clearTrackLeaderboard(trackId);
    setEntries([]);
    setConfirmMode('none');
    onDataChanged();
  };

  const handleClearAll = () => {
    soundEngine.playClick();
    clearAllLeaderboards();
    setEntries([]);
    setConfirmMode('none');
    onDataChanged();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="關卡排行榜"
    >
      <div className="soft-card-strong w-full max-w-2xl max-h-[90dvh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-5 pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy
              className="w-5 h-5 shrink-0"
              style={{ color: 'var(--accent)' }}
            />
            <div className="min-w-0">
              <h2 className="text-lg font-bold leading-tight truncate">
                最快前 5 名排行榜
              </h2>
              <p className="text-xs text-[var(--ink-muted)] truncate">
                單機儲存 · 依難度與模型獨立計算
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="btn-soft min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center cursor-pointer"
            aria-label="關閉排行榜"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="px-5 sm:px-6 py-3 space-y-2.5 border-b border-[var(--border)] bg-[var(--surface-soft)]/50">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => {
              const active = d === difficulty;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDifficultyChange(d)}
                  className={`min-h-[38px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {DIFFICULTY_META[d].label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto nice-scroll pb-0.5">
            {tracks.map((t) => {
              const active = t.id === trackId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setTrackId(t.id);
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--ink)] border border-[var(--accent)]/50 font-bold'
                      : 'bg-[var(--surface)] text-[var(--ink-muted)] border border-[var(--border)] hover:text-[var(--ink)]'
                  }`}
                >
                  {t.index}. {t.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Leaderboard rows */}
        <div className="flex-1 overflow-y-auto nice-scroll px-5 sm:px-6 py-4">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-base font-bold">
              {DIFFICULTY_META[activeTrack.difficulty].label} ·{' '}
              {activeTrack.name}
            </h3>
            <span className="text-xs text-[var(--ink-muted)]">
              撞壁罰秒 +{activeTrack.penaltySeconds} 秒 / 次
            </span>
          </div>

          {entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
              這個關卡目前還沒有完成紀錄，快來搶下第一名吧！
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {entries.map((entry, idx) => {
                const isCurrentRun =
                  currentRunId !== null && entry.runId === currentRunId;
                return (
                  <div
                    key={entry.runId}
                    className={`flex items-center gap-3 py-3 px-2.5 rounded-2xl transition-colors ${
                      isCurrentRun ? 'bg-[var(--highlight-row)]' : ''
                    }`}
                  >
                    <div
                      className={`font-mono-num text-base font-bold w-7 text-center shrink-0 ${
                        idx === 0
                          ? 'text-[#c9841d]'
                          : idx === 1
                          ? 'text-[#7b8794]'
                          : idx === 2
                          ? 'text-[#b26d47]'
                          : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {idx + 1}
                    </div>

                    <AnimalAvatar
                      animalId={entry.animalId}
                      size={40}
                      className="shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm truncate">
                          {entry.name}
                        </span>
                        {isCurrentRun && (
                          <span className="text-xs font-bold text-[var(--accent-strong)]">
                            （本次）
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] flex items-center gap-1.5 flex-wrap">
                        <span>{GENDER_LABELS[entry.gender]}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          原始 {formatTimeMs(entry.rawMs)}
                          {entry.collisions > 0
                            ? ` + 罰 ${entry.penaltySeconds}s（${entry.collisions}次）`
                            : '（無失誤）'}
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline">
                          ·
                        </span>
                        <span className="hidden sm:inline">
                          {formatShortDate(entry.timestamp)}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono-num text-base sm:text-lg font-bold leading-none">
                        {formatTimeMs(entry.totalMs)}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-1">
                        總成績
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer clear controls */}
        <div className="px-5 sm:px-6 py-3 border-t border-[var(--border)] bg-[var(--surface-soft)]/40 flex flex-wrap items-center justify-between gap-2">
          {confirmMode === 'none' ? (
            <>
              <div className="flex items-center gap-2">
                {entries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setConfirmMode('track');
                    }}
                    className="btn-soft min-h-[38px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    清除本關
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setConfirmMode('all');
                  }}
                  className="text-xs text-[var(--ink-muted)] hover:text-[var(--danger)] px-2 min-h-[38px] transition-colors cursor-pointer"
                >
                  清除全部排行榜
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="btn-primary min-h-[40px] px-5 rounded-xl text-sm font-bold cursor-pointer"
              >
                返回
              </button>
            </>
          ) : (
            <div className="w-full flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-[var(--danger)]">
                {confirmMode === 'track'
                  ? `確定要清空「${activeTrack.name}」的紀錄嗎？`
                  : '確定要清空全部 15 個關卡的排行榜嗎？'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmMode('none')}
                  className="btn-soft min-h-[38px] px-3.5 rounded-xl text-xs font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={
                    confirmMode === 'track' ? handleClearTrack : handleClearAll
                  }
                  className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold bg-[var(--danger)] text-white hover:opacity-90 cursor-pointer"
                >
                  確認清除
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
