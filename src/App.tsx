import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Flag,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { LeaderboardModal } from './components/LeaderboardModal';
import { TopQuickBar } from './components/TopQuickBar';
import { TrackPreview } from './components/TrackPreview';
import { ANIMAL_MAP, AnimalAvatar, pickRandomAnimalId } from './game/animals';
import { soundEngine } from './game/audio';
import {
  formatTimeMs,
  getTrackLeaderboard,
  loadAllLeaderboards,
  loadLastPlayerProfile,
  loadPreferences,
  recordLeaderboardRun,
  saveLastPlayerProfile,
  savePreferences,
  type LeaderboardMap,
} from './game/storage';
import {
  BACKGROUND_MAP,
  BACKGROUNDS,
  pickRandomBackgroundId,
  pickRandomThemeId,
  THEME_MAP,
  THEMES,
} from './game/themes';
import { getTrackById, getTracksByDifficulty } from './game/tracks';
import {
  DIFFICULTY_META,
  GENDER_LABELS,
  GYRO_SENSITIVITY_META,
  type AnimalId,
  type BackgroundId,
  type Difficulty,
  type GameScreen,
  type Gender,
  type GyroSensitivity,
  type LeaderboardEntry,
  type LiveHudSnapshot,
  type ThemeId,
  type VictoryResult,
} from './game/types';

// Allows Traditional/Simplified Chinese, ASCII letters, and digits only
const VALID_NAME_RE = /^[\u4e00-\u9fa5a-zA-Z0-9]+$/;

