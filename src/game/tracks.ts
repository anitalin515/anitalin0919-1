import type { Difficulty, Point, TrackDefinition } from './types';

export const TRACKS: TrackDefinition[] = [
  // ============ EASY (5 tracks, +2s penalty, generous corridor) ============
  {
    id: 'easy-1',
    difficulty: 'easy',
    index: 1,
    name: '海浪弧線',
    description: '平緩起伏的海濱浪花，最適合熱身體驗。',
    defaultBackgroundId: 'beach',
    corridorRatio: 0.088,
    minCorridorPx: 30,
    penaltySeconds: 2,
    smoothTension: 0.5,
    controlPoints: [
      { x: 0.1, y: 0.52 },
      { x: 0.28, y: 0.34 },
      { x: 0.5, y: 0.62 },
      { x: 0.72, y: 0.36 },
      { x: 0.9, y: 0.52 },
    ],
  },
  {
    id: 'easy-2',
    difficulty: 'easy',
    index: 2,
    name: '微笑拱橋',
    description: '像大大的微笑一樣滑順下滑再輕輕爬升。',
    defaultBackgroundId: 'blue_sky',
    corridorRatio: 0.086,
    minCorridorPx: 30,
    penaltySeconds: 2,
    smoothTension: 0.5,
    controlPoints: [
      { x: 0.12, y: 0.3 },
      { x: 0.26, y: 0.6 },
      { x: 0.5, y: 0.74 },
      { x: 0.74, y: 0.6 },
      { x: 0.88, y: 0.3 },
    ],
  },
  {
    id: 'easy-3',
    difficulty: 'easy',
    index: 3,
    name: '棉花糖雲坡',
    description: '三段圓潤柔和的小坡，穩穩維持節奏就能過關。',
    defaultBackgroundId: 'meadow',
    corridorRatio: 0.082,
    minCorridorPx: 29,
    penaltySeconds: 2,
    smoothTension: 0.48,
    controlPoints: [
      { x: 0.09, y: 0.68 },
      { x: 0.22, y: 0.32 },
      { x: 0.38, y: 0.62 },
      { x: 0.56, y: 0.28 },
      { x: 0.74, y: 0.64 },
      { x: 0.91, y: 0.34 },
    ],
  },
  {
    id: 'easy-4',
    difficulty: 'easy',
    index: 4,
    name: '山丘散步',
    description: '沿著晨霧山坡悠閒轉彎，逐步往上攀登。',
    defaultBackgroundId: 'mountain',
    corridorRatio: 0.08,
    minCorridorPx: 28,
    penaltySeconds: 2,
    smoothTension: 0.45,
    controlPoints: [
      { x: 0.11, y: 0.76 },
      { x: 0.34, y: 0.72 },
      { x: 0.52, y: 0.5 },
      { x: 0.38, y: 0.3 },
      { x: 0.68, y: 0.26 },
      { x: 0.89, y: 0.28 },
    ],
  },
  {
    id: 'easy-5',
    difficulty: 'easy',
    index: 5,
    name: '彩虹轉角',
    description: '跨越湖面的一道大大的溫柔彩虹拱門。',
    defaultBackgroundId: 'lakeside',
    corridorRatio: 0.078,
    minCorridorPx: 28,
    penaltySeconds: 2,
    smoothTension: 0.5,
    controlPoints: [
      { x: 0.14, y: 0.78 },
      { x: 0.18, y: 0.46 },
      { x: 0.34, y: 0.24 },
      { x: 0.5, y: 0.2 },
      { x: 0.66, y: 0.24 },
      { x: 0.82, y: 0.46 },
      { x: 0.86, y: 0.78 },
    ],
  },

  // ============ NORMAL (5 tracks, +3s penalty, medium corridor) ============
  {
    id: 'normal-1',
    difficulty: 'normal',
    index: 1,
    name: 'S 形溪流',
    description: '蜿蜒優美的雙彎溪道，考驗連續轉彎的手感。',
    defaultBackgroundId: 'lakeside',
    corridorRatio: 0.068,
    minCorridorPx: 25,
    penaltySeconds: 3,
    smoothTension: 0.48,
    controlPoints: [
      { x: 0.12, y: 0.22 },
      { x: 0.42, y: 0.22 },
      { x: 0.36, y: 0.48 },
      { x: 0.18, y: 0.72 },
      { x: 0.52, y: 0.76 },
      { x: 0.64, y: 0.46 },
      { x: 0.88, y: 0.24 },
    ],
  },
  {
    id: 'normal-2',
    difficulty: 'normal',
    index: 2,
    name: '紙飛機迴圈',
    description: '如紙飛機滑翔俯衝再急拉升空的流暢軌跡。',
    defaultBackgroundId: 'blue_sky',
    corridorRatio: 0.066,
    minCorridorPx: 24,
    penaltySeconds: 3,
    smoothTension: 0.46,
    controlPoints: [
      { x: 0.1, y: 0.38 },
      { x: 0.28, y: 0.2 },
      { x: 0.24, y: 0.68 },
      { x: 0.46, y: 0.78 },
      { x: 0.56, y: 0.28 },
      { x: 0.76, y: 0.24 },
      { x: 0.72, y: 0.7 },
      { x: 0.9, y: 0.56 },
    ],
  },
  {
    id: 'normal-3',
    difficulty: 'normal',
    index: 3,
    name: '海龜島灣',
    description: '繞行整座沙灘小灣的 U 型折返曲線。',
    defaultBackgroundId: 'beach',
    corridorRatio: 0.064,
    minCorridorPx: 24,
    penaltySeconds: 3,
    smoothTension: 0.44,
    controlPoints: [
      { x: 0.11, y: 0.22 },
      { x: 0.12, y: 0.74 },
      { x: 0.3, y: 0.78 },
      { x: 0.32, y: 0.34 },
      { x: 0.52, y: 0.24 },
      { x: 0.62, y: 0.66 },
      { x: 0.78, y: 0.76 },
      { x: 0.89, y: 0.28 },
    ],
  },
  {
    id: 'normal-4',
    difficulty: 'normal',
    index: 4,
    name: '螺旋梯田',
    description: '一層層往中央收攏的茶園梯田，記得慢下來轉角。',
    defaultBackgroundId: 'mountain',
    corridorRatio: 0.064,
    minCorridorPx: 24,
    penaltySeconds: 3,
    smoothTension: 0.38,
    controlPoints: [
      { x: 0.1, y: 0.78 },
      { x: 0.86, y: 0.78 },
      { x: 0.88, y: 0.24 },
      { x: 0.16, y: 0.22 },
      { x: 0.14, y: 0.58 },
      { x: 0.68, y: 0.58 },
      { x: 0.68, y: 0.4 },
      { x: 0.36, y: 0.42 },
    ],
  },
  {
    id: 'normal-5',
    difficulty: 'normal',
    index: 5,
    name: '燈塔折線',
    description: '夕陽海岸邊的節奏折線，轉向時需穩定傾角。',
    defaultBackgroundId: 'sunset',
    corridorRatio: 0.062,
    minCorridorPx: 23,
    penaltySeconds: 3,
    smoothTension: 0.34,
    controlPoints: [
      { x: 0.1, y: 0.76 },
      { x: 0.26, y: 0.28 },
      { x: 0.4, y: 0.7 },
      { x: 0.56, y: 0.24 },
      { x: 0.72, y: 0.68 },
      { x: 0.89, y: 0.24 },
    ],
  },

  // ============ HARD (5 tracks, +4s penalty, narrow corridor) ============
  {
    id: 'hard-1',
    difficulty: 'hard',
    index: 1,
    name: '雙峰峽谷',
    description: '窄道陡峭的雙峰起伏，考驗極致微控與耐心。',
    defaultBackgroundId: 'mountain',
    corridorRatio: 0.052,
    minCorridorPx: 20,
    penaltySeconds: 4,
    smoothTension: 0.34,
    controlPoints: [
      { x: 0.09, y: 0.76 },
      { x: 0.2, y: 0.2 },
      { x: 0.32, y: 0.76 },
      { x: 0.45, y: 0.34 },
      { x: 0.56, y: 0.76 },
      { x: 0.69, y: 0.2 },
      { x: 0.81, y: 0.76 },
      { x: 0.91, y: 0.26 },
    ],
  },
  {
    id: 'hard-2',
    difficulty: 'hard',
    index: 2,
    name: '珊瑚迷陣',
    description: '五段垂直蛇行窄道，每個髮夾彎都需要精準煞車。',
    defaultBackgroundId: 'beach',
    corridorRatio: 0.051,
    minCorridorPx: 20,
    penaltySeconds: 4,
    smoothTension: 0.34,
    controlPoints: [
      { x: 0.1, y: 0.22 },
      { x: 0.1, y: 0.78 },
      { x: 0.27, y: 0.78 },
      { x: 0.27, y: 0.22 },
      { x: 0.44, y: 0.22 },
      { x: 0.44, y: 0.78 },
      { x: 0.62, y: 0.78 },
      { x: 0.62, y: 0.22 },
      { x: 0.79, y: 0.22 },
      { x: 0.79, y: 0.78 },
      { x: 0.91, y: 0.78 },
    ],
  },
  {
    id: 'hard-3',
    difficulty: 'hard',
    index: 3,
    name: '閃電峽灣',
    description: '急轉斜角與狹長橫向折返交錯的挑戰軌道。',
    defaultBackgroundId: 'blue_sky',
    corridorRatio: 0.05,
    minCorridorPx: 19,
    penaltySeconds: 4,
    smoothTension: 0.26,
    controlPoints: [
      { x: 0.1, y: 0.22 },
      { x: 0.44, y: 0.22 },
      { x: 0.12, y: 0.44 },
      { x: 0.88, y: 0.38 },
      { x: 0.34, y: 0.62 },
      { x: 0.88, y: 0.72 },
      { x: 0.14, y: 0.8 },
    ],
  },
  {
    id: 'hard-4',
    difficulty: 'hard',
    index: 4,
    name: '風車連環彎',
    description: '緊湊的草地雙層迴旋，轉彎方向快速切換。',
    defaultBackgroundId: 'meadow',
    corridorRatio: 0.05,
    minCorridorPx: 19,
    penaltySeconds: 4,
    smoothTension: 0.42,
    controlPoints: [
      { x: 0.09, y: 0.5 },
      { x: 0.18, y: 0.2 },
      { x: 0.3, y: 0.2 },
      { x: 0.3, y: 0.8 },
      { x: 0.46, y: 0.8 },
      { x: 0.46, y: 0.2 },
      { x: 0.62, y: 0.2 },
      { x: 0.62, y: 0.8 },
      { x: 0.78, y: 0.8 },
      { x: 0.78, y: 0.22 },
      { x: 0.91, y: 0.5 },
    ],
  },
  {
    id: 'hard-5',
    difficulty: 'hard',
    index: 5,
    name: '夕陽龍脊',
    description: '終極大師挑戰！逆向大螺旋直通金色終點。',
    defaultBackgroundId: 'sunset',
    corridorRatio: 0.049,
    minCorridorPx: 19,
    penaltySeconds: 4,
    smoothTension: 0.4,
    controlPoints: [
      { x: 0.09, y: 0.2 },
      { x: 0.9, y: 0.2 },
      { x: 0.9, y: 0.8 },
      { x: 0.1, y: 0.8 },
      { x: 0.1, y: 0.36 },
      { x: 0.74, y: 0.36 },
      { x: 0.74, y: 0.64 },
      { x: 0.26, y: 0.64 },
      { x: 0.26, y: 0.5 },
      { x: 0.56, y: 0.5 },
    ],
  },
];

