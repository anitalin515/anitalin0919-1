import { useEffect, useRef } from 'react';
import { drawAnimalOnCanvas } from '../game/animals';
import { soundEngine, triggerVibration } from '../game/audio';
import { BACKGROUND_MAP, THEME_MAP } from '../game/themes';
import { distanceToSegment, sampleTrackPoints } from '../game/tracks';
import {
  GYRO_SENSITIVITY_META,
  type AnimalId,
  type BackgroundId,
  type ControlMode,
  type GyroSensitivity,
  type LiveHudSnapshot,
  type Point,
  type ThemeId,
  type TrackDefinition,
} from '../game/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  kind: 'spark' | 'confetti';
}

interface AmbientDot {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

interface GameCanvasProps {
  track: TrackDefinition;
  animalId: AnimalId;
  themeId: ThemeId;
  backgroundId: BackgroundId;
  paused: boolean;
  gyroAuthorized: boolean;
  gyroSensitivity: GyroSensitivity;
  calibrateSignal: number;
  restartSignal: number;
  finished: boolean;
  onHudUpdate: (snapshot: LiveHudSnapshot) => void;
  onVictory: (payload: {
    rawMs: number;
    collisions: number;
    penaltySeconds: number;
  }) => void;
  onCollision?: (collisions: number, penaltySeconds: number) => void;
}

function createAmbientDots(w: number, h: number): AmbientDot[] {
  const dots: AmbientDot[] = [];
  for (let i = 0; i < 18; i++) {
    dots.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 2.5 + Math.random() * 4.5,
      vx: -6 + Math.random() * 14,
      vy: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.4,
    });
  }
  return dots;
}

