import type {
  GamePreferences,
  LeaderboardEntry,
  PlayerProfile,
} from './types';

const PREFS_KEY = 'buzzwire_watercolor_prefs_v1';
const PROFILE_KEY = 'buzzwire_watercolor_profile_v1';
const LEADERBOARD_KEY = 'buzzwire_watercolor_boards_v1';

export type LeaderboardMap = Record<string, LeaderboardEntry[]>;

const DEFAULT_PREFS: GamePreferences = {
  themeId: 'sakura',
  sfxEnabled: true,
  bgmEnabled: true,
  gyroSensitivity: 'medium',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota errors */
  }
}

export function loadPreferences(): GamePreferences {
  const stored = safeRead<Partial<GamePreferences>>(PREFS_KEY, {});
  return { ...DEFAULT_PREFS, ...stored };
}

export function savePreferences(prefs: GamePreferences): void {
  safeWrite(PREFS_KEY, prefs);
}

export function loadLastPlayerProfile(): Partial<PlayerProfile> {
  return safeRead<Partial<PlayerProfile>>(PROFILE_KEY, {});
}

export function saveLastPlayerProfile(profile: PlayerProfile): void {
  safeWrite(PROFILE_KEY, profile);
}

export function loadAllLeaderboards(): LeaderboardMap {
  return safeRead<LeaderboardMap>(LEADERBOARD_KEY, {});
}

export function getTrackLeaderboard(trackId: string): LeaderboardEntry[] {
  const all = loadAllLeaderboards();
  return all[trackId] ?? [];
}

/**
 * Saves a finished run into its track's independent Top 5 leaderboard.
 * Returns { entries, rank } where rank is 1..5 if the run made the Top 5, or null otherwise.
 */
export function recordLeaderboardRun(entry: LeaderboardEntry): {
  entries: LeaderboardEntry[];
  rank: number | null;
} {
  const all = loadAllLeaderboards();
  const current = all[entry.trackId] ?? [];
  const next = [...current, entry]
    .sort((a, b) => {
      if (a.totalMs !== b.totalMs) return a.totalMs - b.totalMs;
      return a.timestamp - b.timestamp;
    })
    .slice(0, 5);

  all[entry.trackId] = next;
  safeWrite(LEADERBOARD_KEY, all);

  const idx = next.findIndex((item) => item.runId === entry.runId);
  return { entries: next, rank: idx === -1 ? null : idx + 1 };
}

export function clearTrackLeaderboard(trackId: string): void {
  const all = loadAllLeaderboards();
  delete all[trackId];
  safeWrite(LEADERBOARD_KEY, all);
}

export function clearAllLeaderboards(): void {
  safeWrite(LEADERBOARD_KEY, {});
}

export function formatTimeMs(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const totalSeconds = Math.floor(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safe % 1000) / 100);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
    2,
    '0'
  )}.${tenths}`;
}

export function formatShortDate(timestamp: number): string {
  const d = new Date(timestamp);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}`;
}
