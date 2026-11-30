import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { POWERUP_DEFS } from '../game/config';
import { PowerUpIcon } from './PowerUpIcon';
import type { HUDState, Language } from '../game/types';
import type { Translations } from '../i18n/translations';

interface GameplayHUDProps {
  hud: HUDState;
  t: Translations;
  lang: Language;
  muted: boolean;
  showTouchControls: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onActivateHoverboard: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
}

export function GameplayHUD({
  hud,
  t,
  lang,
  muted,
  showTouchControls,
  onPause,
  onToggleMute,
  onActivateHoverboard,
  onMoveLeft,
  onMoveRight,
  onJump,
  onSlide,
}: GameplayHUDProps) {
  const [coinPop, setCoinPop] = useState(false);
  const [multPop, setMultPop] = useState(false);
  const [displayValuesScore, setDisplayValuesScore] = useState(hud.valuesScore);
  const displayScoreRef = useRef(hud.valuesScore);
  const prevScoreRef = useRef(hud.valuesScore);
  const prevCoinPulseRef = useRef(hud.coinPulseId ?? 0);
  const prevMultRef = useRef(hud.multiplier);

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
      {speedLinesAlpha > 0.04 && (
        <svg
          aria-hidden="true"
          data-testid="hud-speed-lines"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          className="fixed inset-0 w-full h-full pointer-events-none transition-opacity duration-150"
          style={{ opacity: speedLinesAlpha * 0.46 }}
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
      )}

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

            {/* Active Power-Up Timer Strip — Positioned HIGH below top scoreboard (well clear of bottom thumb zone) */}
            {hud.activePowerUps.length > 0 && (
              <div
                data-testid="hud-active-powerups"
                className="flex flex-wrap items-center gap-1.5"
              >
                {hud.activePowerUps.map((pu) => {
                  const def = POWERUP_DEFS[pu.type];
                  const pct = Math.max(
                    0,
                    Math.min(100, (pu.remaining / pu.duration) * 100)
                  );
                  const isExpiring = pu.remaining <= 2.0;
                  return (
                    <div
                      key={pu.type}
                      data-testid={`hud-powerup-${pu.type}`}
                      data-expiring={isExpiring ? 'true' : 'false'}
                      className={`animate-powerup-in flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#08121e]/94 border shadow-lg min-w-[148px] ${
                        isExpiring ? 'animate-pulse' : ''
                      }`}
                      style={{
                        borderColor: isExpiring ? '#fb7185' : `${def.color}e0`,
                        boxShadow: isExpiring
                          ? '0 4px 18px rgba(251, 113, 133, 0.45)'
                          : `0 4px 18px ${def.color}42`,
                      }}
                    >
                      <PowerUpIcon type={pu.type} size={20} />
                      <div className="flex flex-col flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 text-xs sm:text-[13px] [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
                          <span className="font-extrabold text-[#f8fafc] truncate">
                            {lang === 'ar' ? def.ar : def.en}
                          </span>
                          <span
                            className={`font-mono-num font-black shrink-0 ${
                              isExpiring ? 'text-[#fb7185]' : 'text-[#fde047]'
                            }`}
                          >
                            {pu.remaining.toFixed(1)}s
                          </span>
                        </div>
                        <div className="h-2 w-full bg-white/14 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full rounded-full transition-all duration-100"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: isExpiring ? '#f43f5e' : def.color,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* One-Time First-Run Multiplier Explanation (hidden while active power-up cards are shown) */}
            {hud.showMultiplierIntroHint && hud.activePowerUps.length === 0 && (
              <div
                data-testid="hud-multiplier-hint"
                className="animate-modal-in px-3.5 py-1.5 rounded-xl bg-[#08121e]/92 border border-[#fbbf24]/55 text-[#fef08a] text-xs sm:text-sm font-bold shadow-md [text-shadow:0_1px_3px_rgba(0,0,0,0.88)] max-w-[300px]"
              >
                {t.multiplierFirstRunHint}
              </div>
            )}
          </div>

          {/* Utility Controls (Mute & Pause) + Incoming Vehicle / Chaser Warnings */}
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                data-ui-interactive="true"
                aria-label={t.muteAll}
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
                aria-label={t.pause}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#08121e]/92 hover:bg-[#112338] active:scale-95 border border-[#fbbf24]/50 text-[#f8fafc] shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-all cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>

            {/* Oncoming Moving Vehicle Warning (>=1.2s ahead) */}
            {hud.vehicleWarnings.length > 0 && (
              <div
                data-testid="hud-vehicle-warning"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7c1d1d]/95 border border-[#f97316]/90 text-[#fef08a] text-xs sm:text-sm font-extrabold animate-pulse shadow-[0_6px_18px_rgba(249,115,22,0.35)] [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#fbbf24]" />
                <span>{t.vehicleIncoming}</span>
              </div>
            )}

            {/* Chaser «الغفلة» Stage-Aware Status Cue */}
            {hud.chaserActive && (
              <div
                data-testid="hud-chaser-warning"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-md max-w-[330px] sm:max-w-[420px] [text-shadow:0_1px_3px_rgba(0,0,0,0.88)] ${
                  (hud.chaserStage ?? 1) >= 2
                    ? 'bg-[#4c0d17]/95 border border-[#fb7185]/85 text-[#ffe4e6] animate-pulse'
                    : 'bg-[#2a121b]/92 border border-[#f59e0b]/60 text-[#fde68a]'
                }`}
              >
                <span className="truncate">
                  {(hud.chaserStage ?? 1) >= 2
                    ? t.chaserWarningDanger
                    : t.chaserWarning}
                </span>
                <span className="font-mono-num text-[#5eead4] shrink-0">
                  ({hud.chaserPositivesRemaining})
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Brief Multiplier-Up Toast (e.g. "×2.0") */}
      {hud.multiplierToast && (
        <div className="fixed top-[88px] inset-x-0 flex justify-center pointer-events-none z-25">
          <div
            key={hud.multiplierToast.id}
            data-testid="hud-multiplier-toast"
            className="animate-float-hud flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-[#08121e]/95 border border-[#fbbf24]/85 shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
          >
            <Sparkles className="w-4 h-4 text-[#fde047]" />
            <span className="text-sm sm:text-base font-black text-[#f8fafc] [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
              {t.multiplierUpLabel}{' '}
              <strong className="font-mono-num text-[#fde047]">
                ×{hud.multiplierToast.value.toFixed(1)}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Brief Streak Milestone Celebration Banner */}
      {hud.streakCelebration && (
        <div className="fixed top-[132px] inset-x-0 flex justify-center pointer-events-none z-25">
          <div
            key={hud.streakCelebration.id}
            className="animate-modal-in flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-[#064e3b]/95 border border-[#fcd34d]/85 shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
          >
            <Sparkles className="w-4 h-4 text-[#fcd34d]" />
            <span className="text-sm sm:text-base font-black text-[#fef3c7] [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
              {t.streakMilestoneTitle} ×{hud.streakCelebration.milestone}
            </span>
          </div>
        </div>
      )}

      {/* Single Smooth Floating Value-Gate Notification (rises smoothly toward «رصيد القيم» & fades out — never stacks) */}
      {hud.recentFeedback && (
        <div className="fixed top-[28%] inset-x-0 flex justify-center pointer-events-none z-25 px-4">
          <div
            key={hud.recentFeedback.id}
            data-testid="hud-moral-feedback"
            className="animate-float-hud px-4 py-2 rounded-2xl border shadow-[0_10px_24px_rgba(0,0,0,0.58)] flex items-center gap-2"
            style={{
              backgroundColor: hud.recentFeedback.isPositive
                ? 'rgba(6, 78, 59, 0.95)'
                : 'rgba(110, 32, 24, 0.95)',
              borderColor: hud.recentFeedback.isPositive
                ? 'rgba(45, 212, 191, 0.85)'
                : 'rgba(249, 115, 22, 0.85)',
            }}
          >
            {hud.recentFeedback.isPositive ? (
              <span className="text-sm sm:text-base font-extrabold text-[#f8fafc] [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
                <strong className="font-mono-num text-[#fde047]">
                  +{hud.recentFeedback.delta}
                </strong>{' '}
                {t.valuesBalance} —{' '}
                {lang === 'ar' ? hud.recentFeedback.ar : hud.recentFeedback.en}
                {(hud.recentFeedback.powerAr || hud.recentFeedback.powerEn) && (
                  <span className="text-[#fde047] font-black">
                    {' '}
                    · ⚡{' '}
                    {lang === 'ar'
                      ? hud.recentFeedback.powerAr
                      : hud.recentFeedback.powerEn}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-xs sm:text-sm font-bold text-[#fde68a]">
                {lang === 'ar' ? hud.recentFeedback.ar : hud.recentFeedback.en} ·{' '}
                {t.streakBrokenNote}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Bottom Area: Optional Hoverboard Quick-Trigger + Optional Touch Pad (kept clear of timers!) */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-end justify-end gap-2">
          {hud.hoverboardCharges > 0 && !hud.hoverboardActive && (
            <button
              type="button"
              tabIndex={-1}
              data-ui-interactive="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onActivateHoverboard();
              }}
              className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#0a3638]/94 hover:bg-[#0f4f52] active:scale-95 border border-[#2dd4bf]/70 text-[#f8fafc] shadow-[0_8px_22px_rgba(0,0,0,0.5)] transition-all cursor-pointer shrink-0"
            >
              <PowerUpIcon type="hoverboard" size={18} />
              <div className="flex flex-col items-start leading-tight">
                <span className="text-xs font-extrabold">
                  {t.hoverboard} ({hud.hoverboardCharges})
                </span>
                <span className="text-[11px] text-[#99f6e4] font-semibold">
                  {t.hoverboardHint}
                </span>
              </div>
            </button>
          )}
        </div>

        {/* Optional On-Screen Touch Buttons */}
        {showTouchControls && (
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
        )}
      </div>
    </div>
  );
}