export function GameCanvas({
  track,
  animalId,
  themeId,
  backgroundId,
  paused,
  gyroAuthorized,
  gyroSensitivity,
  calibrateSignal,
  restartSignal,
  finished,
  onHudUpdate,
  onVictory,
  onCollision,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mirror mutable props into refs so the 60fps loop never resets unnecessarily
  const propsRef = useRef({
    track,
    animalId,
    themeId,
    backgroundId,
    paused,
    gyroAuthorized,
    gyroSensitivity,
    finished,
    onHudUpdate,
    onVictory,
    onCollision,
  });

  useEffect(() => {
    propsRef.current = {
      track,
      animalId,
      themeId,
      backgroundId,
      paused,
      gyroAuthorized,
      gyroSensitivity,
      finished,
      onHudUpdate,
      onVictory,
      onCollision,
    };
  });

  // Trigger recalibration & restart via refs
  const calibrateRef = useRef(calibrateSignal);
  const restartRef = useRef(restartSignal);
  const needsRecalibrateRef = useRef(true);
  const needsResetRef = useRef(false);

  useEffect(() => {
    if (calibrateSignal !== calibrateRef.current) {
      calibrateRef.current = calibrateSignal;
      needsRecalibrateRef.current = true;
    }
  }, [calibrateSignal]);

  useEffect(() => {
    if (restartSignal !== restartRef.current) {
      restartRef.current = restartSignal;
      needsResetRef.current = true;
    }
  }, [restartSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudEmitTimer = 0;

    // Layout geometry (CSS px)
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let sampledPoints: Point[] = [];
    let corridorHalf = 28;
    let playerRadius = 13;
    let startPoint: Point = { x: 100, y: 100 };
    let goalPoint: Point = { x: 300, y: 300 };

    // Simulation state
    let px = 0;
    let py = 0;
    let vx = 0;
    let vy = 0;
    let elapsedMs = 0;
    let collisions = 0;
    let penaltySeconds = 0;
    let progress = 0;
    let countdownTimer = 2.6; // 3 -> 2 -> 1 -> GO
    let lastCountdownInt = 3;
    let shockTimer = 0;
    let hitstopTimer = 0;
    let shakePower = 0;
    let invulnWaitMove = true;
    let startedMoving = false;
    let victoryTriggered = false;
    let edgeDanger = 0; // 0..1 warning glow near rail
    let dashOffset = 0;
    let blinkTimer = 2.4;
    let animTime = 0;
    let activeTrackId = propsRef.current.track.id;

    // Control inputs
    let controlMode: ControlMode = propsRef.current.gyroAuthorized
      ? 'gyro'
      : 'pointer';
    let hasGyroSignal = false;
    let rawBeta = 0;
    let rawGamma = 0;
    let baseBeta = 0;
    let baseGamma = 0;
    let smoothGyroX = 0;
    let smoothGyroY = 0;

    let pointerActive = false;
    let pointerX = 0;
    let pointerY = 0;
    let pointerId: number | null = null;

    const heldKeys = new Set<string>();

    // VFX pools
    const particles: Particle[] = [];
    const floatingTexts: FloatingText[] = [];
    let ambientDots: AmbientDot[] = [];

    const buildGeometry = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(300, rect.width || window.innerWidth);
      height = Math.max(300, rect.height || window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const t = propsRef.current.track;
      const topPad = width < 640 ? 94 : 84;
      const bottomPad = width < 640 ? 52 : 48;
      const sidePad = width < 640 ? 22 : 44;

      const playW = Math.max(220, width - sidePad * 2);
      const playH = Math.max(220, height - topPad - bottomPad);
      const isPortrait = playH > playW * 1.12;

      const rawNorm = sampleTrackPoints(
        t.controlPoints,
        22,
        t.smoothTension ?? 0.45
      );

      // Map normalized coords cleanly into playfield (swap axes on portrait phones!)
      const mapped = rawNorm.map((pt) => {
        if (isPortrait) {
          return {
            x: sidePad + pt.y * playW,
            y: topPad + pt.x * playH,
          };
        }
        return {
          x: sidePad + pt.x * playW,
          y: topPad + pt.y * playH,
        };
      });

      sampledPoints = mapped;
      corridorHalf = Math.max(
        t.minCorridorPx,
        Math.min(playW, playH) * t.corridorRatio
      );
      playerRadius = Math.max(10.5, Math.min(18, corridorHalf * 0.44));
      startPoint = mapped[0];
      goalPoint = mapped[mapped.length - 1];

      if (ambientDots.length === 0) {
        ambientDots = createAmbientDots(width, height);
      }
    };

    const resetRun = () => {
      activeTrackId = propsRef.current.track.id;
      buildGeometry();
      px = startPoint.x;
      py = startPoint.y;
      vx = 0;
      vy = 0;
      elapsedMs = 0;
      collisions = 0;
      penaltySeconds = 0;
      progress = 0;
      countdownTimer = 2.6;
      lastCountdownInt = 3;
      shockTimer = 0;
      hitstopTimer = 0;
      shakePower = 0;
      invulnWaitMove = true;
      startedMoving = false;
      victoryTriggered = false;
      edgeDanger = 0;
      pointerActive = false;
      particles.length = 0;
      floatingTexts.length = 0;
      needsRecalibrateRef.current = true;
      needsResetRef.current = false;

      soundEngine.playCountdown(false);
      propsRef.current.onHudUpdate({
        elapsedMs: 0,
        collisions: 0,
        penaltySeconds: 0,
        progress: 0,
        inStartZone: true,
        startedMoving: false,
        shocked: false,
        countdown: 3,
        controlMode,
      });
    };

    const spawnSparks = (x: number, y: number) => {
      const colors = ['#f59e0b', '#fb7185', '#fde047', '#ffffff', '#f97316'];
      for (let i = 0; i < 24; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 210;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.35,
          size: 2.5 + Math.random() * 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: angle,
          vr: (Math.random() - 0.5) * 10,
          kind: 'spark',
        });
      }
    };

    const spawnConfetti = (x: number, y: number) => {
      const theme = THEME_MAP[propsRef.current.themeId];
      const colors = [...theme.particleColors, '#fde047', '#ffffff'];
      for (let i = 0; i < 72; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 280;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 110,
          life: 0,
          maxLife: 1.1 + Math.random() * 1.1,
          size: 5 + Math.random() * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 10,
          kind: 'confetti',
        });
      }
    };

    const handleCollision = () => {
      const t = propsRef.current.track;
      collisions += 1;
      penaltySeconds += t.penaltySeconds;
      shockTimer = 0.56;
      hitstopTimer = 0.065;
      shakePower = 11;
      vx = 0;
      vy = 0;
      pointerActive = false;

      soundEngine.playShock();
      triggerVibration([85, 35, 110]);
      spawnSparks(px, py);

      floatingTexts.push({
        x: px,
        y: Math.max(82, py - playerRadius - 12),
        text: `+${t.penaltySeconds} 秒`,
        life: 0,
        maxLife: 1.05,
        color: '#d9534f',
      });

      propsRef.current.onCollision?.(collisions, penaltySeconds);
    };

    // Input event handlers
    const onOrientation = (ev: DeviceOrientationEvent) => {
      if (ev.beta === null && ev.gamma === null) return;
      const b = ev.beta ?? 0;
      const g = ev.gamma ?? 0;
      rawBeta = b;
      rawGamma = g;
      if (!hasGyroSignal) {
        hasGyroSignal = true;
        baseBeta = b;
        baseGamma = g;
        controlMode = 'gyro';
      }
      if (needsRecalibrateRef.current) {
        baseBeta = b;
        baseGamma = g;
        smoothGyroX = 0;
        smoothGyroY = 0;
        needsRecalibrateRef.current = false;
      }
    };

    const updatePointerCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = clientX - rect.left;
      pointerY = clientY - rect.top;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (propsRef.current.paused || propsRef.current.finished) return;
      if (countdownTimer > 0 || shockTimer > 0) return;
      soundEngine.unlock();
      pointerId = ev.pointerId;
      pointerActive = true;
      updatePointerCoords(ev.clientX, ev.clientY);
      controlMode = 'pointer';
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!pointerActive || (pointerId !== null && ev.pointerId !== pointerId)) {
        return;
      }
      updatePointerCoords(ev.clientX, ev.clientY);
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (pointerId !== null && ev.pointerId === pointerId) {
        pointerActive = false;
        pointerId = null;
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(
          ev.key
        )
      ) {
        ev.preventDefault();
        soundEngine.unlock();
        heldKeys.add(ev.key.toLowerCase());
        controlMode = 'keyboard';
      }
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      heldKeys.delete(ev.key.toLowerCase());
    };

    const onBlur = () => {
      heldKeys.clear();
      pointerActive = false;
    };

    const onResize = () => {
      const oldStart = startPoint;
      const dx = oldStart ? px - oldStart.x : 0;
      const dy = oldStart ? py - oldStart.y : 0;
      const prevCorridor = corridorHalf || 1;
      buildGeometry();
      if (invulnWaitMove || elapsedMs === 0) {
        px = startPoint.x;
        py = startPoint.y;
      } else {
        const scale = corridorHalf / prevCorridor;
        px = Math.max(0, Math.min(width, startPoint.x + dx * scale));
        py = Math.max(0, Math.min(height, startPoint.y + dy * scale));
      }
    };

    window.addEventListener('deviceorientation', onOrientation);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);

    resetRun();

    const drawScene = () => {
      const theme = THEME_MAP[propsRef.current.themeId];
      const bgMeta = BACKGROUND_MAP[propsRef.current.backgroundId];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Apply decaying camera shake
      if (shakePower > 0.1) {
        const sx = (Math.random() - 0.5) * shakePower * 2;
        const sy = (Math.random() - 0.5) * shakePower * 2;
        ctx.translate(sx, sy);
      }

      // Layer 1: Gentle ambient particles matched to watercolor scene
      for (const dot of ambientDots) {
        ctx.save();
        ctx.globalAlpha = dot.alpha;
        ctx.fillStyle = bgMeta.ambientColor;
        ctx.translate(dot.x, dot.y);
        if (bgMeta.ambientTone === 'petal') {
          ctx.rotate(animTime * 0.6 + dot.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, dot.r * 1.3, dot.r * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, dot.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (sampledPoints.length >= 2) {
        const buildPath = () => {
          ctx.beginPath();
          ctx.moveTo(sampledPoints[0].x, sampledPoints[0].y);
          for (let i = 1; i < sampledPoints.length; i++) {
            ctx.lineTo(sampledPoints[i].x, sampledPoints[i].y);
          }
        };

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Layer 2: Soft watercolor drop shadow
        ctx.save();
        ctx.translate(0, 8);
        buildPath();
        ctx.strokeStyle = 'rgba(74, 53, 62, 0.14)';
        ctx.lineWidth = corridorHalf * 2 + 12;
        ctx.stroke();
        ctx.restore();

        // Layer 3: Outer energized pastel wire rail
        buildPath();
        ctx.strokeStyle =
          shockTimer > 0 ? '#e05a54' : theme.railColor;
        ctx.lineWidth = corridorHalf * 2 + 11;
        ctx.stroke();

        // Subtle crisp white rim highlight along outer rail
        buildPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = corridorHalf * 2 + 3;
        ctx.stroke();

        // Layer 4: High-contrast creamy inner corridor path
        buildPath();
        ctx.strokeStyle =
          shockTimer > 0
            ? 'rgba(255, 232, 224, 0.94)'
            : 'rgba(255, 252, 249, 0.93)';
        ctx.lineWidth = corridorHalf * 2 - 2;
        ctx.stroke();

        // Layer 5: Animated gentle directional dashed center line
        ctx.save();
        buildPath();
        ctx.strokeStyle = theme.accentColor;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 16]);
        ctx.lineDashOffset = -dashOffset;
        ctx.stroke();
        ctx.restore();

        // Layer 6: Start Safe Circle ("起點")
        const startPulse = 1 + Math.sin(animTime * 3.2) * 0.08;
        ctx.save();
        ctx.translate(startPoint.x, startPoint.y);
        ctx.beginPath();
        ctx.arc(0, 0, corridorHalf * 0.98 * startPulse, 0, Math.PI * 2);
        ctx.fillStyle = theme.swatchSoft;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = theme.railColor;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#4a353e';
        ctx.font = '700 11px "Zen Maru Gothic", "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('起點', 0, corridorHalf + 18);
        ctx.restore();

        // Layer 6b: Goal Arch ("終點")
        const goalPulse = 1 + Math.sin(animTime * 4.2) * 0.1;
        ctx.save();
        ctx.translate(goalPoint.x, goalPoint.y);
        ctx.beginPath();
        ctx.arc(0, 0, corridorHalf * 1.05 * goalPulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#d99838';
        ctx.stroke();

        // Cute checkered mini star inside Goal
        ctx.fillStyle = '#d99838';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const outerA = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          const innerA = outerA + Math.PI / 5;
          const rOut = corridorHalf * 0.44;
          const rIn = corridorHalf * 0.2;
          if (i === 0) ctx.moveTo(Math.cos(outerA) * rOut, Math.sin(outerA) * rOut);
          else ctx.lineTo(Math.cos(outerA) * rOut, Math.sin(outerA) * rOut);
          ctx.lineTo(Math.cos(innerA) * rIn, Math.sin(innerA) * rIn);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#4a353e';
        ctx.font = '700 11px "Zen Maru Gothic", "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('終點', 0, corridorHalf + 18);
        ctx.restore();
      }

      // Soft guide ribbon while dragging with mouse/touch
      if (pointerActive && !propsRef.current.paused && countdownTimer <= 0 && shockTimer <= 0) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(pointerX, pointerY);
        ctx.strokeStyle = theme.accentColor;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.restore();
      }

      // Layer 7: Cute Animal Electric Wand Head
      const speedMag = Math.hypot(vx, vy);
      const tilt = Math.max(-0.28, Math.min(0.28, vx * 0.0012));
      const bob = speedMag < 15 && shockTimer <= 0 ? Math.sin(animTime * 4) * 1.8 : 0;
      const shockShake = shockTimer > 0 ? Math.sin(animTime * 55) * 4.5 : 0;

      // Tiny shadow under animal token
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(px + shockShake, py + playerRadius * 0.72, playerRadius * 0.78, playerRadius * 0.32, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(74, 53, 62, 0.2)';
      ctx.fill();
      ctx.restore();

      drawAnimalOnCanvas(
        ctx,
        propsRef.current.animalId,
        px + shockShake,
        py + bob,
        playerRadius,
        {
          tilt,
          shocked: shockTimer > 0,
          blink: blinkTimer < 0.14,
        }
      );

      // Soft warm warning ring when getting close to the electrified edge
      if (!invulnWaitMove && shockTimer <= 0 && countdownTimer <= 0 && edgeDanger > 0.72) {
        const warnAlpha = Math.min(0.85, (edgeDanger - 0.72) / 0.28);
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, playerRadius + 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#f59e0b';
        ctx.globalAlpha = warnAlpha;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // Small ring showing current progress / safe start state
      if (invulnWaitMove && shockTimer <= 0 && countdownTimer <= 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, playerRadius + 7 + Math.sin(animTime * 5) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = theme.accentColor;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Layer 8: Sparks & Confetti Particles
      for (const p of particles) {
        const t = p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.kind === 'spark') {
          ctx.fillRect(-p.size * 1.4, -p.size * 0.4, p.size * 2.8, p.size * 0.8);
        } else {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.4, p.size * 1.2, p.size * 0.8);
        }
        ctx.restore();
      }

      // Floating penalty texts (+2 秒 / +3 秒 / +4 秒)
      for (const ft of floatingTexts) {
        const t = ft.life / ft.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.font = '700 18px "Zen Maru Gothic", "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (propsRef.current.track.id !== activeTrackId || needsResetRef.current) {
        resetRun();
      }

      animTime += dt;
      dashOffset = (dashOffset + dt * 26) % 48;
      blinkTimer -= dt;
      if (blinkTimer < 0) {
        blinkTimer = 2.6 + Math.random() * 2.6;
      }

      // Ambient drift runs softly even while paused
      for (const dot of ambientDots) {
        dot.x += (dot.vx + Math.sin(animTime + dot.phase) * 6) * dt;
        dot.y += dot.vy * dt;
        if (dot.y > height + 12) {
          dot.y = -12;
          dot.x = Math.random() * width;
        }
        if (dot.x < -12) dot.x = width + 12;
        if (dot.x > width + 12) dot.x = -12;
      }

      // Particles & floating texts update smoothly
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.kind === 'confetti' ? 320 * dt : 90 * dt;
        p.vx *= 0.985;
        p.rotation += p.vr * dt;
      }

      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.life += dt;
        ft.y -= 42 * dt;
        if (ft.life >= ft.maxLife) floatingTexts.splice(i, 1);
      }

      if (shakePower > 0) {
        shakePower = Math.max(0, shakePower - dt * 36);
      }

      // Skip simulation updates when paused or after victory
      if (!propsRef.current.paused && !propsRef.current.finished && !victoryTriggered) {
        if (hitstopTimer > 0) {
          hitstopTimer -= dt;
        } else if (countdownTimer > 0) {
          countdownTimer -= dt;
          const nextInt = Math.ceil(countdownTimer);
          if (nextInt !== lastCountdownInt && nextInt >= 1) {
            lastCountdownInt = nextInt;
            soundEngine.playCountdown(false);
          }
          if (countdownTimer <= 0) {
            countdownTimer = 0;
            soundEngine.playCountdown(true);
            if (hasGyroSignal) {
              baseBeta = rawBeta;
              baseGamma = rawGamma;
            }
          }
        } else {
          // Run timer continuously until reaching goal
          elapsedMs += dt * 1000;

          if (shockTimer > 0) {
            shockTimer -= dt;
            if (shockTimer <= 0) {
              shockTimer = 0;
              px = startPoint.x;
              py = startPoint.y;
              invulnWaitMove = true;
              startedMoving = false;
              edgeDanger = 0;
              if (hasGyroSignal) {
                baseBeta = rawBeta;
                baseGamma = rawGamma;
                smoothGyroX = 0;
                smoothGyroY = 0;
              }
            }
          } else {
            // Compute input velocity
            let targetVx = 0;
            let targetVy = 0;
            const maxSpeed = 300;
            let usingGyroThisFrame = false;

            // 1. Keyboard input
            let kx = 0;
            let ky = 0;
            if (heldKeys.has('arrowleft') || heldKeys.has('a')) kx -= 1;
            if (heldKeys.has('arrowright') || heldKeys.has('d')) kx += 1;
            if (heldKeys.has('arrowup') || heldKeys.has('w')) ky -= 1;
            if (heldKeys.has('arrowdown') || heldKeys.has('s')) ky += 1;

            if (kx !== 0 || ky !== 0) {
              const len = Math.hypot(kx, ky);
              targetVx = (kx / len) * (maxSpeed * 0.78);
              targetVy = (ky / len) * (maxSpeed * 0.78);
              controlMode = 'keyboard';
            } else if (pointerActive) {
              // 2. Smooth pointer drag chase (clamped max speed so no teleporting)
              const dx = pointerX - px;
              const dy = pointerY - py;
              const dist = Math.hypot(dx, dy);
              if (dist > 3) {
                const speed = Math.min(maxSpeed * 1.45, dist * 9.2);
                targetVx = (dx / dist) * speed;
                targetVy = (dy / dist) * speed;
              }
            } else if (hasGyroSignal) {
              // 3. Calm, tremor-filtered gyroscope tilt control with soft curve
              usingGyroThisFrame = true;
              const cfg =
                GYRO_SENSITIVITY_META[propsRef.current.gyroSensitivity];
              const wrapDelta = (cur: number, base: number) => {
                let d = cur - base;
                if (d > 180) d -= 360;
                if (d < -180) d += 360;
                return d;
              };
              const dBeta = wrapDelta(rawBeta, baseBeta);
              const dGamma = wrapDelta(rawGamma, baseGamma);
              const mapAxis = (val: number) => {
                const abs = Math.abs(val);
                if (abs < cfg.deadzone) return 0;
                const norm = Math.min(
                  1,
                  (abs - cfg.deadzone) / (cfg.maxTiltDeg - cfg.deadzone)
                );
                return Math.sign(val) * Math.pow(norm, cfg.curve);
              };
              const nx = mapAxis(dGamma);
              const ny = mapAxis(dBeta);
              const alpha = Math.min(1, dt * cfg.smoothing);
              smoothGyroX += (nx - smoothGyroX) * alpha;
              smoothGyroY += (ny - smoothGyroY) * alpha;

              // Gently scale speed for narrower screens so phones stay super steady
              const screenScale = Math.max(
                0.78,
                Math.min(1.08, Math.min(width, height) / 480)
              );
              const gyroSpeed = cfg.maxSpeed * screenScale;
              targetVx = smoothGyroX * gyroSpeed;
              targetVy = smoothGyroY * gyroSpeed;
              if (Math.abs(smoothGyroX) > 0.04 || Math.abs(smoothGyroY) > 0.04) {
                controlMode = 'gyro';
              }
            }

            // Smooth velocity integration (gentler damping for gyro mode)
            const lerpFactor = pointerActive
              ? Math.min(1, dt * 20)
              : usingGyroThisFrame
              ? Math.min(1, dt * 7.5)
              : Math.min(1, dt * 14);
            vx += (targetVx - vx) * lerpFactor;
            vy += (targetVy - vy) * lerpFactor;

            px += vx * dt;
            py += vy * dt;

            // Keep inside screen
            px = Math.max(playerRadius, Math.min(width - playerRadius, px));
            py = Math.max(playerRadius, Math.min(height - playerRadius, py));

            const distFromStart = Math.hypot(px - startPoint.x, py - startPoint.y);
            if (invulnWaitMove && distFromStart > corridorHalf * 0.65) {
              invulnWaitMove = false;
              startedMoving = true;
            }

            // Distance to closest polyline segment
            let minDistSq = Infinity;
            let bestSegIdx = 0;
            let bestT = 0;
            for (let i = 0; i < sampledPoints.length - 1; i++) {
              const a = sampledPoints[i];
              const b = sampledPoints[i + 1];
              const res = distanceToSegment(px, py, a.x, a.y, b.x, b.y);
              if (res.distSq < minDistSq) {
                minDistSq = res.distSq;
                bestSegIdx = i;
                bestT = res.t;
              }
            }

            const nearestDist = Math.sqrt(minDistSq);
            progress = Math.max(
              progress,
              Math.min(1, (bestSegIdx + bestT) / Math.max(1, sampledPoints.length - 1))
            );

            // Slightly more forgiving collision radius for phone gyroscope players
            const allowed =
              controlMode === 'gyro'
                ? corridorHalf - playerRadius * 0.62
                : corridorHalf - playerRadius * 0.82;
            edgeDanger = invulnWaitMove
              ? 0
              : Math.max(0, Math.min(1, nearestDist / Math.max(1, allowed)));

            // Check victory at Goal Arch
            const distToGoal = Math.hypot(px - goalPoint.x, py - goalPoint.y);
            if (distToGoal <= corridorHalf * 0.92 && progress > 0.6) {
              victoryTriggered = true;
              progress = 1;
              edgeDanger = 0;
              soundEngine.playVictory();
              triggerVibration([40, 40, 80]);
              spawnConfetti(goalPoint.x, goalPoint.y);
              propsRef.current.onVictory({
                rawMs: elapsedMs,
                collisions,
                penaltySeconds,
              });
            } else if (!invulnWaitMove) {
              if (nearestDist > allowed) {
                handleCollision();
              }
            }
          }
        }
      }

      drawScene();

      // Throttle HUD snapshots to ~15Hz so React never slows down the 60fps canvas
      hudEmitTimer += dt;
      if (hudEmitTimer >= 0.065) {
        hudEmitTimer = 0;
        propsRef.current.onHudUpdate({
          elapsedMs,
          collisions,
          penaltySeconds,
          progress,
          inStartZone: invulnWaitMove,
          startedMoving,
          shocked: shockTimer > 0,
          countdown: countdownTimer > 0 ? Math.ceil(countdownTimer) : 0,
          controlMode,
        });
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('deviceorientation', onOrientation);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full touch-none select-none cursor-crosshair"
      aria-label="電流急急樂遊戲畫布"
    />
  );
}
