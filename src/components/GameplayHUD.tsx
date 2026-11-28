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
  const prevScoreRef = useRef(hud.valuesScore);

  useEffect(() => {
    if (hud.valuesScore > prevScoreRef.current) {
      setCoinPop(true);
      const timer = window.setTimeout(() => setCoinPop(false), 120);
      prevScoreRef.current = hud.valuesScore;
      return () => window.clearTimeout(timer);
    }
    prevScoreRef.current = hud.valuesScore;
  }, [hud.valuesScore]);

  const primaryPowerColor =
    hud.activePowerUps.length > 0
      ? POWERUP_DEFS[hud.activePowerUps[0].type].color
      : null;

  const speedLinesAlpha = Math.max(0, Math.min(1, hud.speedLinesIntensity ?? 0));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Peripheral Anime Action Speed Lines (strictly outer edges; center 70% completely unobstructed) */}
      {speedLinesAlpha > 0.04 && (
        <svg
          aria-hidden="true"
          data-testid="hud-speed-lines"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          className="fixed inset-0 w-full h-full pointer-events-none transition-opacity duration-150"
          style={{ opacity: speedLinesAlpha * 0.58 }}
        >
          <g stroke="#f8fafc" strokeLinecap="round" fill="none">
            {/* Left edge radial anime streaks */}
            <line x1="-20" y1="65" x2="175" y2="140" strokeWidth="2.4" opacity="0.65" />
            <line x1="-20" y1="150" x2="140" y2="195" strokeWidth="1.6" opacity="0.52" />
            <line x1="-20" y1="245" x2="128" y2="262" strokeWidth="2.8" opacity="0.72" />
            <line x1="-20" y1="345" x2="132" y2="332" strokeWidth="1.8" opacity="0.58" />
            <line x1="-20" y1="445" x2="152" y2="395" strokeWidth="2.6" opacity="0.68" />
            <line x1="-20" y1="538" x2="188" y2="455" strokeWidth="2.0" opacity="0.6" />
            {/* Right edge radial anime streaks */}
            <line x1="1020" y1="65" x2="825" y2="140" strokeWidth="2.4" opacity="0.65" />
            <line x1="1020" y1="150" x2="860" y2="195" strokeWidth="1.6" opacity="0.52" />
            <line x1="1020" y1="245" x2="872" y2="262" strokeWidth="2.8" opacity="0.72" />
            <line x1="1020" y1="345" x2="868" y2="332" strokeWidth="1.8" opacity="0.58" />
            <line x1="1020" y1="445" x2="848" y2="395" strokeWidth="2.6" opacity="0.68" />
            <line x1="1020" y1="538" x2="812" y2="455" strokeWidth="2.0" opacity="0.6" />
            {/* Top & bottom corner accents */}
            <line x1="185" y1="-15" x2="270" y2="85" strokeWidth="1.8" opacity="0.46" />
            <line x1="815" y1="-15" x2="730" y2="85" strokeWidth="1.8" opacity="0.46" />
            <line x1="210" y1="615" x2="290" y2="510" strokeWidth="2.0" opacity="0.5" />
            <line x1="790" y1="615" x2="710" y2="510" strokeWidth="2.0" opacity="0.5" />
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

      {/* Clean Mobile-First Top Bar: ONE primary counter («رصيد القيم»), Distance, Multiplier, and Pause/Mute */}
      <div className="flex items-start justify-between gap-2">
        <div
          data-hud-panel="true"
          data-testid="hud-scoreboard"
          className={`flex flex-col gap-1 px-3.5 py-2 rounded-xl bg-[#071018]/88 border transition-all duration-150 ${
            coinPop
              ? 'border-[#fef08a]/65 shadow-[0_6px_18px_rgba(250,204,21,0.18)]'
              : 'border-[#2dd4bf]/40 shadow-[0_6px_18px_rgba(0,0,0,0.48)]'
          }`}
        >
          {/* Row 1: Single Primary Counter — «رصيد القيم» with vibrant sunny-yellow coin emblem */}
          <div className="flex items-center gap-2">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className={`shrink-0 transition-transform duration-150 ${
                coinPop
                  ? 'scale-108 drop-shadow-[0_0_5px_rgba(254,240,138,0.65)]'
                  : 'scale-100 drop-shadow-[0_0_3px_rgba(250,204,21,0.45)]'
              }`}
            >
              <circle
                cx="12"
                cy="12"
                r="9.5"
                fill="#eab308"
                stroke="#fef9c3"
                strokeWidth="1.8"
              />
              <circle cx="12" cy="12" r="6.8" fill="#fde047" />
              <polygon
                points="12,6.5 13.6,10.4 17.5,12 13.6,13.6 12,17.5 10.4,13.6 6.5,12 10.4,10.4"
                fill="#fffde7"
              />
            </svg>
            <span className="text-[11px] sm:text-xs font-bold text-[#99f6e4]">
              {t.valuesBalance}
            </span>
            <span
              data-testid="hud-values-score"
              className={`font-mono-num text-xl sm:text-2xl font-black leading-none hud-stroke transition-all duration-150 origin-center ${
                coinPop ? 'scale-105 text-[#fef08a]' : 'scale-100 text-white'
              }`}
            >
              {hud.valuesScore.toLocaleString()}
            </span>
          </div>

          {/* Row 2: Stats ONLY — Distance & Multiplier (plus streak when active) */}
          <div className="flex items-center gap-2 text-[11px] sm:text-xs text-[#e2e8f0] border-t border-white/10 pt-1">
            <span className="tabular-nums">
              <strong
                data-testid="hud-distance"
                className="font-mono-num text-white"
              >
                {hud.distance}
                {t.metersUnit}
              </strong>
            </span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span
              data-testid="hud-multiplier"
              className="font-mono-num font-extrabold text-[#fde047]"
            >
              ×{hud.multiplier.toFixed(1)}
            </span>
            {hud.streak >= 2 && (
              <>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span className="text-[#5eead4] font-mono-num font-bold">
                  {t.streak} {hud.streak}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Utility Controls (Mute & Pause) */}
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
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#071018]/88 hover:bg-[#13222d] border border-white/15 text-[#f4f1ea] transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-[#f87171]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#e5c976]" />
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
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#071018]/88 hover:bg-[#13222d] border border-[#d4af37]/40 text-[#f4f1ea] transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Oncoming Moving Vehicle Warning (>=1.2s ahead) */}
          {hud.vehicleWarnings.length > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#7f1d1d]/92 border border-[#f59e0b]/80 text-[#fef08a] text-[11px] font-bold animate-pulse shadow-md">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.vehicleIncoming}</span>
            </div>
          )}

          {/* Chaser «الغفلة» Stage-Aware Status Cue */}
          {hud.chaserActive && (
            <div
              data-testid="hud-chaser-warning"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold shadow-sm max-w-[330px] sm:max-w-[420px] ${
                (hud.chaserStage ?? 1) >= 2
                  ? 'bg-[#450a0a]/95 border border-[#ef4444]/85 text-[#fecaca] animate-pulse'
                  : 'bg-[#2a0c16]/90 border border-[#f59e0b]/50 text-[#fde68a]'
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

      {/* Brief Streak Milestone Celebration Banner */}
      {hud.streakCelebration && (
        <div className="fixed top-20 inset-x-0 flex justify-center pointer-events-none z-25">
          <div
            key={hud.streakCelebration.id}
            className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#064e3b]/95 border border-[#fcd34d]/80 shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
          >
            <Sparkles className="w-4 h-4 text-[#fcd34d]" />
            <span className="text-sm sm:text-base font-black text-[#fef3c7]">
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
            className="animate-float-hud px-4 py-2 rounded-xl border shadow-[0_8px_22px_rgba(0,0,0,0.55)] flex items-center gap-2"
            style={{
              backgroundColor: hud.recentFeedback.isPositive
                ? 'rgba(6, 78, 59, 0.94)'
                : 'rgba(90, 35, 21, 0.94)',
              borderColor: hud.recentFeedback.isPositive
                ? 'rgba(45, 212, 191, 0.82)'
                : 'rgba(245, 158, 11, 0.8)',
            }}
          >
            {hud.recentFeedback.isPositive ? (
              <span className="text-sm sm:text-base font-extrabold text-white">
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

      {/* Bottom Area: Active Power-Ups + Hoverboard Quick-Trigger + Optional Touch Pad */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-end justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 flex-1">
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
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#071018]/92 border shadow-md min-w-[122px] ${
                    isExpiring ? 'animate-pulse' : ''
                  }`}
                  style={{
                    borderColor: isExpiring ? '#f87171' : `${def.color}cc`,
                    boxShadow: isExpiring
                      ? '0 4px 16px rgba(248, 113, 113, 0.35)'
                      : `0 4px 18px ${def.color}44`,
                  }}
                >
                  <PowerUpIcon type={pu.type} size={18} />
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="font-bold text-white truncate">
                        {lang === 'ar' ? def.ar : def.en}
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          isExpiring ? 'text-[#f87171]' : 'text-[#e5c976]'
                        }`}
                      >
                        {pu.remaining.toFixed(1)}s
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden mt-0.5">
                      <div
                        className="h-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isExpiring ? '#ef4444' : def.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {hud.hoverboardCharges > 0 && !hud.hoverboardActive && (
            <button
              type="button"
              tabIndex={-1}
              data-ui-interactive="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onActivateHoverboard();
              }}
              className="pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0d3b38]/92 hover:bg-[#115e59] border border-[#2dd4bf]/65 text-white shadow-lg transition-colors cursor-pointer shrink-0"
            >
              <PowerUpIcon type="hoverboard" size={18} />
              <div className="flex flex-col items-start leading-tight">
                <span className="text-[11px] font-bold">
                  {t.hoverboard} ({hud.hoverboardCharges})
                </span>
                <span className="text-[9px] text-[#99f6e4]">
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