export function getTracksByDifficulty(difficulty: Difficulty): TrackDefinition[] {
  return TRACKS.filter((t) => t.difficulty === difficulty);
}

export function getTrackById(trackId: string): TrackDefinition {
  return TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
}

/**
 * Generates smooth Catmull-Rom sampled polyline points from control points.
 * Uses centripetal-like clamping so corners never overshoot or fold on themselves.
 */
export function sampleTrackPoints(
  controlPoints: Point[],
  segmentsPerSpan = 20,
  tension = 0.45
): Point[] {
  if (controlPoints.length < 2) return [...controlPoints];
  const out: Point[] = [];
  const n = controlPoints.length;

  for (let i = 0; i < n - 1; i++) {
    const p0 = controlPoints[Math.max(0, i - 1)];
    const p1 = controlPoints[i];
    const p2 = controlPoints[i + 1];
    const p3 = controlPoints[Math.min(n - 1, i + 2)];

    const m1x = (p2.x - p0.x) * tension;
    const m1y = (p2.y - p0.y) * tension;
    const m2x = (p3.x - p1.x) * tension;
    const m2y = (p3.y - p1.y) * tension;

    for (let s = 0; s < segmentsPerSpan; s++) {
      const t = s / segmentsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;

      out.push({
        x: h00 * p1.x + h10 * m1x + h01 * p2.x + h11 * m2x,
        y: h00 * p1.y + h10 * m1y + h01 * p2.y + h11 * m2y,
      });
    }
  }

  out.push(controlPoints[n - 1]);
  return out;
}

/**
 * Closest distance from point (px, py) to segment (ax, ay)-(bx, by),
 * plus parametric projection t in [0..1].
 */
export function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { distSq: number; t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ey = py - ay;
    return { distSq: ex * ex + ey * ey, t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  const ex = px - cx;
  const ey = py - cy;
  return { distSq: ex * ex + ey * ey, t };
}
