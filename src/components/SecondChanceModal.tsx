import { memo, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Coins,
  Info,
  ShieldCheck,
  SkipForward,
  Ticket,
  XCircle,
} from 'lucide-react';
import {
  SECOND_CHANCE_DURATION_S,
  SECOND_CHANCE_VALUES_COST,
} from '../game/config';
import { pickQuizQuestionForRun, shuffleQuizQuestion } from '../game/rules';
import type { CrashCauseKey, Language, MoralCategory } from '../game/types';
import {
  getCrashCauseLabel,
  type Translations,
} from '../i18n/translations';

interface SecondChanceModalProps {
  t: Translations;
  lang: Language;
  timeLeft: number;
  revivesUsed: number;
  reviveTickets: number;
  valuesBalance: number;
  runValuesEarned: number;
  crashCause: CrashCauseKey | null;
  recentRunValues: MoralCategory[];
  onUseTicket: () => void;
  onUseValues: () => void;
  onQuizOpenChange: (open: boolean) => void;
  onQuizSuccess: () => void;
  onQuizFail: () => void;
  onSkip: () => void;
}

export const SecondChanceModal = memo(function SecondChanceModal({
  t,
  lang,
  timeLeft,
  revivesUsed,
  reviveTickets,
  valuesBalance,
  runValuesEarned,
  crashCause,
  recentRunValues,
  onUseTicket,
  onUseValues,
  onQuizOpenChange,
  onQuizSuccess,
  onQuizFail,
  onSkip,
}: SecondChanceModalProps) {
  const [quizMode, setQuizMode] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'none' | 'correct' | 'wrong'>(
    'none'
  );

  // Pick a family-friendly Values Question with 3 plausible positive values & shuffled option order
  const question = useMemo(
    () => shuffleQuizQuestion(pickQuizQuestionForRun(recentRunValues)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const isStageOneQuiz = revivesUsed === 0;
  const canAffordValues = valuesBalance >= SECOND_CHANCE_VALUES_COST;
  const pct = Math.max(
    0,
    Math.min(100, (timeLeft / SECOND_CHANCE_DURATION_S) * 100)
  );
  const causeLabel = getCrashCauseLabel(crashCause, t);

  const handleOpenQuiz = () => {
    setQuizMode(true);
    onQuizOpenChange(true);
  };

  const handleAnswer = (index: number) => {
    if (quizFeedback !== 'none') return;
    setSelectedIdx(index);
    if (index === question.correctIndex) {
      setQuizFeedback('correct');
    } else {
      setQuizFeedback('wrong');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.secondChanceTitle}
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#040912]/76"
    >
      <div className="animate-modal-in w-full max-w-md max-h-[90vh] overflow-y-auto athar-scroll rounded-3xl bg-[#08121e] border border-[#2dd4bf]/50 p-5 sm:p-6 shadow-[0_26px_64px_rgba(0,0,0,0.86)] flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#2dd4bf] shrink-0" />
            <h2 className="text-xl sm:text-2xl font-black text-[#f8fafc]">
              {t.secondChanceTitle}
            </h2>
          </div>
          {!quizMode && (
            <span className="font-mono-num text-lg font-black text-[#fbbf24]">
              {Math.ceil(timeLeft)}s
            </span>
          )}
        </div>

        {/* Clear Crash Cause & Run Values Context («رصيد هذه الجولة») */}
        <div className="rounded-2xl bg-[#18161c] border border-[#f97316]/45 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
          <span
            data-testid="revive-crash-cause"
            className="flex items-center gap-2 text-[#fde68a] font-extrabold"
          >
            <AlertTriangle className="w-4 h-4 text-[#f97316] shrink-0" />
            <span>{causeLabel}</span>
          </span>
          <div
            data-testid="revive-run-values"
            className="flex items-center gap-1.5 shrink-0"
          >
            <span className="text-[11px] sm:text-xs font-semibold text-[#cbd5e1]">
              {t.thisRunBalance}:
            </span>
            <span className="font-mono-num font-black text-[#34d399]">
              +{runValuesEarned.toLocaleString()} {t.valuesBalance}
            </span>
          </div>
        </div>

        {/* Countdown Progress Bar (9s timer; pauses while answering quiz) */}
        {!quizMode && (
          <div className="h-2.5 w-full rounded-full bg-white/12 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#14b8a6] to-[#34d399] transition-all duration-100"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        {!quizMode ? (
          <div className="flex flex-col gap-2.5">
            {reviveTickets > 0 && (
              <button
                type="button"
                data-testid="revive-ticket-btn"
                onClick={onUseTicket}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-b from-[#d97706] to-[#b45309] hover:from-[#f59e0b] hover:to-[#d97706] active:scale-[0.98] text-[#f8fafc] font-extrabold text-base flex items-center justify-between gap-2 border border-[#fde68a]/70 shadow-[0_10px_24px_rgba(217,119,6,0.3)] transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-[#fef08a] shrink-0" />
                  <span>{t.useReviveTicketBtn}</span>
                </span>
                <span className="font-mono-num text-xs sm:text-sm font-black tabular-nums shrink-0">
                  ×{reviveTickets}
                </span>
              </button>
            )}

            {isStageOneQuiz ? (
              <button
                type="button"
                data-testid="revive-quiz-btn"
                onClick={handleOpenQuiz}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.98] text-[#f8fafc] font-extrabold text-base flex items-center justify-center gap-2 border border-[#6ee7b7]/65 shadow-[0_10px_24px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
              >
                <BookOpenCheck className="w-5 h-5 shrink-0" />
                <span>{t.answerQuizRevive}</span>
              </button>
            ) : revivesUsed === 1 ? (
              <button
                type="button"
                data-testid="revive-values-btn"
                disabled={!canAffordValues}
                onClick={onUseValues}
                className={`w-full py-3.5 px-4 rounded-2xl font-extrabold text-base flex items-center justify-between gap-2 border transition-all ${
                  canAffordValues
                    ? 'bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.98] text-[#f8fafc] border-[#6ee7b7]/65 shadow-[0_10px_24px_rgba(16,185,129,0.3)] cursor-pointer'
                    : 'bg-white/6 text-[#64748b] border-white/10 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-[#fde047] shrink-0" />
                  <span>{t.use25ValuesRevive}</span>
                </span>
                <span className="font-mono-num text-xs sm:text-sm shrink-0">
                  ({valuesBalance.toLocaleString()} {t.valuesBalance})
                </span>
              </button>
            ) : null}

            <p className="text-[11px] sm:text-xs text-[#94a3b8] text-center leading-relaxed">
              {t.reviveProtectionNote}
            </p>

            <button
              type="button"
              data-testid="revive-end-btn"
              onClick={onSkip}
              className="w-full py-2.5 px-4 rounded-2xl bg-[#102033] hover:bg-[#172c45] active:scale-[0.98] text-[#cbd5e1] font-semibold text-sm flex items-center justify-center gap-2 border border-white/12 transition-all cursor-pointer"
            >
              <SkipForward className="w-4 h-4 shrink-0" />
              <span>{t.endRun}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm sm:text-base font-bold text-[#f7f4ec] leading-relaxed">
              {lang === 'ar' ? question.questionAr : question.questionEn}
            </p>

            <div className="flex flex-col gap-2">
              {(lang === 'ar' ? question.optionsAr : question.optionsEn).map(
                (opt, idx) => {
                  const isCorrectOpt = idx === question.correctIndex;
                  const isChosen = idx === selectedIdx;
                  const stateCls =
                    quizFeedback === 'none'
                      ? 'bg-white/8 hover:bg-white/16 border-white/15 text-white cursor-pointer'
                      : isCorrectOpt
                      ? 'bg-[#065f46] border-[#34d399] text-white cursor-default'
                      : isChosen
                      ? 'bg-[#450a0a]/80 border-[#f87171]/60 text-[#fca5a5] cursor-default'
                      : 'bg-white/4 border-white/10 text-[#94a3b8] cursor-default';

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={quizFeedback !== 'none'}
                      onClick={() => handleAnswer(idx)}
                      className={`w-full py-3 px-4 rounded-xl border font-bold text-sm sm:text-base text-start transition-colors flex items-center justify-between gap-2 ${stateCls}`}
                    >
                      <span>{opt}</span>
                      {quizFeedback !== 'none' && isCorrectOpt && (
                        <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
                      )}
                      {quizFeedback === 'wrong' && isChosen && !isCorrectOpt && (
                        <XCircle className="w-4 h-4 text-[#f87171] shrink-0" />
                      )}
                    </button>
                  );
                }
              )}
            </div>

            {/* Respectful Explanation after BOTH correct & wrong answers */}
            {quizFeedback !== 'none' && (
              <div
                className={`rounded-xl p-3.5 border flex flex-col gap-2 ${
                  quizFeedback === 'correct'
                    ? 'bg-[#06382b]/90 border-[#34d399]/50'
                    : 'bg-[#1e2430]/95 border-[#d4af37]/40'
                }`}
              >
                <div
                  className={`text-xs sm:text-sm font-extrabold flex items-center gap-1.5 ${
                    quizFeedback === 'correct'
                      ? 'text-[#6ee7b7]'
                      : 'text-[#fde68a]'
                  }`}
                >
                  <Info className="w-4 h-4 shrink-0" />
                  <span>
                    {quizFeedback === 'correct'
                      ? t.quizCorrectRevive
                      : t.quizWrongFinish}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#e6e2d8] leading-relaxed">
                  <strong className="text-[#fcd34d]">
                    {t.quizExplanationLabel}:{' '}
                  </strong>
                  {lang === 'ar'
                    ? question.explanationAr
                    : question.explanationEn}
                </p>

                {quizFeedback === 'correct' ? (
                  <button
                    type="button"
                    data-testid="quiz-continue-btn"
                    onClick={onQuizSuccess}
                    className="mt-1 w-full py-3 px-4 rounded-xl bg-[#0d6e52] hover:bg-[#108664] text-white font-bold text-sm sm:text-base border border-[#34d399]/60 transition-colors cursor-pointer"
                  >
                    {t.continueRun}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="quiz-summary-btn"
                    onClick={onQuizFail}
                    className="mt-1 w-full py-3 px-4 rounded-xl bg-white/10 hover:bg-white/18 text-white font-bold text-sm sm:text-base border border-white/18 transition-colors cursor-pointer"
                  >
                    {t.viewSummary}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
