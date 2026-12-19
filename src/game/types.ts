export type ThemeId = 'sakura' | 'seasalt' | 'mint' | 'apricot';

export type BackgroundId =
  | 'beach'
  | 'blue_sky'
  | 'meadow'
  | 'mountain'
  | 'sunset'
  | 'lakeside';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type Gender = 'male' | 'female' | 'other';

export type AnimalId =
  | 'shiba'
  | 'penguin'
  | 'bunny'
  | 'seal'
  | 'panda'
  | 'cat'
  | 'capybara'
  | 'duck';

export type GameScreen = 'TITLE' | 'LEVEL_SELECT' | 'PLAYING';

export type ControlMode = 'gyro' | 'pointer' | 'keyboard';

export interface Point {
  x: number;
  y: number;
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  swatch: string;
  swatchSoft: string;
  railColor: string;
  accentColor: string;
  particleColors: string[];
}

export interface BackgroundMeta {
  id: BackgroundId;
  name: string;
  mood: string;
  imageUrl: string;
  gradientFallback: string;
  ambientTone: 'petal' | 'cloud' | 'pollen' | 'spark' | 'bubble';
  ambientColor: string;
}

export interface AnimalMeta {
  id: AnimalId;
  name: string;
  furMain: string;
  furSub: string;
  cheek: string;
}

export interface TrackDefinition {
  id: string;
  difficulty: Difficulty;
  index: number;
  name: string;
  description: string;
  defaultBackgroundId: BackgroundId;
  /** Half-width ratio relative to min(playW, playH) for track corridor */
  corridorRatio: number;
  /** Minimum corridor half-width in CSS px so mobile stays playable */
  minCorridorPx: number;
  /** Penalty seconds added per wall collision */
  penaltySeconds: number;
  /** Normalized control points in [0..1] x [0..1] */
  controlPoints: Point[];
  /** Tension for Catmull-Rom smoothing (0.35 crisp, 0.5 smooth) */
  smoothTension?: number;
}

export interface PlayerProfile {
  name: string;
  gender: Gender;
  animalId: AnimalId;
}

export interface LeaderboardEntry {
  runId: string;
  trackId: string;
  name: string;
  gender: Gender;
  animalId: AnimalId;
  rawMs: number;
  collisions: number;
  penaltySeconds: number;
  totalMs: number;
  timestamp: number;
}

export type GyroSensitivity = 'low' | 'medium' | 'high';

export interface GamePreferences {
  themeId: ThemeId;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  gyroSensitivity: GyroSensitivity;
}

export const GYRO_SENSITIVITY_META: Record<
  GyroSensitivity,
  {
    label: string;
    deadzone: number;
    maxTiltDeg: number;
    curve: number;
    maxSpeed: number;
    smoothing: number;
  }
> = {
  low: {
    label: '柔和',
    deadzone: 4.8,
    maxTiltDeg: 38,
    curve: 1.85,
    maxSpeed: 92,
    smoothing: 4.2,
  },
  medium: {
    label: '適中',
    deadzone: 3.8,
    maxTiltDeg: 34,
    curve: 1.65,
    maxSpeed: 128,
    smoothing: 5.2,
  },
  high: {
    label: '靈敏',
    deadzone: 2.8,
    maxTiltDeg: 28,
    curve: 1.45,
    maxSpeed: 175,
    smoothing: 6.8,
  },
};

export interface LiveHudSnapshot {
  elapsedMs: number;
  collisions: number;
  penaltySeconds: number;
  progress: number; // 0..1
  inStartZone: boolean;
  startedMoving: boolean;
  shocked: boolean;
  countdown: number; // 3,2,1,0
  controlMode: ControlMode;
}

export interface VictoryResult {
  runId: string;
  trackId: string;
  rawMs: number;
  collisions: number;
  penaltySeconds: number;
  totalMs: number;
  rank: number | null; // 1..5 if made leaderboard
  isNewBest: boolean;
}

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; penaltySeconds: number; hint: string }
> = {
  easy: {
    label: '簡易',
    penaltySeconds: 2,
    hint: '寬敞步道 · 撞壁 +2 秒',
  },
  normal: {
    label: '一般',
    penaltySeconds: 3,
    hint: '曲折彎道 · 撞壁 +3 秒',
  },
  hard: {
    label: '困難',
    penaltySeconds: 4,
    hint: '精巧峽谷 · 撞壁 +4 秒',
  },
};

export const GENDER_LABELS: Record<Gender, string> = {
  male: '男生',
  female: '女生',
  other: '不透露',
};