function makeRunId(): string {
  return `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function requestGyroPermissionIfNeeded(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const DevOri = window.DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  if (typeof DevOri?.requestPermission === 'function') {
    try {
      const res = await DevOri.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }
  // On Android / desktop browsers without explicit permission gate
  return 'DeviceOrientationEvent' in window;
}

export default function App() {
  // Persisted preferences
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const initialProfile = useMemo(() => loadLastPlayerProfile(), []);

  const [themeId, setThemeId] = useState<ThemeId>(() => pickRandomThemeId());
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(
    initialPrefs.sfxEnabled
  );
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(
    initialPrefs.bgmEnabled
  );
  const [gyroSensitivity, setGyroSensitivity] = useState<GyroSensitivity>(
    initialPrefs.gyroSensitivity
  );

  // Player profile
  const [playerName, setPlayerName] = useState<string>(
    initialProfile.name ?? ''
  );
  const [gender, setGender] = useState<Gender>(
    initialProfile.gender ?? 'female'
  );
  const [animalId, setAnimalId] = useState<AnimalId>(() =>
    pickRandomAnimalId()
  );
  const [animalAnimKey, setAnimalAnimKey] = useState<number>(0);
  const [nameError, setNameError] = useState<string>('');

  // Navigation & selections
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<Difficulty>('easy');
  const [activeTrackId, setActiveTrackId] = useState<string>('easy-1');
  const [backgroundId, setBackgroundId] = useState<BackgroundId>(() =>
    pickRandomBackgroundId()
  );

  // Gameplay overlays & signals
  const [paused, setPaused] = useState<boolean>(false);
  const [gyroAuthorized, setGyroAuthorized] = useState<boolean>(false);
  const [calibrateSignal, setCalibrateSignal] = useState<number>(0);
  const [restartSignal, setRestartSignal] = useState<number>(0);
  const [victory, setVictory] = useState<VictoryResult | null>(null);
  const [shockBanner, setShockBanner] = useState<number>(0);

  // Live HUD snapshot
  const [hud, setHud] = useState<LiveHudSnapshot>({
    elapsedMs: 0,
    collisions: 0,
    penaltySeconds: 0,
    progress: 0,
    inStartZone: true,
    startedMoving: false,
    shocked: false,
    countdown: 3,
    controlMode: 'pointer',
  });

  // Leaderboards + single-run "本次" tracking
  const [allBoards, setAllBoards] = useState<LeaderboardMap>(() =>
    loadAllLeaderboards()
  );
  const [currentRunId, setCurrentRunId] = useState<string | null>(null);
  const [leaderboardModalTrackId, setLeaderboardModalTrackId] = useState<
    string | null
  >(null);

  const activeTrack = useMemo(
    () => getTrackById(activeTrackId),
    [activeTrackId]
  );
  const activeBg = BACKGROUND_MAP[backgroundId];
  const activeTheme = THEME_MAP[themeId];
  const activeAnimal = ANIMAL_MAP[animalId];

  // Apply theme token attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeId);
    savePreferences({ themeId, sfxEnabled, bgmEnabled, gyroSensitivity });
  }, [themeId, sfxEnabled, bgmEnabled, gyroSensitivity]);

  useEffect(() => {
    soundEngine.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    soundEngine.setBgmEnabled(bgmEnabled);
  }, [bgmEnabled]);

  // Clean up BGM on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopBgm();
    };
  }, []);

  // Keyboard shortcuts: Esc pauses/resumes during gameplay
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && screen === 'PLAYING' && !victory) {
        if (leaderboardModalTrackId) {
          setLeaderboardModalTrackId(null);
        } else {
          setPaused((p) => !p);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, victory, leaderboardModalTrackId]);

  const validateAndCleanName = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setNameError('請先輸入你的姓名喔！');
      return null;
    }
    if (trimmed.length > 16) {
      setNameError('姓名長度請控制在 16 個字元以內。');
      return null;
    }
    if (!VALID_NAME_RE.test(trimmed)) {
      setNameError('姓名僅限使用中文、英文字母或數字（不含空白與符號）。');
      return null;
    }
    setNameError('');
    return trimmed;
  };

  const handleRerollAnimal = () => {
    soundEngine.unlock();
    soundEngine.playBoop();
    setAnimalId((prev) => pickRandomAnimalId(prev));
    setAnimalAnimKey((k) => k + 1);
  };

  const handleEnterLevelSelect = (e?: React.FormEvent) => {
    e?.preventDefault();
    soundEngine.unlock();
    const valid = validateAndCleanName(playerName);
    if (!valid) return;
    soundEngine.playClick();
    setPlayerName(valid);
    saveLastPlayerProfile({ name: valid, gender, animalId });
    setScreen('LEVEL_SELECT');
  };

  const handleStartTrack = async (trackId: string) => {
    soundEngine.unlock();
    soundEngine.playClick();
    const track = getTrackById(trackId);
    const granted = await requestGyroPermissionIfNeeded();
    setGyroAuthorized(granted);
    setActiveTrackId(track.id);
    // Randomize pastel theme and watercolor scenic background (avoiding immediate repeat)
    setThemeId((prev) => pickRandomThemeId(prev));
    setBackgroundId((prev) => pickRandomBackgroundId(prev));
    setPaused(false);
    setVictory(null);
    setCurrentRunId(null);
    setHud({
      elapsedMs: 0,
      collisions: 0,
      penaltySeconds: 0,
      progress: 0,
      inStartZone: true,
      startedMoving: false,
      shocked: false,
      countdown: 3,
      controlMode: granted ? 'gyro' : 'pointer',
    });
    setRestartSignal((s) => s + 1);
    setScreen('PLAYING');
  };

  const handleRestartTrack = () => {
    soundEngine.playClick();
    setThemeId((prev) => pickRandomThemeId(prev));
    setBackgroundId((prev) => pickRandomBackgroundId(prev));
    setPaused(false);
    setVictory(null);
    setCurrentRunId(null);
    setRestartSignal((s) => s + 1);
  };

  const handleAbandon = () => {
    soundEngine.playClick();
    setPaused(false);
    setVictory(null);
    setScreen('LEVEL_SELECT');
  };

  const handleVictory = useCallback(
    (payload: { rawMs: number; collisions: number; penaltySeconds: number }) => {
      const totalMs = payload.rawMs + payload.penaltySeconds * 1000;
      const runId = makeRunId();
      const entry: LeaderboardEntry = {
        runId,
        trackId: activeTrackId,
        name: playerName.trim() || '玩家',
        gender,
        animalId,
        rawMs: payload.rawMs,
        collisions: payload.collisions,
        penaltySeconds: payload.penaltySeconds,
        totalMs,
        timestamp: Date.now(),
      };
      const prevBoard = getTrackLeaderboard(activeTrackId);
      const { rank } = recordLeaderboardRun(entry);
      const isNewBest =
        rank === 1 &&
        (prevBoard.length === 0 || totalMs < prevBoard[0].totalMs);

      if (rank !== null) {
        setCurrentRunId(runId);
      } else {
        setCurrentRunId(null);
      }

      setAllBoards(loadAllLeaderboards());
      setVictory({
        runId,
        trackId: activeTrackId,
        rawMs: payload.rawMs,
        collisions: payload.collisions,
        penaltySeconds: payload.penaltySeconds,
        totalMs,
        rank,
        isNewBest,
      });
    },
    [activeTrackId, playerName, gender, animalId]
  );

  const handleCollisionFeedback = useCallback(() => {
    setShockBanner((s) => s + 1);
  }, []);

  const refreshBoards = useCallback(() => {
    setAllBoards(loadAllLeaderboards());
  }, []);

  const currentTrackList = useMemo(
    () => getTracksByDifficulty(selectedDifficulty),
    [selectedDifficulty]
  );

  const victoryBoard = useMemo(
    () => (victory ? allBoards[victory.trackId] ?? [] : []),
    [victory, allBoards]
  );

  const totalLiveMs = hud.elapsedMs + hud.penaltySeconds * 1000;

  return (
    <div className="relative isolate h-dvh w-full overflow-hidden select-none">
      {/* Full-bleed hand-painted watercolor scenic background layer */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center transition-all duration-500"
        style={{ backgroundImage: activeBg.gradientFallback }}
      >
        <img
          key={activeBg.id}
          src={activeBg.imageUrl}
          alt={activeBg.name}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover opacity-100 transition-opacity duration-500 ${
            screen === 'PLAYING' ? 'scale-[1.03]' : 'animate-bg-pan'
          }`}
          onError={(e) => {
            e.currentTarget.style.opacity = '0';
          }}
        />
      </div>

      {/* Gentle watercolor paper grain & subtle pastel atmosphere veil */}
      <div
        className="fixed inset-0 z-[1] pointer-events-none paper-grain"
        style={{
          backgroundColor:
            screen === 'PLAYING'
              ? 'rgba(255, 253, 251, 0.08)'
              : 'rgba(255, 252, 250, 0.14)',
        }}
      />

      {/* ================= SCREEN 1: TITLE & PLAYER SETUP ================= */}
      {screen === 'TITLE' && (
        <main className="relative z-10 h-full w-full flex flex-col justify-between p-4 sm:p-6 overflow-y-auto nice-scroll">
          {/* Top corner minimal utility controls */}
          <div className="flex items-center justify-between gap-3 w-full max-w-6xl mx-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playClick();
                setLeaderboardModalTrackId(activeTrackId);
              }}
              className="btn-soft min-h-[42px] px-3.5 rounded-xl flex items-center gap-2 text-sm font-medium cursor-pointer"
            >
              <Trophy
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--accent)' }}
              />
              <span className="whitespace-nowrap">排行榜</span>
            </button>

            <TopQuickBar
              themeId={themeId}
              backgroundId={backgroundId}
              sfxEnabled={sfxEnabled}
              bgmEnabled={bgmEnabled}
              onChangeTheme={setThemeId}
              onChangeBackground={setBackgroundId}
              onToggleSfx={() => setSfxEnabled((v) => !v)}
              onToggleBgm={() => setBgmEnabled((v) => !v)}
            />
          </div>

          {/* Centered Title Lockup + Player Setup Card */}
          <div className="w-full max-w-5xl mx-auto my-auto py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Left / Top Hero Title Lockup */}
            <div className="lg:col-span-6 text-center lg:text-left flex flex-col items-center lg:items-start">
              {/* Bespoke hand-painted SVG title flourish & lockup */}
              <svg
                viewBox="0 0 360 118"
                className="w-full max-w-[330px] sm:max-w-[380px] h-auto drop-shadow-[0_4px_12px_rgba(255,255,255,0.85)]"
                aria-label="電流急急樂"
              >
                {/* Playful floating pastel wire curve behind title */}
                <path
                  d="M 18 82 Q 86 24 176 74 T 342 46"
                  fill="none"
                  stroke={activeTheme.railColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  opacity="0.32"
                />
                <path
                  d="M 18 82 Q 86 24 176 74 T 342 46"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2.4"
                  strokeDasharray="6 10"
                  strokeLinecap="round"
                  opacity="0.85"
                />
                <circle
                  cx="342"
                  cy="46"
                  r="8"
                  fill="#fde68a"
                  stroke="#d99838"
                  strokeWidth="2.5"
                />
                <circle
                  cx="18"
                  cy="82"
                  r="7"
                  fill="#ffffff"
                  stroke={activeTheme.railColor}
                  strokeWidth="2.5"
                />
                <text
                  x="180"
                  y="68"
                  textAnchor="middle"
                  fill="#4a353e"
                  stroke="#ffffff"
                  strokeWidth="10"
                  paintOrder="stroke"
                  style={{
                    fontFamily: '"Zen Maru Gothic", "Noto Sans TC", sans-serif',
                    fontSize: '56px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                  }}
                >
                  電流急急樂
                </text>
              </svg>

              <p className="mt-2 text-base sm:text-lg font-medium text-[var(--ink)] max-w-md [text-wrap:balance] bg-white/45 rounded-2xl px-4 py-1.5">
                輕傾手機當電擊棒，帶領可愛小動物穿越 15 條水彩風景軌道，挑戰零失誤最快紀錄。
              </p>

              {/* Single quiet metadata line (Zero-Pill discipline) */}
              <div className="mt-3 text-xs sm:text-sm text-[var(--ink-muted)] flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span>簡易 · 一般 · 困難</span>
                <span aria-hidden="true">·</span>
                <span>15 條造型軌道</span>
                <span aria-hidden="true">·</span>
                <span>4 款粉彩主題</span>
              </div>
            </div>

            {/* Right / Bottom Setup Form */}
            <form
              onSubmit={handleEnterLevelSelect}
              className="lg:col-span-6 soft-card-strong rounded-3xl p-5 sm:p-6 w-full max-w-md mx-auto space-y-4 animate-fade-in"
            >
              {/* Random cute animal preview & reroll */}
              <div className="flex items-center gap-4 pb-4 border-b border-[var(--border)]">
                <div
                  key={animalAnimKey}
                  className="animate-pop-bounce w-[72px] h-[72px] rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: activeTheme.swatchSoft }}
                >
                  <AnimalAvatar
                    animalId={animalId}
                    size={58}
                    className="animate-float-gentle"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-[var(--ink-muted)]">
                    隨機冒險夥伴
                  </div>
                  <div className="text-lg font-bold truncate">
                    {activeAnimal.name}
                  </div>
                  <button
                    type="button"
                    onClick={handleRerollAnimal}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-strong)] hover:underline min-h-[28px] cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    換一隻動物
                  </button>
                </div>
              </div>

              {/* Player Name Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="player-name"
                  className="block text-sm font-bold text-[var(--ink)]"
                >
                  玩家姓名
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={16}
                  value={playerName}
                  onChange={(e) => {
                    setPlayerName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="輸入中文、英文或數字"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-white/90 border border-[var(--border)] text-base font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 focus:border-[var(--accent)]"
                  autoComplete="nickname"
                />
                {nameError ? (
                  <p className="text-xs font-medium text-[var(--danger)]">
                    {nameError}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--ink-muted)]">
                    限中文、英文字母或數字（最多 16 字）
                  </p>
                )}
              </div>

              {/* Gender Selection */}
              <div className="space-y-1.5">
                <span className="block text-sm font-bold text-[var(--ink)]">
                  性別
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['female', 'male', 'other'] as Gender[]).map((g) => {
                    const active = gender === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setGender(g);
                        }}
                        className={`min-h-[44px] rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--ink)] shadow-sm'
                            : 'bg-white/70 border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                        }`}
                      >
                        {GENDER_LABELS[g]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Difficulty Selection before each game */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="block text-sm font-bold text-[var(--ink)]">
                    選擇本次難易程度
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    撞壁 +{DIFFICULTY_META[selectedDifficulty].penaltySeconds} 秒 / 次
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => {
                    const active = selectedDifficulty === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSelectedDifficulty(d);
                        }}
                        className={`min-h-[44px] rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--ink)] shadow-sm'
                            : 'bg-white/70 border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                        }`}
                      >
                        {DIFFICULTY_META[d].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA */}
              <button
                type="submit"
                className="btn-primary w-full min-h-[50px] rounded-2xl text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>前往選擇{DIFFICULTY_META[selectedDifficulty].label}模型</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          </div>

          {/* Single flat control hint line */}
          <div className="text-center text-xs text-[var(--ink-muted)] shrink-0 py-1 bg-white/40 rounded-xl max-w-lg mx-auto px-4">
            傾斜手機移動 · 電腦自動支援滑鼠／觸控拖曳與方向鍵 · Esc 暫停
          </div>
        </main>
      )}

      {/* ================= SCREEN 2: LEVEL SELECT ================= */}
      {screen === 'LEVEL_SELECT' && (
        <main className="relative z-10 h-full w-full flex flex-col p-4 sm:p-6 overflow-hidden">
          <div className="w-full max-w-6xl mx-auto flex flex-col h-full gap-4">
            {/* Header row */}
            <header className="flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setScreen('TITLE');
                  }}
                  className="btn-soft min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-sm font-medium cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">修改資料</span>
                </button>
                <div className="soft-card px-3 py-1.5 rounded-2xl flex items-center gap-2.5 min-w-0">
                  <AnimalAvatar
                    animalId={animalId}
                    size={34}
                    className="shrink-0"
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="text-sm font-bold truncate">
                      {playerName}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate">
                      {GENDER_LABELS[gender]} · {activeAnimal.name}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setLeaderboardModalTrackId(currentTrackList[0].id);
                  }}
                  className="btn-soft min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-sm font-medium cursor-pointer whitespace-nowrap"
                >
                  <Trophy
                    className="w-4 h-4 shrink-0"
                    style={{ color: 'var(--accent)' }}
                  />
                  <span className="hidden sm:inline">排行榜</span>
                </button>
                <TopQuickBar
                  themeId={themeId}
                  backgroundId={backgroundId}
                  sfxEnabled={sfxEnabled}
                  bgmEnabled={bgmEnabled}
                  onChangeTheme={setThemeId}
                  onChangeBackground={setBackgroundId}
                  onToggleSfx={() => setSfxEnabled((v) => !v)}
                  onToggleBgm={() => setBgmEnabled((v) => !v)}
                />
              </div>
            </header>

            {/* Difficulty Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl soft-card w-full sm:w-auto sm:min-w-[330px]">
                {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => {
                  const active = d === selectedDifficulty;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedDifficulty(d);
                      }}
                      className={`min-h-[42px] px-4 rounded-xl text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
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

              <div className="text-xs sm:text-sm text-[var(--ink)] bg-white/55 px-3.5 py-2 rounded-xl self-start sm:self-auto">
                {DIFFICULTY_META[selectedDifficulty].hint} · 每次遊戲隨機更換主題與水彩背景
              </div>
            </div>

            {/* 5 Track Cards Grid */}
            <div className="flex-1 overflow-y-auto nice-scroll pr-0.5 pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4">
                {currentTrackList.map((track) => {
                  const board = allBoards[track.id] ?? [];
                  const best = board[0];
                  const hasCurrentRunEntry =
                    currentRunId !== null &&
                    board.some((b) => b.runId === currentRunId);
                  const pairedBg = BACKGROUND_MAP[track.defaultBackgroundId];

                  return (
                    <div
                      key={track.id}
                      className="soft-card rounded-3xl p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div>
                        {/* Mini track preview over paired scenic wash */}
                        <button
                          type="button"
                          onClick={() => handleStartTrack(track.id)}
                          className="relative w-full h-28 rounded-2xl overflow-hidden border border-[var(--border)] cursor-pointer group"
                          style={{
                            backgroundImage: `url(${pairedBg.imageUrl}), ${pairedBg.gradientFallback}`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                          }}
                          aria-label={`開始 ${track.name}`}
                        >
                          <div className="absolute inset-0 bg-white/25 group-hover:bg-white/10 transition-colors" />
                          <TrackPreview
                            track={track}
                            railColor={activeTheme.railColor}
                            className="relative z-10 p-1.5"
                          />
                        </button>

                        <div className="mt-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="text-base font-bold truncate">
                              {track.index}. {track.name}
                            </h3>
                            <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                              {pairedBg.name}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--ink-muted)] line-clamp-2 min-h-[32px]">
                            {track.description}
                          </p>
                        </div>
                      </div>

                      {/* Best time + Actions */}
                      <div className="space-y-2.5 pt-2.5 border-t border-[var(--border)]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--ink-muted)]">
                            最快紀錄
                          </span>
                          <span className="font-mono-num font-bold text-[var(--ink)]">
                            {best ? formatTimeMs(best.totalMs) : '尚無紀錄'}
                            {hasCurrentRunEntry && (
                              <span className="ml-1 font-sans text-[var(--accent-strong)]">
                                （本次）
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartTrack(track.id)}
                            className="btn-primary flex-1 min-h-[42px] rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            <span>挑戰</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setLeaderboardModalTrackId(track.id);
                            }}
                            className="btn-soft min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center cursor-pointer"
                            title={`查看「${track.name}」前 5 名`}
                            aria-label={`查看「${track.name}」前 5 名`}
                          >
                            <Trophy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ================= SCREEN 3: ACTIVE GAMEPLAY ================= */}
      {screen === 'PLAYING' && (
        <div className="relative z-10 h-full w-full overflow-hidden">
          <GameCanvas
            track={activeTrack}
            animalId={animalId}
            themeId={themeId}
            backgroundId={backgroundId}
            paused={paused}
            gyroAuthorized={gyroAuthorized}
            gyroSensitivity={gyroSensitivity}
            calibrateSignal={calibrateSignal}
            restartSignal={restartSignal}
            finished={Boolean(victory)}
            onHudUpdate={setHud}
            onVictory={handleVictory}
            onCollision={handleCollisionFeedback}
          />

          {/* Top Low-Occlusion HUD (pointer-events-none wrapper) */}
          <div className="fixed top-0 left-0 right-0 z-20 p-2.5 sm:p-4 pointer-events-none">
            <div className="max-w-6xl mx-auto flex items-start justify-between gap-2">
              {/* Left: Pause, Abandon, Track title */}
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPaused(true);
                  }}
                  className="btn-soft min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer"
                  aria-label="暫停"
                  title="暫停（Esc）"
                >
                  <Pause className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleAbandon}
                  className="btn-soft min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 text-sm font-medium cursor-pointer whitespace-nowrap"
                  title="放棄並回到選關"
                >
                  <Flag className="w-4 h-4" />
                  <span className="hidden sm:inline">放棄</span>
                </button>
                <div className="hidden md:block px-3 py-1.5 rounded-xl bg-white/75 border border-[var(--border)] leading-tight">
                  <div className="text-xs text-[var(--ink-muted)]">
                    {DIFFICULTY_META[activeTrack.difficulty].label}
                  </div>
                  <div className="text-sm font-bold">{activeTrack.name}</div>
                </div>
              </div>

              {/* Center: Live Timer & Collisions */}
              <div
                key={shockBanner}
                className={`px-3.5 sm:px-5 py-1.5 rounded-2xl bg-[var(--surface-strong)] border border-[var(--border)] shadow-sm text-center min-w-[132px] sm:min-w-[168px] ${
                  shockBanner > 0 ? 'animate-shock-wobble' : ''
                }`}
              >
                <div className="font-mono-num text-xl sm:text-2xl font-bold leading-none text-[var(--ink)]">
                  {formatTimeMs(totalLiveMs)}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-1 whitespace-nowrap">
                  碰撞 {hud.collisions} 次
                  {hud.penaltySeconds > 0
                    ? ` · 罰 +${hud.penaltySeconds}s`
                    : ` · 進度 ${Math.round(hud.progress * 100)}%`}
                </div>
              </div>

              {/* Right: Recalibrate Gyro + Compact Theme/Bg/Audio */}
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {gyroAuthorized && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCalibrateSignal((c) => c + 1);
                    }}
                    className="btn-soft min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer"
                    title="重新校正水平基準"
                    aria-label="重新校正水平基準"
                  >
                    <Compass className="w-4 h-4" />
                  </button>
                )}
                <TopQuickBar
                  compact
                  themeId={themeId}
                  backgroundId={backgroundId}
                  sfxEnabled={sfxEnabled}
                  bgmEnabled={bgmEnabled}
                  onChangeTheme={setThemeId}
                  onChangeBackground={setBackgroundId}
                  onToggleSfx={() => setSfxEnabled((v) => !v)}
                  onToggleBgm={() => setBgmEnabled((v) => !v)}
                />
              </div>
            </div>
          </div>

          {/* 3-2-1 Countdown Overlay */}
          {hud.countdown > 0 && !paused && !victory && (
            <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
              <div
                key={hud.countdown}
                className="animate-pop-bounce px-8 py-4 rounded-3xl bg-[var(--surface-strong)] border border-[var(--border)] shadow-lg text-center"
              >
                <div className="font-mono-num text-6xl font-bold text-[var(--accent)] leading-none">
                  {hud.countdown}
                </div>
                <div className="text-xs font-medium text-[var(--ink-muted)] mt-2">
                  準備出發 · 避開軌道邊緣
                </div>
              </div>
            </div>
          )}

          {/* Bottom single flat control hint */}
          <div className="fixed bottom-2 left-0 right-0 z-10 pointer-events-none flex justify-center px-3">
            <div className="text-[11px] sm:text-xs text-[var(--ink)] bg-white/65 border border-[var(--border)] px-3.5 py-1 rounded-xl whitespace-nowrap">
              {hud.shocked
                ? `觸碰邊界！罰 +${activeTrack.penaltySeconds} 秒，回到起點`
                : hud.controlMode === 'gyro'
                ? '陀螺儀控制中 · 傾斜手機引導小動物前進'
                : '拖曳滑鼠／觸控或使用方向鍵引導小動物前進'}
            </div>
          </div>

          {/* ---- Pause Modal ---- */}
          {paused && !victory && (
            <div
              className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/30 animate-fade-in"
              role="dialog"
              aria-modal="true"
              aria-label="遊戲暫停"
            >
              <div className="soft-card-strong w-full max-w-sm rounded-3xl p-6 space-y-5">
                <div className="text-center">
                  <h2 className="text-2xl font-bold">暫停休息中</h2>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    {DIFFICULTY_META[activeTrack.difficulty].label} ·{' '}
                    {activeTrack.name} · 已進行 {formatTimeMs(totalLiveMs)}
                  </p>
                </div>

                {/* Quick inline Theme & Background pickers */}
                <div className="space-y-3 pt-2 border-t border-[var(--border)]">
                  <div>
                    <div className="text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      粉彩主題
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setThemeId(t.id);
                          }}
                          className={`min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1 border cursor-pointer ${
                            t.id === themeId
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border)] bg-white/70'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: t.swatch }}
                          />
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      風景背景
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {BACKGROUNDS.map((bg) => (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setBackgroundId(bg.id);
                          }}
                          className={`min-h-[36px] px-1 rounded-xl text-[11px] font-medium border truncate cursor-pointer ${
                            bg.id === backgroundId
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-bold'
                              : 'border-[var(--border)] bg-white/70'
                          }`}
                        >
                          {bg.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      陀螺儀靈敏度
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['low', 'medium', 'high'] as GyroSensitivity[]).map(
                        (lv) => (
                          <button
                            key={lv}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setGyroSensitivity(lv);
                            }}
                            className={`min-h-[38px] rounded-xl text-xs font-bold border cursor-pointer ${
                              lv === gyroSensitivity
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                : 'border-[var(--border)] bg-white/70 text-[var(--ink-muted)]'
                            }`}
                          >
                            {GYRO_SENSITIVITY_META[lv].label}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setPaused(false);
                    }}
                    className="btn-primary w-full min-h-[46px] rounded-2xl text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    繼續遊戲
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleRestartTrack}
                      className="btn-soft min-h-[44px] rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      重新開始
                    </button>
                    <button
                      type="button"
                      onClick={handleAbandon}
                      className="btn-soft min-h-[44px] rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Flag className="w-4 h-4" />
                      放棄回選關
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---- Victory Modal ---- */}
          {victory && (
            <div
              className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/30 animate-fade-in"
              role="dialog"
              aria-modal="true"
              aria-label="成功過關"
            >
              <div className="soft-card-strong w-full max-w-lg max-h-[92dvh] rounded-3xl flex flex-col overflow-hidden">
                <div className="p-5 sm:p-6 text-center space-y-3 border-b border-[var(--border)] bg-[var(--surface-soft)]/50">
                  <div className="flex justify-center">
                    <div
                      className="w-20 h-20 rounded-3xl flex items-center justify-center animate-pop-bounce"
                      style={{ backgroundColor: activeTheme.swatchSoft }}
                    >
                      <AnimalAvatar animalId={animalId} size={62} />
                    </div>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">成功抵達終點！</h2>
                    <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
                      僅計入本次「{DIFFICULTY_META[activeTrack.difficulty].label} ·{' '}
                      {activeTrack.name}」
                      {victory.rank !== null && (
                        <span className="ml-1.5 font-bold text-[var(--accent-strong)]">
                          · 第 {victory.rank} 名（本次）
                          {victory.isNewBest ? ' ★ 新紀錄' : ''}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Score Breakdown */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="rounded-2xl bg-[var(--surface-strong)] border border-[var(--border)] py-2.5 px-2">
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        實際耗時
                      </div>
                      <div className="font-mono-num text-sm sm:text-base font-bold mt-0.5">
                        {formatTimeMs(victory.rawMs)}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[var(--surface-strong)] border border-[var(--border)] py-2.5 px-2">
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        碰撞罰秒
                      </div>
                      <div className="font-mono-num text-sm sm:text-base font-bold mt-0.5">
                        +{victory.penaltySeconds}s
                        <span className="text-[11px] text-[var(--ink-muted)] font-normal ml-1">
                          ({victory.collisions}次)
                        </span>
                      </div>
                    </div>
                    <div
                      className="rounded-2xl border py-2.5 px-2"
                      style={{
                        backgroundColor: activeTheme.swatchSoft,
                        borderColor: activeTheme.accentColor,
                      }}
                    >
                      <div className="text-[11px] font-bold text-[var(--ink)]">
                        最終總成績
                      </div>
                      <div className="font-mono-num text-sm sm:text-base font-bold mt-0.5 text-[var(--accent-strong)]">
                        {formatTimeMs(victory.totalMs)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Top 5 preview for this track */}
                <div className="flex-1 overflow-y-auto nice-scroll px-5 sm:px-6 py-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[var(--ink-muted)]">
                      本關前 5 名排行榜
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setLeaderboardModalTrackId(activeTrack.id);
                      }}
                      className="text-xs font-bold text-[var(--accent-strong)] hover:underline cursor-pointer"
                    >
                      查看全部關卡
                    </button>
                  </div>
                  <div className="divide-y divide-[var(--border)]">
                    {victoryBoard.map((entry, idx) => {
                      const isThisRun = entry.runId === victory.runId;
                      return (
                        <div
                          key={entry.runId}
                          className={`flex items-center gap-2.5 py-2 px-2 rounded-xl ${
                            isThisRun ? 'bg-[var(--highlight-row)]' : ''
                          }`}
                        >
                          <span className="font-mono-num text-sm font-bold w-5 text-center shrink-0">
                            {idx + 1}
                          </span>
                          <AnimalAvatar animalId={entry.animalId} size={30} />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold truncate">
                              {entry.name}
                              {isThisRun && (
                                <span className="ml-1 text-xs text-[var(--accent-strong)]">
                                  （本次）
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="font-mono-num text-sm font-bold shrink-0">
                            {formatTimeMs(entry.totalMs)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Action buttons — strictly scoped to single-run choice (no auto-next across difficulties) */}
                <div className="p-4 sm:px-6 border-t border-[var(--border)] grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleAbandon}
                    className="btn-soft min-h-[44px] rounded-xl text-sm font-medium cursor-pointer"
                  >
                    重新選難度
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartTrack}
                    className="btn-soft min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    重玩本關
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setLeaderboardModalTrackId(activeTrack.id);
                    }}
                    className="btn-primary min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    本關排行
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= LEADERBOARD MODAL ================= */}
      <LeaderboardModal
        open={Boolean(leaderboardModalTrackId)}
        initialTrackId={leaderboardModalTrackId ?? activeTrackId}
        currentRunId={currentRunId}
        onClose={() => setLeaderboardModalTrackId(null)}
        onDataChanged={refreshBoards}
      />
    </div>
  );
}
