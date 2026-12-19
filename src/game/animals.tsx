import type { AnimalId, AnimalMeta } from './types';

export const ANIMALS: AnimalMeta[] = [
  { id: 'shiba', name: '小柴犬', furMain: '#e8b374', furSub: '#fff4e4', cheek: '#f4a3a8' },
  { id: 'penguin', name: '圓滾企鵝', furMain: '#5d728a', furSub: '#ffffff', cheek: '#f6b3be' },
  { id: 'bunny', name: '粉紅小兔', furMain: '#f8d3de', furSub: '#fff9fb', cheek: '#f29bb2' },
  { id: 'seal', name: '海豹寶寶', furMain: '#dfe7ee', furSub: '#ffffff', cheek: '#f4b6c0' },
  { id: 'panda', name: '小熊貓', furMain: '#ffffff', furSub: '#474348', cheek: '#f6b5c0' },
  { id: 'cat', name: '奶油橘貓', furMain: '#f4c183', furSub: '#fff7ea', cheek: '#f5a8aa' },
  { id: 'capybara', name: '水豚君', furMain: '#c79f78', furSub: '#edd8c2', cheek: '#e8a29f' },
  { id: 'duck', name: '小黃鴨', furMain: '#fae084', furSub: '#fff9db', cheek: '#f5a69b' },
];

export const ANIMAL_MAP: Record<AnimalId, AnimalMeta> = {
  shiba: ANIMALS[0],
  penguin: ANIMALS[1],
  bunny: ANIMALS[2],
  seal: ANIMALS[3],
  panda: ANIMALS[4],
  cat: ANIMALS[5],
  capybara: ANIMALS[6],
  duck: ANIMALS[7],
};

