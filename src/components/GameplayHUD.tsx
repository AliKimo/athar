import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Rocket,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MOTION_CONFIG, POWERUP_DEFS } from '../game/config';
import { PowerUpIcon } from './PowerUpIcon';
import type {
  FairnessSelfTestResult,
  HUDState,
  JumpVariant,
  Language,
  RollVariant,
} from '../game/types';
import type { Translations } from '../i18n/translations';

const JUMP_VARIANTS: readonly { id: JumpVariant; label: string }[] = [
  { id: 'J1', label: 'J1 Spread' },
  { id: 'J2', label: 'J2 Hurdle' },
  { id: 'J3', label: 'J3 Star' },
  { id: 'J4', label: 'J4 360° Salute' },
  { id: 'J5', label: 'J5 Backflip' },
  { id: 'J6', label: 'J6 Frontflip' },
  { id: 'J7', label: 'J7 Dive' },
  { id: 'J8', label: 'J8 Tuck' },
  { id: 'J9', label: 'J9 360+Flip' },
];

const ROLL_VARIANTS: readonly { id: RollVariant; label: string }[] = [
  { id: 'R1', label: 'R1 Somersault' },
  { id: 'R2', label: 'R2 Barrel' },
  { id: 'R3', label: 'R3 Dive' },
  { id: 'R4', label: 'R4 Slide' },
  { id: 'R5', label: 'R5 Quick' },
];

interface GameplayHUDProps {
  hud: HUDState;
  t: Translations;
  lang: Language;
  muted: boolean;
  showTouchControls: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onActivateHoverboard: () => void;
  onActivateHeadstart: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
  onForceJumpVariant?: (variant: JumpVariant) => void;
  onForceRollVariant?: (variant: RollVariant) => void;
  onToggleDebugOverlay?: (enabled: boolean) => void;
  onRestartWithSeed?: (seed: number) => void;
  onRunFairnessSelfTest?: () => FairnessSelfTestResult | null;
  onToggleAutoplayBot?: (enabled: boolean, speedMult?: number) => void;
}

interface HudSpeedLinesProps {
  alpha: number;
}

const HudSpeedLines = memo(function HudSpeedLines({ alpha }: HudSpeedLinesProps) {
  if (alpha <= 0.04) return null;
  return (
    <svg
      aria-hidden="true"
      data-testid="hud-speed-lines"
      viewBox="0 0 1000 600"
      preserveAspectRatio="none"
      className="fixed inset-0 w-full h-full pointer-events-none transition-opacity duration-150"
      style={{ opacity: alpha * 0.46 }}
    >
      <g stroke="#f8fafc" strokeLinecap="round" fill="none">
        {/* Outer-left peripheral streaks (middle/lower sides only, sky kept 100% clean) */}
        <line x1="-10" y1="215" x2="72" y2="232" strokeWidth="2.0" opacity="0.58" />
        <line x1="-10" y1="295" x2="64" y2="298" strokeWidth="2.4" opacity="0.68" />
        <line x1="-10" y1="378" x2="74" y2="364" strokeWidth="1.8" opacity="0.54" />
        <line x1="-10" y1="462" x2="88" y2="428" strokeWidth="2.2" opacity="0.62" />
        {/* Outer-right peripheral streaks (middle/lower sides only, sky kept 100% clean) */}
        <line x1="1010" y1="215" x2="928" y2="232" strokeWidth="2.0" opacity="0.58" />
        <line x1="1010" y1="295" x2="936" y2="298" strokeWidth="2.4" opacity="0.68" />
        <line x1="1010" y1="378" x2="926" y2="364" strokeWidth="1.8" opacity="0.54" />
        <line x1="1010" y1="462" x2="912" y2="428" strokeWidth="2.2" opacity="0.62" />
      </g>
    </svg>
  );
});

interface HudUtilityControlsProps {
  muted: boolean;
  muteLabel: string;
  pauseLabel: string;
  onToggleMute: () => void;
  onPausePointerDown: () => void;
  onPausePointerClear: () => void;
  onPauseClick: () => void;
}

