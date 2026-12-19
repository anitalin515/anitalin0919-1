import { sampleTrackPoints } from '../game/tracks';
import type { TrackDefinition } from '../game/types';

export function TrackPreview({
  track,
  railColor,
  className = '',
}: {
  track: TrackDefinition;
  railColor: string;
  className?: string;
}) {
  const pts = sampleTrackPoints(
    track.controlPoints,
    12,
    track.smoothTension ?? 0.45
  );

  const d = pts
    .map((pt, i) => {
      const x = 14 + pt.x * 172;
      const y = 14 + pt.y * 82;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const start = pts[0];
  const end = pts[pts.length - 1];
  const strokeWidth =
    track.difficulty === 'easy'
      ? 16
      : track.difficulty === 'normal'
      ? 12.5
      : 9.5;

  return (
    <svg
      viewBox="0 0 200 110"
      className={`w-full h-full ${className}`}
      aria-hidden="true"
    >
      {/* Subtle drop shadow */}
      <path
        d={d}
        fill="none"
        stroke="rgba(74, 53, 62, 0.1)"
        strokeWidth={strokeWidth + 4}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0, 3)"
      />
      {/* Colored outer wire */}
      <path
        d={d}
        fill="none"
        stroke={railColor}
        strokeWidth={strokeWidth + 4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Cream inner path */}
      <path
        d={d}
        fill="none"
        stroke="#fffcf9"
        strokeWidth={strokeWidth - 1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Start circle */}
      <circle
        cx={14 + start.x * 172}
        cy={14 + start.y * 82}
        r={strokeWidth * 0.46}
        fill="#ffffff"
        stroke={railColor}
        strokeWidth="2.2"
      />
      {/* End star dot */}
      <circle
        cx={14 + end.x * 172}
        cy={14 + end.y * 82}
        r={strokeWidth * 0.48}
        fill="#fde68a"
        stroke="#d99838"
        strokeWidth="2.2"
      />
    </svg>
  );
}