export function pickRandomAnimalId(exclude?: AnimalId): AnimalId {
  const pool = exclude ? ANIMALS.filter((a) => a.id !== exclude) : ANIMALS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

/** Cute SVG avatar component for setup cards, HUD, and leaderboard rows */
export function AnimalAvatar({
  animalId,
  size = 48,
  shocked = false,
  className = '',
}: {
  animalId: AnimalId;
  size?: number;
  shocked?: boolean;
  className?: string;
}) {
  const ink = '#4a353e';
  const blush = '#f4a3b4';

  const renderEyes = () =>
    shocked ? (
      <g stroke={ink} strokeWidth="2.4" strokeLinecap="round">
        <path d="M21 28 L25 32 M25 28 L21 32" />
        <path d="M39 28 L43 32 M43 28 L39 32" />
      </g>
    ) : (
      <g fill={ink}>
        <circle cx="23" cy="30" r="2.7" />
        <circle cx="41" cy="30" r="2.7" />
        <circle cx="22.1" cy="29" r="0.9" fill="#fff" />
        <circle cx="40.1" cy="29" r="0.9" fill="#fff" />
      </g>
    );

  const renderMouth = () =>
    shocked ? (
      <circle cx="32" cy="39" r="3.4" fill="#fff" stroke={ink} strokeWidth="2" />
    ) : (
      <path
        d="M28.5 36.5 Q32 40 35.5 36.5"
        fill="none"
        stroke={ink}
        strokeWidth="2"
        strokeLinecap="round"
      />
    );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-label={ANIMAL_MAP[animalId].name}
    >
      {/* Ears / Accessories */}
      {animalId === 'shiba' && (
        <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M12 24 L16 8 L28 17 Z" fill="#e8b374" />
          <path d="M16 20 L18 12 L24 17 Z" fill="#fff4e4" stroke="none" />
          <path d="M52 24 L48 8 L36 17 Z" fill="#e8b374" />
          <path d="M48 20 L46 12 L40 17 Z" fill="#fff4e4" stroke="none" />
        </g>
      )}
      {animalId === 'cat' && (
        <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M13 25 L16 9 L28 18 Z" fill="#f4c183" />
          <path d="M17 21 L19 13 L24 18 Z" fill="#f9c2cc" stroke="none" />
          <path d="M51 25 L48 9 L36 18 Z" fill="#f4c183" />
          <path d="M47 21 L45 13 L40 18 Z" fill="#f9c2cc" stroke="none" />
        </g>
      )}
      {animalId === 'bunny' && (
        <g stroke={ink} strokeWidth="2.2">
          <ellipse cx="22" cy="14" rx="6" ry="11" transform="rotate(-10 22 14)" fill="#f8d3de" />
          <ellipse cx="22" cy="15" rx="3" ry="7" transform="rotate(-10 22 15)" fill="#fff5f8" stroke="none" />
          <ellipse cx="42" cy="14" rx="6" ry="11" transform="rotate(10 42 14)" fill="#f8d3de" />
          <ellipse cx="42" cy="15" rx="3" ry="7" transform="rotate(10 42 15)" fill="#fff5f8" stroke="none" />
        </g>
      )}
      {animalId === 'panda' && (
        <g fill="#474348" stroke={ink} strokeWidth="2">
          <circle cx="15" cy="17" r="7.5" />
          <circle cx="49" cy="17" r="7.5" />
        </g>
      )}
      {animalId === 'capybara' && (
        <g stroke={ink} strokeWidth="2.2">
          <circle cx="16" cy="19" r="5.5" fill="#c79f78" />
          <circle cx="48" cy="19" r="5.5" fill="#c79f78" />
        </g>
      )}
      {animalId === 'duck' && (
        <g>
          <path
            d="M30 12 Q32 4 36 11 Q39 6 39 13"
            fill="none"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Main Round Head */}
      <circle
        cx="32"
        cy="34"
        r="21"
        fill={ANIMAL_MAP[animalId].furMain}
        stroke={ink}
        strokeWidth="2.4"
      />

      {/* Inner face markings */}
      {animalId === 'shiba' && (
        <g>
          <ellipse cx="23" cy="23.5" rx="2.6" ry="1.8" fill="#fff4e4" />
          <ellipse cx="41" cy="23.5" rx="2.6" ry="1.8" fill="#fff4e4" />
          <ellipse cx="32" cy="40.5" rx="11.5" ry="9" fill="#fff4e4" />
        </g>
      )}
      {animalId === 'penguin' && (
        <ellipse cx="32" cy="36.5" rx="15" ry="14" fill="#ffffff" />
      )}
      {animalId === 'seal' && (
        <ellipse cx="32" cy="39" rx="12" ry="8.5" fill="#ffffff" />
      )}
      {animalId === 'panda' && (
        <g fill="#474348">
          <ellipse cx="22.5" cy="30" rx="6.2" ry="5.2" transform="rotate(-14 22.5 30)" />
          <ellipse cx="41.5" cy="30" rx="6.2" ry="5.2" transform="rotate(14 41.5 30)" />
        </g>
      )}
      {animalId === 'cat' && (
        <g>
          <path d="M27 16 L28 21 M32 14.5 L32 20 M37 16 L36 21" stroke="#c98544" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="32" cy="40" rx="10" ry="7.5" fill="#fff7ea" />
        </g>
      )}
      {animalId === 'capybara' && (
        <g>
          <ellipse cx="32" cy="38.5" rx="9" ry="6.8" fill="#e6cbb0" />
          {/* Little orange on head */}
          <circle cx="32" cy="12" r="5" fill="#f39c4f" stroke={ink} strokeWidth="2" />
          <path d="M32 7 Q34 4 36 6.5" stroke="#539e67" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* Cheeks */}
      <ellipse cx="16.5" cy="36.5" rx="3.8" ry="2.2" fill={blush} opacity="0.72" />
      <ellipse cx="47.5" cy="36.5" rx="3.8" ry="2.2" fill={blush} opacity="0.72" />

      {/* Eyes */}
      {animalId === 'panda' && !shocked ? (
        <g fill="#fff">
          <circle cx="23" cy="29.5" r="2.2" />
          <circle cx="41" cy="29.5" r="2.2" />
        </g>
      ) : (
        renderEyes()
      )}

      {/* Nose / Beak */}
      {animalId === 'penguin' || animalId === 'duck' ? (
        <ellipse
          cx="32"
          cy="36.5"
          rx={animalId === 'duck' ? 6.5 : 4.6}
          ry="3.2"
          fill="#f7a84a"
          stroke={ink}
          strokeWidth="1.8"
        />
      ) : (
        <>
          <ellipse cx="32" cy="33.8" rx="3" ry="2.1" fill={ink} />
          {renderMouth()}
        </>
      )}

      {/* Tiny shock spark lines */}
      {shocked && (
        <g stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round">
          <path d="M6 16 L11 19" />
          <path d="M58 16 L53 19" />
          <path d="M5 36 L9 35" />
          <path d="M59 36 L55 35" />
        </g>
      )}
    </svg>
  );
}

/**
 * Draws the adorable animal token directly on a 60fps HTML5 Canvas.
 * Matches the SVG design so there is seamless identity between menu and playfield.
 */
export function drawAnimalOnCanvas(
  ctx: CanvasRenderingContext2D,
  animalId: AnimalId,
  x: number,
  y: number,
  radius: number,
  options: { tilt?: number; shocked?: boolean; blink?: boolean } = {}
): void {
  const { tilt = 0, shocked = false, blink = false } = options;
  const meta = ANIMAL_MAP[animalId];
  const ink = '#4a353e';
  const s = radius / 21; // normalize to SVG radius=21

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Soft outer halo so the wand head stands out clearly inside the track
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3.5, 0, Math.PI * 2);
  ctx.fillStyle = shocked ? 'rgba(245, 158, 11, 0.36)' : 'rgba(255, 255, 255, 0.78)';
  ctx.fill();

  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ears / Top accessories
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = ink;

  if (animalId === 'shiba' || animalId === 'cat') {
    ctx.fillStyle = meta.furMain;
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(-14, -24);
    ctx.lineTo(-3, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.lineTo(14, -24);
    ctx.lineTo(3, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = animalId === 'cat' ? '#f9c2cc' : '#fff4e4';
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.lineTo(-12.5, -19.5);
    ctx.lineTo(-7, -15);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(14, -12);
    ctx.lineTo(12.5, -19.5);
    ctx.lineTo(7, -15);
    ctx.closePath();
    ctx.fill();
  } else if (animalId === 'bunny') {
    ctx.fillStyle = meta.furMain;
    ctx.save();
    ctx.translate(-9, -20);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.ellipse(0, 1, 2.7, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = meta.furMain;
    ctx.save();
    ctx.translate(9, -20);
    ctx.rotate(0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.ellipse(0, 1, 2.7, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (animalId === 'panda') {
    ctx.fillStyle = '#474348';
    ctx.beginPath();
    ctx.arc(-15, -16, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(15, -16, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (animalId === 'capybara') {
    ctx.fillStyle = meta.furMain;
    ctx.beginPath();
    ctx.arc(-15, -14, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(15, -14, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = shocked ? '#ffe8d6' : meta.furMain;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = shocked ? '#d9534f' : ink;
  ctx.stroke();

  // Inner markings
  if (animalId === 'shiba') {
    ctx.fillStyle = '#fff4e4';
    ctx.beginPath();
    ctx.ellipse(-9, -10.5, 2.6, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -10.5, 2.6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 6.5, 11.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (animalId === 'penguin') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 2.5, 14.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (animalId === 'seal') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 5, 12, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (animalId === 'panda') {
    ctx.fillStyle = '#474348';
    ctx.save();
    ctx.translate(-9.5, -4);
    ctx.rotate(-0.24);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(9.5, -4);
    ctx.rotate(0.24);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (animalId === 'cat') {
    ctx.fillStyle = '#fff7ea';
    ctx.beginPath();
    ctx.ellipse(0, 6, 10, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (animalId === 'capybara') {
    ctx.fillStyle = '#e6cbb0';
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 9, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Orange on head
    ctx.fillStyle = '#f39c4f';
    ctx.beginPath();
    ctx.arc(0, -21, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }

  // Cheeks
  ctx.fillStyle = 'rgba(244, 163, 180, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-14.5, 2.5, 3.6, 2.1, 0, 0, Math.PI * 2);
  ctx.ellipse(14.5, 2.5, 3.6, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  if (shocked) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.lineTo(-7, -2);
    ctx.moveTo(-7, -6);
    ctx.lineTo(-11, -2);
    ctx.moveTo(7, -6);
    ctx.lineTo(11, -2);
    ctx.moveTo(11, -6);
    ctx.lineTo(7, -2);
    ctx.stroke();
  } else if (blink) {
    ctx.strokeStyle = animalId === 'panda' ? '#fff' : ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11.5, -4);
    ctx.lineTo(-6.5, -4);
    ctx.moveTo(6.5, -4);
    ctx.lineTo(11.5, -4);
    ctx.stroke();
  } else if (animalId === 'panda') {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-9, -4.5, 2.2, 0, Math.PI * 2);
    ctx.arc(9, -4.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(-9, -4, 2.7, 0, Math.PI * 2);
    ctx.arc(9, -4, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-9.9, -5, 0.9, 0, Math.PI * 2);
    ctx.arc(8.1, -5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose / Beak / Mouth
  if (animalId === 'penguin' || animalId === 'duck') {
    ctx.fillStyle = '#f7a84a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 2.5, animalId === 'duck' ? 6.2 : 4.5, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(0, -0.2, 2.9, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (shocked) {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 5.2, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3.5, 2.8);
      ctx.quadraticCurveTo(0, 6.2, 3.5, 2.8);
      ctx.stroke();
    }
  }

  ctx.restore();
}