const HudUtilityControls = memo(function HudUtilityControls({
  muted,
  muteLabel,
  pauseLabel,
  onToggleMute,
  onPausePointerDown,
  onPausePointerClear,
  onPauseClick,
}: HudUtilityControlsProps) {
  return (
    <div className="flex items-center gap-1.5 pointer-events-auto">
      <button
        type="button"
        tabIndex={-1}
        data-ui-interactive="true"
        aria-label={muteLabel}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMute();
        }}
        className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#08121e]/92 hover:bg-[#112338] active:scale-95 border border-[#2dd4bf]/30 text-[#f8fafc] shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-all cursor-pointer"
      >
        {muted ? (
          <VolumeX className="w-4 h-4 text-[#fb7185]" />
        ) : (
          <Volume2 className="w-4 h-4 text-[#fbbf24]" />
        )}
      </button>
      <button
        type="button"
        tabIndex={-1}
        data-ui-interactive="true"
        data-testid="hud-pause-btn"
        aria-label={pauseLabel}
        onPointerDown={onPausePointerDown}
        onPointerUp={onPausePointerClear}
        onPointerLeave={onPausePointerClear}
        onPointerCancel={onPausePointerClear}
        onClick={(e) => {
          e.currentTarget.blur();
          onPauseClick();
        }}
        className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#08121e]/92 hover:bg-[#112338] active:scale-95 border border-[#fbbf24]/50 text-[#f8fafc] shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-all cursor-pointer"
      >
        <Pause className="w-4 h-4" />
      </button>
    </div>
  );
});

interface HudVehicleWarningProps {
  warningLane: number;
  t: Translations;
}

