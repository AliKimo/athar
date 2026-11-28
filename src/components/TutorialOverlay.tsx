import { ArrowDown, ArrowLeftRight, ArrowUp, Sparkles, X } from 'lucide-react';
import type { TutorialStep } from '../game/types';
import type { Translations } from '../i18n/translations';

interface TutorialOverlayProps {
  step: TutorialStep;
  t: Translations;
  onSkip: () => void;
}

const STEPS: TutorialStep[] = ['lane', 'jump', 'slide', 'gate'];

export function TutorialOverlay({ step, t, onSkip }: TutorialOverlayProps) {
  if (step === 'done') return null;

  const stepIndex = Math.max(0, STEPS.indexOf(step));

  let prompt = t.tutorialLane;
  let Icon = ArrowLeftRight;
  if (step === 'jump') {
    prompt = t.tutorialJump;
    Icon = ArrowUp;
  } else if (step === 'slide') {
    prompt = t.tutorialSlide;
    Icon = ArrowDown;
  } else if (step === 'gate') {
    prompt = t.tutorialGate;
    Icon = Sparkles;
  }

  return (
    <div
      data-testid="tutorial-overlay"
      className="fixed top-24 sm:top-28 inset-x-0 z-30 flex justify-center px-3 pointer-events-none"
    >
      <div
        data-hud-panel="true"
        className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#07151c]/92 border border-[#2dd4bf]/65 shadow-[0_10px_28px_rgba(0,0,0,0.65)] max-w-md w-full justify-between"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0d6e52] flex items-center justify-center text-[#fde68a] shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-[#5eead4]">
                {t.tutorialTitle} ({stepIndex + 1}/{STEPS.length})
              </span>
            </div>
            <p className="text-xs sm:text-sm font-extrabold text-white leading-snug">
              {prompt}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="skip-tutorial-btn"
          data-ui-interactive="true"
          onClick={onSkip}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-bold text-[#e2e8f0] border border-white/15 shrink-0 cursor-pointer transition-colors"
        >
          <span>{t.skipTutorial}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