const HudVehicleWarning = memo(function HudVehicleWarning({
  warningLane,
  t,
}: HudVehicleWarningProps) {
  const laneText =
    warningLane === -1
      ? t.laneLeft
      : warningLane === 1
      ? t.laneRight
      : t.laneCenter;
  return (
    <div
      data-testid="hud-vehicle-warning"
      data-warning-lane={warningLane}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7c1d1d]/95 border border-[#f97316]/90 text-[#fef08a] text-xs sm:text-sm font-extrabold animate-pulse shadow-[0_6px_18px_rgba(249,115,22,0.35)] [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]"
    >
      <AlertTriangle className="w-4 h-4 shrink-0 text-[#fbbf24]" />
      <span>{t.vehicleIncoming}</span>
      <span
        data-testid="hud-vehicle-warning-lane"
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#450a0a]/90 border border-[#fbbf24]/50 text-[#fde047] text-[11px] sm:text-xs font-black"
      >
        {warningLane === -1 ? (
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : warningLane === 1 ? (
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{laneText}</span>
      </span>
    </div>
  );
});

interface HudStyleFlipToastProps {
  toast: NonNullable<HUDState['styleFlipToast']>;
  t: Translations;
}

const HudStyleFlipToast = memo(function HudStyleFlipToast({
  toast,
  t,
}: HudStyleFlipToastProps) {
  return (
    <div
      key={toast.id}
      data-testid="hud-flip-style-toast"
      className="fixed top-[102px] left-1/2 -translate-x-1/2 z-25 pointer-events-none flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#08121e]/90 border border-[#fde047]/70 text-[#fef08a] text-xs font-extrabold tracking-wide shadow-[0_4px_14px_rgba(250,204,21,0.3)]"
    >
      <span>
        {toast.labelAr ?? (toast.isBackflip ? t.flipStyleBack : t.flipStyleFront)}
      </span>
      {toast.bonusValues ? (
        <span className="font-mono-num text-[#34d399] font-black">
          +{toast.bonusValues}
        </span>
      ) : null}
    </div>
  );
});

interface HudChaserLabelProps {
  label: string;
}

const HudChaserLabel = memo(function HudChaserLabel({ label }: HudChaserLabelProps) {
  return (
    <div
      data-testid="hud-chaser-label"
      className="fixed bottom-4 start-4 z-25 pointer-events-none flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1a0b14]/92 border border-[#f87171]/60 text-[#fecaca] text-xs sm:text-sm font-extrabold shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
    >
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse shrink-0"
      />
      <span>{label}</span>
    </div>
  );
});

interface HudHoverboardButtonProps {
  charges: number;
  label: string;
  hint: string;
  onActivate: () => void;
}

const HudHoverboardButton = memo(function HudHoverboardButton({
  charges,
  label,
  hint,
  onActivate,
}: HudHoverboardButtonProps) {
  return (
    <button
      type="button"
      tabIndex={-1}
      data-ui-interactive="true"
      onClick={(e) => {
        e.currentTarget.blur();
        onActivate();
      }}
      className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#0a3638]/94 hover:bg-[#0f4f52] active:scale-95 border border-[#2dd4bf]/70 text-[#f8fafc] shadow-[0_8px_22px_rgba(0,0,0,0.5)] transition-all cursor-pointer shrink-0"
    >
      <PowerUpIcon type="hoverboard" size={18} />
      <div className="flex flex-col items-start leading-tight">
        <span className="text-xs font-extrabold">
          {label} ({charges})
        </span>
        <span className="text-[11px] text-[#99f6e4] font-semibold">
          {hint}
        </span>
      </div>
    </button>
  );
});

interface HudHeadstartButtonProps {
  charges: number;
  timeLeft: number;
  label: string;
  onActivate: () => void;
}

const HudHeadstartButton = memo(function HudHeadstartButton({
  charges,
  timeLeft,
  label,
  onActivate,
}: HudHeadstartButtonProps) {
  return (
    <button
      type="button"
      data-ui-interactive="true"
      data-testid="hud-headstart-btn"
      onClick={(e) => {
        e.currentTarget.blur();
        onActivate();
      }}
      className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 min-h-[46px] rounded-2xl bg-gradient-to-b from-[#0c3554] to-[#082238] hover:from-[#124970] hover:to-[#0c2f4d] active:scale-95 border border-[#fbbf24]/75 text-[#f8fafc] shadow-[0_8px_22px_rgba(0,0,0,0.52)] transition-all cursor-pointer shrink-0"
    >
      <Rocket className="w-5 h-5 text-[#fbbf24] shrink-0" aria-hidden="true" />
      <div className="flex flex-col items-start leading-tight">
        <span className="text-xs font-extrabold whitespace-nowrap">
          {label} ({charges})
        </span>
        <span className="font-mono-num text-[11px] text-[#fde68a] font-bold tabular-nums">
          {Math.ceil(Math.max(1, timeLeft))}s
        </span>
      </div>
    </button>
  );
});

interface HudTouchControlsProps {
  t: Translations;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onSlide: () => void;
  onJump: () => void;
}

const HudTouchControls = memo(function HudTouchControls({
  t,
  onMoveLeft,
  onMoveRight,
  onSlide,
  onJump,
}: HudTouchControlsProps) {
  return (
    <div
      dir="ltr"
      className="flex items-end justify-between px-2 pb-1 pointer-events-auto"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          data-ui-interactive="true"
          aria-label={t.left}
          onPointerDown={(e) => {
            e.preventDefault();
            onMoveLeft();
          }}
          className="w-14 h-14 rounded-xl bg-[#091218]/86 active:bg-[#108664] border border-white/20 flex items-center justify-center text-white"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          data-ui-interactive="true"
          aria-label={t.right}
          onPointerDown={(e) => {
            e.preventDefault();
            onMoveRight();
          }}
          className="w-14 h-14 rounded-xl bg-[#091218]/86 active:bg-[#108664] border border-white/20 flex items-center justify-center text-white"
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          data-ui-interactive="true"
          aria-label={t.slide}
          onPointerDown={(e) => {
            e.preventDefault();
            onSlide();
          }}
          className="w-14 h-14 rounded-xl bg-[#091218]/86 active:bg-[#108664] border border-white/20 flex items-center justify-center text-white"
        >
          <ArrowDown className="w-6 h-6" />
        </button>
        <button
          type="button"
          data-ui-interactive="true"
          aria-label={t.jump}
          onPointerDown={(e) => {
            e.preventDefault();
            onJump();
          }}
          className="w-14 h-14 rounded-xl bg-[#091218]/86 active:bg-[#108664] border border-white/20 flex items-center justify-center text-white"
        >
          <ArrowUp className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
});

export const GameplayHUD = memo(function GameplayHUD({
  hud,
  t,
  lang,
  muted,
  showTouchControls,
  onPause,
  onToggleMute,
  onActivateHoverboard,
  onActivateHeadstart,
  onMoveLeft,
  onMoveRight,
  onJump,
  onSlide,
  onForceJumpVariant,
  onForceRollVariant,
  onToggleDebugOverlay,
  onRestartWithSeed,
  onRunFairnessSelfTest,
  onToggleAutoplayBot,
}: GameplayHUDProps) {
  const [coinPop, setCoinPop] = useState(false);
  const [multPop, setMultPop] = useState(false);
  const [displayValuesScore, setDisplayValuesScore] = useState(hud.valuesScore);
  const [debugPanelOpen, setDebugPanelOpen] = useState(false);
  const [seedInput, setSeedInput] = useState('');
  const [selfTestResult, setSelfTestResult] =
    useState<FairnessSelfTestResult | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const displayScoreRef = useRef(hud.valuesScore);
  const prevScoreRef = useRef(hud.valuesScore);
  const prevCoinPulseRef = useRef(hud.coinPulseId ?? 0);
  const prevMultRef = useRef(hud.multiplier);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const clearPauseLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handlePausePointerDown = useCallback(() => {
    clearPauseLongPress();
    longPressFiredRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      longPressTimerRef.current = null;
      setDebugPanelOpen((prev) => !prev);
    }, Math.round(MOTION_CONFIG.general.debugLongPressS * 1000));
  }, [clearPauseLongPress]);

  const handlePauseClick = useCallback(() => {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    onPause();
  }, [onPause]);

  useEffect(() => {
    const pulseChanged = (hud.coinPulseId ?? 0) !== prevCoinPulseRef.current;
    const scoreIncreased = hud.valuesScore > prevScoreRef.current;
    prevScoreRef.current = hud.valuesScore;
    prevCoinPulseRef.current = hud.coinPulseId ?? 0;

    if (pulseChanged || scoreIncreased) {
      setCoinPop(true);
      const timer = window.setTimeout(() => setCoinPop(false), 180);
      return () => window.clearTimeout(timer);
    }
  }, [hud.valuesScore, hud.coinPulseId]);

  useEffect(() => {
    const target = hud.valuesScore;
    const start = displayScoreRef.current;
    if (start === target) return;
    if (target < start || Math.abs(target - start) <= 1) {
      displayScoreRef.current = target;
      setDisplayValuesScore(target);
      return;
    }
    const durationMs = 150;
    const startTime = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const tNorm = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - tNorm, 3);
      const val = Math.round(start + (target - start) * eased);
      displayScoreRef.current = val;
      setDisplayValuesScore(val);
      if (tNorm < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hud.valuesScore]);

  useEffect(() => {
    if (hud.multiplier > prevMultRef.current) {
      setMultPop(true);
      const timer = window.setTimeout(() => setMultPop(false), 260);
      prevMultRef.current = hud.multiplier;
      return () => window.clearTimeout(timer);
    }
    prevMultRef.current = hud.multiplier;
  }, [hud.multiplier]);

  const primaryPowerColor =
    hud.activePowerUps.length > 0
      ? POWERUP_DEFS[hud.activePowerUps[0].type].color
      : null;

  const speedLinesAlpha = Math.max(0, Math.min(1, hud.speedLinesIntensity ?? 0));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Peripheral High-Speed Edge Lines (strictly outer left/right edges only; ZERO top-sky lines) */}
      <HudSpeedLines alpha={speedLinesAlpha} />

      {/* Subtle Peripheral Superpower Empowerment Edge Glow (zero road obstruction) */}
      {primaryPowerColor && (
        <div
          aria-hidden="true"
          data-testid="hud-power-aura"
          className="fixed inset-0 pointer-events-none transition-all duration-300"
          style={{
            boxShadow: `inset 0 0 68px ${primaryPowerColor}38, inset 0 0 18px ${primaryPowerColor}48`,
          }}
        />
      )}

      {/* Progressive «الغفلة» Shadow Intensity Vignette (fades smoothly as runner outruns Ghafla over 10s) */}
      {hud.chaserActive && (hud.chaserStage ?? 0) >= 1 && (
        <div
          aria-hidden="true"
          data-testid="hud-ghafla-vignette"
          data-stage={hud.chaserStage ?? 1}
          className={`fixed inset-0 pointer-events-none transition-all duration-300 ${
            (hud.chaserStage ?? 1) >= 2 && (hud.chaserOutrunAlpha ?? 1) > 0.35
              ? 'animate-pulse'
              : ''
          }`}
          style={{
            opacity: Math.max(0, Math.min(1, hud.chaserOutrunAlpha ?? 1)),
            boxShadow:
              (hud.chaserStage ?? 1) >= 2
                ? 'inset 0 0 120px rgba(4, 2, 8, 0.82), inset 0 0 42px rgba(185, 28, 28, 0.48)'
                : 'inset 0 0 64px rgba(10, 4, 16, 0.46), inset 0 0 22px rgba(153, 27, 27, 0.22)',
          }}
        />
      )}

      {/* Top HUD Region: Scoreboard + Active Power-Up Timers (elevated away from bottom thumb zone) + Controls */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-2 max-w-[74%]">
            <div
              data-hud-panel="true"
              data-testid="hud-scoreboard"
              className={`flex flex-col gap-1 px-3.5 py-2 rounded-2xl bg-[#08121e]/92 border transition-all duration-150 ${
                coinPop
                  ? 'border-[#fde047]/85 shadow-[0_6px_22px_rgba(250,204,21,0.3)] scale-[1.03]'
                  : 'border-[#2dd4bf]/45 shadow-[0_8px_20px_rgba(4,9,18,0.58)] scale-100'
              }`}
            >
              {/* Row 1: Single Primary Counter — «رصيد القيم» with vibrant sunny-yellow coin emblem */}
              <div className="flex items-center gap-2">
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className={`shrink-0 transition-transform duration-150 ${
                    coinPop
                      ? 'scale-115 drop-shadow-[0_0_7px_rgba(254,240,138,0.85)]'
                      : 'scale-100 drop-shadow-[0_0_3px_rgba(250,204,21,0.55)]'
                  }`}
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9.5"
                    fill="#f59e0b"
                    stroke="#fef9c3"
                    strokeWidth="1.8"
                  />
                  <circle cx="12" cy="12" r="6.8" fill="#fde047" />
                  <polygon
                    points="12,6.5 13.6,10.4 17.5,12 13.6,13.6 12,17.5 10.4,13.6 6.5,12 10.4,10.4"
                    fill="#fffde7"
                  />
                </svg>
                <span className="text-xs sm:text-sm font-extrabold text-[#5eead4] [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
                  {t.valuesBalance}
                </span>
                <span
                  data-testid="hud-values-score"
                  className={`font-mono-num text-xl sm:text-2xl font-black leading-none hud-stroke transition-transform duration-150 origin-center ${
                    coinPop ? 'animate-counter-pop text-[#fde047]' : 'text-[#f8fafc]'
                  }`}
                >
                  {displayValuesScore.toLocaleString()}
                </span>
              </div>

              {/* Row 2: Crisp High-Contrast Secondary Stats — Distance, Multiplier, and Streak */}
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[#e2e8f0] border-t border-[#2dd4bf]/18 pt-1 [text-shadow:0_2px_4px_rgba(0,0,0,0.92)]">
                <span className="tabular-nums">
                  <strong
                    data-testid="hud-distance"
                    className="font-mono-num font-black text-[#f8fafc] hud-stroke"
                  >
                    {hud.distance}
                    {t.metersUnit}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span
                  data-testid="hud-multiplier"
                  className={`font-mono-num font-black text-[#fbbf24] hud-stroke inline-block ${
                    multPop ? 'animate-counter-pop' : ''
                  }`}
                >
                  ×{hud.multiplier.toFixed(1)}
                </span>
                {hud.streak >= 2 && (
                  <>
                    <span aria-hidden="true" className="text-white/35">
                      ·
                    </span>
                    <span
                      data-testid="hud-streak"
                      className="text-[#34d399] font-mono-num font-extrabold hud-stroke"
                    >
                      {t.streak} {hud.streak}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Utility Controls (Mute & Pause) + Incoming Vehicle / Chaser Warnings */}
          <div className="flex flex-col items-end gap-1.5">
            <HudUtilityControls
              muted={muted}
              muteLabel={t.muteAll}
              pauseLabel={t.pause}
              onToggleMute={onToggleMute}
              onPausePointerDown={handlePausePointerDown}
              onPausePointerClear={clearPauseLongPress}
              onPauseClick={handlePauseClick}
            />

            {/* Oncoming Moving Vehicle Warning (>=1.2s ahead, throttled to <=1 per 4s, with lane arrow) */}
            {hud.vehicleWarnings.length > 0 && (
              <HudVehicleWarning
                warningLane={hud.vehicleWarnings[0].lane}
                t={t}
              />
            )}
          </div>
        </div>
      </div>

      {/* Compact Circular Edge Power-Up Icons with SVG Circular Progress Ring & Readable >=14px Timer Inside Ring */}
      {hud.activePowerUps.length > 0 && (
        <div
          data-testid="hud-active-powerups"
          className="fixed top-[98px] sm:top-[106px] start-3 sm:start-4 flex flex-col items-center gap-2.5 pointer-events-none z-25"
        >
          {hud.activePowerUps.map((pu) => {
            const def = POWERUP_DEFS[pu.type];
            const ratio = Math.max(0, Math.min(1, pu.remaining / pu.duration));
            const isExpiring = pu.remaining <= 2.0;
            const ringRadius = 29;
            const circumference = 2 * Math.PI * ringRadius;
            const strokeDashoffset = circumference * (1 - ratio);
            const ringColor = isExpiring ? '#fb7185' : def.color;
            return (
              <div
                key={pu.type}
                data-testid={`hud-powerup-${pu.type}`}
                data-expiring={isExpiring ? 'true' : 'false'}
                title={lang === 'ar' ? def.ar : def.en}
                className={`animate-powerup-in relative w-[68px] h-[68px] flex flex-col items-center justify-center gap-0.5 rounded-full bg-[#08121e]/94 shadow-[0_6px_18px_rgba(0,0,0,0.62)] ${
                  isExpiring ? 'animate-pulse' : ''
                }`}
              >
                <svg
                  width="68"
                  height="68"
                  viewBox="0 0 68 68"
                  className="absolute inset-0 -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="34"
                    cy="34"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="34"
                    cy="34"
                    r={ringRadius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <PowerUpIcon type={pu.type} size={20} />
                <span
                  data-testid="hud-powerup-timer"
                  className={`relative z-10 font-mono-num text-[15px] font-black leading-none tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,0.95)] ${
                    isExpiring ? 'text-[#fb7185]' : 'text-[#fde047]'
                  }`}
                >
                  {pu.remaining.toFixed(1)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Subtle Style Flip Toast («أداء مميز» +5 Values, non-blocking, auto-fades) */}
      {hud.styleFlipToast && (
        <HudStyleFlipToast toast={hud.styleFlipToast} t={t} />
      )}

      {/* Hidden QA Debug & Stunt Tester Panel (opened ONLY via 1.5s long-press on Pause button) */}
      {debugPanelOpen && (
        <div
          dir="ltr"
          data-testid="hud-debug-panel"
          data-ui-interactive="true"
          className="fixed top-[5.6rem] right-3 z-40 pointer-events-auto w-[320px] max-h-[80vh] overflow-y-auto rounded-2xl bg-[#07111c]/96 border border-[#38bdf8]/60 p-3 text-[11px] text-[#e2e8f0] shadow-[0_14px_34px_rgba(0,0,0,0.72)] flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
            <span className="font-black text-xs text-[#38bdf8] tracking-wide">
              ATHAR QA & STUNT DEBUG
            </span>
            <button
              type="button"
              data-testid="debug-close-btn"
              onClick={() => setDebugPanelOpen(false)}
              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Close Debug Panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Force Jump Variants (J1..J9) */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-[#94a3b8]">
              <span>JUMP VARIANTS</span>
              <span className="text-[#fde047] font-mono-num">
                Active: {hud.debugTelemetry?.activeJumpVariant ?? 'J1'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {JUMP_VARIANTS.map((item) => {
                const isActive = hud.debugTelemetry?.activeJumpVariant === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`debug-force-${item.id}`}
                    onClick={() => onForceJumpVariant?.(item.id)}
                    className={`px-1.5 py-1 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0284c7] border-[#7dd3fc] text-white'
                        : 'bg-[#0f1f33] hover:bg-[#16304d] border-white/15 text-[#cbd5e1]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Force Roll Variants (R1..R5) */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-[#94a3b8]">
              <span>ROLL VARIANTS</span>
              <span className="text-[#34d399] font-mono-num">
                Active: {hud.debugTelemetry?.activeRollVariant ?? 'R1'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {ROLL_VARIANTS.map((item) => {
                const isActive = hud.debugTelemetry?.activeRollVariant === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`debug-force-${item.id}`}
                    onClick={() => onForceRollVariant?.(item.id)}
                    className={`px-1.5 py-1 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#059669] border-[#6ee7b7] text-white'
                        : 'bg-[#0f1f33] hover:bg-[#16304d] border-white/15 text-[#cbd5e1]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggles: 3D Wireframe Overlay & Autoplay Bot (4x) */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="debug-toggle-overlay-btn"
              onClick={() =>
                onToggleDebugOverlay?.(!(hud.debugTelemetry?.overlayEnabled ?? false))
              }
              className={`px-2 py-1.5 rounded-lg border text-[10px] font-extrabold cursor-pointer ${
                hud.debugTelemetry?.overlayEnabled
                  ? 'bg-[#ca8a04] border-[#fde047] text-white'
                  : 'bg-[#0f1f33] hover:bg-[#16304d] border-white/15 text-[#e2e8f0]'
              }`}
            >
              3D Overlay: {hud.debugTelemetry?.overlayEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              data-testid="debug-toggle-autoplay-btn"
              onClick={() =>
                onToggleAutoplayBot?.(!(hud.debugTelemetry?.autoplayEnabled ?? false), 4)
              }
              className={`px-2 py-1.5 rounded-lg border text-[10px] font-extrabold cursor-pointer ${
                hud.debugTelemetry?.autoplayEnabled
                  ? 'bg-[#7c3aed] border-[#c4b5fd] text-white'
                  : 'bg-[#0f1f33] hover:bg-[#16304d] border-white/15 text-[#e2e8f0]'
              }`}
            >
              Autoplay 4×: {hud.debugTelemetry?.autoplayEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {hud.debugTelemetry?.autoplayEnabled && (
            <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-[#1e1b4b]/80 border border-[#818cf8]/40 font-mono-num text-[10px]">
              <span>Bot Time: {hud.debugTelemetry.autoplayElapsedS}s</span>
              <span>Near-Misses: {hud.debugTelemetry.autoplayNearMisses}</span>
            </div>
          )}

          {/* Deterministic Seed & Restart */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              data-testid="debug-seed-input"
              placeholder={String(hud.debugTelemetry?.seed ?? '')}
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#0b1829] border border-white/20 text-[11px] font-mono-num text-white"
            />
            <button
              type="button"
              data-testid="debug-seed-restart-btn"
              onClick={() => {
                const parsed = Number(seedInput);
                const targetSeed =
                  Number.isFinite(parsed) && parsed > 0
                    ? parsed
                    : hud.debugTelemetry?.seed ?? 20260401;
                onRestartWithSeed?.(targetSeed);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[10px] cursor-pointer shrink-0"
            >
              Restart Seed
            </button>
          </div>

          {/* Live Fairness & Traffic Counters */}
          {hud.debugTelemetry && (
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 px-2 py-1.5 rounded-lg bg-[#0b1829] border border-white/10 font-mono-num text-[10px]">
              <span>Seed: {hud.debugTelemetry.seed}</span>
              <span>React T: {hud.debugTelemetry.reactionTimeS}s</span>
              <span>Vehicles: {hud.debugTelemetry.activeMovingVehicles}</span>
              <span>
                MinGap:{' '}
                {hud.debugTelemetry.minVehicleGap !== null
                  ? `${hud.debugTelemetry.minVehicleGap.toFixed(1)}m`
                  : '—'}
              </span>
              <span>OVERLAP_RES: {hud.debugTelemetry.counters.OVERLAP_RESOLVED}</span>
              <span>SPAWN_REJ: {hud.debugTelemetry.counters.SPAWN_REJECTED}</span>
              <span>UNFAIR_REJ: {hud.debugTelemetry.counters.UNFAIR_PATTERN_REJECTED}</span>
              <span>RETRIES: {hud.debugTelemetry.counters.CHUNK_RETRIES}</span>
            </div>
          )}

          {/* 10,000-Row Headless Fairness Self-Test */}
          <button
            type="button"
            data-testid="debug-run-selftest-btn"
            onClick={() => {
              const res = onRunFairnessSelfTest?.() ?? null;
              setSelfTestResult(res);
            }}
            className="w-full py-1.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white font-extrabold text-[11px] cursor-pointer"
          >
            Run 10,000-Row Self-Test
          </button>

          {selfTestResult && (
            <div
              data-testid="debug-selftest-results"
              className={`p-2 rounded-lg border font-mono-num text-[10px] ${
                selfTestResult.passed
                  ? 'bg-[#052e16]/85 border-[#22c55e]/60 text-[#dcfce7]'
                  : 'bg-[#450a0a]/85 border-[#ef4444]/60 text-[#fee2e2]'
              }`}
            >
              <div className="font-black mb-1 flex items-center justify-between">
                <span>SELF-TEST ({selfTestResult.rowsTested.toLocaleString()} rows)</span>
                <span>{selfTestResult.passed ? 'PASS' : 'FAIL'}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                <span>Unsolvable: {selfTestResult.unsolvableRows}</span>
                <span>Overlaps: {selfTestResult.vehicleOverlaps}</span>
                <span>FrustumSpawn: {selfTestResult.frustumSpawns}</span>
                <span>MinGap: {selfTestResult.minObservedGap}m</span>
                <span>MinReactT: {selfTestResult.minObservedReactionTime}s</span>
                <span>OverlapRes: {selfTestResult.overlapResolvedCounter}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* One-time Chaser Identification Label on First Appearance (kept at bottom edge, off player lane) */}
      {hud.showChaserLabel && <HudChaserLabel label={t.chaserLabel} />}

      {/* Minimal Floating Near-Miss "+3" Numbers Rising Directly Above the Player (0.5s fade-out) */}
      {(hud.nearMissPopups?.length ?? 0) > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-25 overflow-hidden"
        >
          {hud.nearMissPopups!.map((popup) => (
            <span
              key={popup.id}
              data-testid="hud-near-miss-popup"
              className="animate-near-miss fixed font-mono-num text-xl sm:text-2xl font-black text-[#fde047] hud-stroke drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
              style={{
                left: `${popup.screenX * 100}%`,
                top: `${popup.screenY * 100}%`,
              }}
            >
              +{popup.amount}
            </span>
          ))}
        </div>
      )}

      {/* Bottom Area: Optional Rocket Headstart + Hoverboard Quick-Triggers + Optional Touch Pad */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-end justify-end gap-2">
          {hud.headstartReady && hud.headstartCharges > 0 && (
            <HudHeadstartButton
              charges={hud.headstartCharges}
              timeLeft={hud.headstartTimeLeft}
              label={t.headstartBtn}
              onActivate={onActivateHeadstart}
            />
          )}
          {hud.hoverboardCharges > 0 && !hud.hoverboardActive && (
            <HudHoverboardButton
              charges={hud.hoverboardCharges}
              label={t.hoverboard}
              hint={t.hoverboardHint}
              onActivate={onActivateHoverboard}
            />
          )}
        </div>

        {/* Optional On-Screen Touch Buttons */}
        {showTouchControls && (
          <HudTouchControls
            t={t}
            onMoveLeft={onMoveLeft}
            onMoveRight={onMoveRight}
            onSlide={onSlide}
            onJump={onJump}
          />
        )}
      </div>
    </div>
  );
});
