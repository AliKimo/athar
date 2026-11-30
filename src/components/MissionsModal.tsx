import { useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarCheck,
  Check,
  CheckCircle2,
  Gift,
  Lock,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  DAILY_CHALLENGES,
  DAILY_REWARD_SCHEDULE,
  MISSIONS,
} from '../game/config';
import { getActiveMissions } from '../game/rules';
import { SaveManager } from '../game/SaveManager';
import type { Language, SaveData } from '../game/types';
import type { Translations } from '../i18n/translations';

type ChallengesTab = 'daily' | 'missions' | 'achievements' | 'stats';

interface MissionsModalProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  initialTab?: ChallengesTab;
  onClaimDailyReward: () => void;
  onClaimDailyChallenge: (challengeId: string) => void;
  onSelectTitle: (achievementId: string) => void;
  onClose: () => void;
}

export function MissionsModal({
  t,
  lang,
  save,
  initialTab = 'daily',
  onClaimDailyReward,
  onClaimDailyChallenge,
  onSelectTitle,
  onClose,
}: MissionsModalProps) {
  const [tab, setTab] = useState<ChallengesTab>(initialTab);

  const completedSet = new Set(save.completedMissions);
  const activeThree = getActiveMissions(save.completedMissions, 3);
  const activeIds = new Set(activeThree.map((m) => m.id));
  const remaining = MISSIONS.filter((m) => !activeIds.has(m.id));
  const unlockedSet = new Set(save.unlockedAchievements);

  const canClaimDaily = SaveManager.canClaimDailyReward(save);
  const nextDayIndex = save.dailyStreak % DAILY_REWARD_SCHEDULE.length;
  const todayReward = DAILY_REWARD_SCHEDULE[nextDayIndex];

  const { stats } = save;
  const totalChoices = stats.totalPositiveChoices + stats.totalNegativeChoices;
  const positivePct =
    totalChoices > 0
      ? Math.round((stats.totalPositiveChoices / totalChoices) * 100)
      : 0;
  const unlockedTitles = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id));

  const getMetricValue = (metric: (typeof ACHIEVEMENTS)[number]['metric']) => {
    switch (metric) {
      case 'total_honesty':
        return stats.totalHonesty;
      case 'total_trustworthiness':
        return stats.totalTrustworthiness;
      case 'best_distance':
        return stats.bestDistance;
      case 'total_positive':
        return stats.totalPositiveChoices;
      case 'clean_speech_run':
        return stats.cleanSpeechRuns;
      case 'total_kindness':
        return stats.totalKindness;
      case 'best_streak':
        return stats.bestStreak;
    }
  };

  const tabs: { id: ChallengesTab; label: string; icon: typeof Target }[] = [
    { id: 'daily', label: t.dailyChallenges, icon: CalendarCheck },
    { id: 'missions', label: t.missions, icon: Target },
    { id: 'achievements', label: t.achievements, icon: Award },
    { id: 'stats', label: t.stats, icon: BarChart3 },
  ];

  const renderMissionRow = (m: (typeof MISSIONS)[number], isActive: boolean) => {
    const done = completedSet.has(m.id);
    const cur = done
      ? m.target
      : Math.min(m.target, save.missionProgress[m.id] ?? 0);
    const pct = Math.round((cur / m.target) * 100);

    return (
      <div
        key={m.id}
        className={`py-3 px-3 rounded-xl flex flex-col gap-2 ${
          isActive
            ? 'bg-[#0e2624]/80 border border-[#34d399]/35'
            : 'bg-white/4 border border-white/8'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {done && (
              <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
            )}
            <span
              className={`text-sm font-bold ${
                done ? 'text-[#6ee7b7]' : 'text-[#f7f4ec]'
              }`}
            >
              {lang === 'ar' ? m.ar : m.en}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num text-[11px] font-bold text-[#6ee7b7]">
              +{m.rewardValues}
            </span>
            <span className="font-mono-num text-xs font-bold text-[#e5c976]">
              {cur.toLocaleString()}/{m.target.toLocaleString()}
            </span>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full transition-all ${
              done ? 'bg-[#34d399]' : 'bg-[#d4af37]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.challengesAndValues}
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#040912]/76"
    >
      <div className="animate-modal-in w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#08121e] border border-[#2dd4bf]/40 shadow-[0_26px_64px_rgba(0,0,0,0.86)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2dd4bf]/16 shrink-0">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-[#f8fafc]">
              {t.challengesAndValues}
            </h2>
            <div className="flex items-center gap-2 text-xs text-[#5eead4] mt-0.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#fde047]" />
              <span>{t.valuesBalance}:</span>
              <strong className="font-mono-num text-[#f8fafc]">
                {save.valuesBalance.toLocaleString()}
              </strong>
              <span className="text-[#94a3b8]">·</span>
              <span className="font-mono-num text-[#fbbf24] font-bold">
                ×{save.permanentMultiplier.toFixed(1)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-xl bg-[#102033] hover:bg-[#172c45] active:scale-95 flex items-center justify-center text-[#f8fafc] border border-white/12 cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean 4-Tab Bar */}
        <div className="grid grid-cols-4 gap-1.5 p-2 bg-[#060e18] border-b border-[#2dd4bf]/14 shrink-0">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0f766e] text-[#f8fafc] shadow-sm'
                    : 'text-[#cbd5e1] hover:bg-white/8'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto athar-scroll p-4 sm:p-5 flex flex-col gap-4">
          {tab === 'daily' && (
            <>
              {/* Daily Check-In Bonus in «رصيد القيم» */}
              <div className="rounded-xl bg-[#0b2722] border border-[#34d399]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#065f46] flex items-center justify-center text-[#fcd34d] shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm sm:text-base font-extrabold text-white">
                      {t.dailyReward} — {t.dayLabel} {todayReward.day}
                    </div>
                    <p className="text-xs text-[#a7f3d0] font-mono-num mt-0.5">
                      +{todayReward.values} {t.valuesBalance}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canClaimDaily}
                  onClick={onClaimDailyReward}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors shrink-0 ${
                    canClaimDaily
                      ? 'bg-[#0d6e52] hover:bg-[#108664] border-[#34d399] text-white cursor-pointer'
                      : 'bg-white/8 border-white/10 text-[#94a3b8] cursor-not-allowed'
                  }`}
                >
                  {canClaimDaily ? t.claimReward : t.claimedToday}
                </button>
              </div>

              {/* Daily Value Challenges */}
              <div className="flex flex-col gap-2.5">
                {DAILY_CHALLENGES.map((ch) => {
                  const cur = Math.min(
                    ch.target,
                    save.dailyChallenges.progress[ch.id] ?? 0
                  );
                  const reached = cur >= ch.target;
                  const claimed = save.dailyChallenges.claimedIds.includes(
                    ch.id
                  );
                  const pct = Math.round((cur / ch.target) * 100);

                  return (
                    <div
                      key={ch.id}
                      className={`rounded-xl p-3.5 border flex flex-col gap-2 ${
                        claimed
                          ? 'bg-white/4 border-white/10 opacity-80'
                          : reached
                          ? 'bg-[#0e2a23] border-[#34d399]/60'
                          : 'bg-white/5 border-white/12'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#f7f4ec]">
                            {lang === 'ar' ? ch.ar : ch.en}
                          </div>
                          <div className="text-xs font-mono-num text-[#6ee7b7] mt-0.5">
                            +{ch.rewardValues} {t.valuesBalance} ·{' '}
                            <span className="text-[#e5c976]">
                              {cur}/{ch.target}
                            </span>
                          </div>
                        </div>
                        {claimed ? (
                          <span className="text-xs font-bold text-[#6ee7b7] flex items-center gap-1 shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            {t.claimed}
                          </span>
                        ) : reached ? (
                          <button
                            type="button"
                            onClick={() => onClaimDailyChallenge(ch.id)}
                            className="px-3.5 py-2 rounded-lg bg-[#0d6e52] hover:bg-[#108664] border border-[#34d399] text-xs font-bold text-white cursor-pointer shrink-0"
                          >
                            {t.claimChallenge}
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#94a3b8] shrink-0">
                            {pct}%
                          </span>
                        )}
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            reached ? 'bg-[#34d399]' : 'bg-[#d4af37]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'missions' && (
            <>
              <div className="rounded-xl bg-[#16232e] border border-[#d4af37]/35 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-[#fcd34d] shrink-0" />
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-[#f7f4ec]">
                      {t.permanentMultiplier}
                    </div>
                    <p className="text-[11px] text-[#94a3b8]">
                      {t.missionMultiplierHint}
                    </p>
                  </div>
                </div>
                <span className="font-mono-num text-xl font-black text-[#fcd34d] shrink-0">
                  ×{save.permanentMultiplier.toFixed(1)}
                </span>
              </div>

              {activeThree.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h3 className="text-xs font-extrabold text-[#6ee7b7]">
                    {t.activeMissionsTitle}
                  </h3>
                  {activeThree.map((m) => renderMissionRow(m, true))}
                </div>
              )}

              {remaining.length > 0 && (
                <div className="flex flex-col gap-2">
                  {remaining.map((m) => renderMissionRow(m, false))}
                </div>
              )}
            </>
          )}

          {tab === 'achievements' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = unlockedSet.has(ach.id);
                const current = Math.min(ach.target, getMetricValue(ach.metric));
                const isEquipped = save.selectedTitleId === ach.id;

                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl p-3.5 border flex flex-col justify-between gap-2.5 ${
                      unlocked
                        ? 'bg-[#0e2a23] border-[#34d399]/60'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#f7f4ec] flex items-center gap-2">
                          {unlocked ? (
                            <Award className="w-4 h-4 text-[#fcd34d] shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#64748b] shrink-0" />
                          )}
                          <span>{lang === 'ar' ? ach.ar : ach.en}</span>
                        </h3>
                        <span className="font-mono-num text-xs text-[#e5c976]">
                          {current}/{ach.target}
                        </span>
                      </div>
                      <p className="text-xs text-[#cbd5e1]">
                        {lang === 'ar' ? ach.descAr : ach.descEn}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8 text-[11px]">
                      <span className="text-[#94a3b8]">
                        {lang === 'ar' ? ach.rewardAr : ach.rewardEn}
                      </span>
                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => onSelectTitle(ach.id)}
                          className={`px-2.5 py-1 rounded-md font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                            isEquipped
                              ? 'bg-[#10b981]/25 text-[#6ee7b7]'
                              : 'bg-white/10 hover:bg-white/18 text-white'
                          }`}
                        >
                          {isEquipped && <Check className="w-3 h-3" />}
                          <span>{isEquipped ? t.selected : t.select}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'stats' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                {[
                  {
                    label: t.valuesBalance,
                    value: save.valuesBalance.toLocaleString(),
                    accent: 'text-[#6ee7b7]',
                  },
                  {
                    label: t.bestValuesRun,
                    value: stats.bestValuesRun.toLocaleString(),
                    accent: 'text-[#fcd34d]',
                  },
                  {
                    label: t.bestMultiplierLabel,
                    value: `×${stats.bestMultiplier.toFixed(1)}`,
                    accent: 'text-[#e5c976]',
                  },
                  {
                    label: t.bestDistance,
                    value: `${stats.bestDistance.toLocaleString()}${t.metersUnit}`,
                  },
                  { label: t.bestStreak, value: String(stats.bestStreak) },
                  {
                    label: t.totalRuns,
                    value: stats.totalRuns.toLocaleString(),
                  },
                  {
                    label: t.totalDistance,
                    value: `${stats.totalDistance.toLocaleString()}${t.metersUnit}`,
                  },
                  {
                    label: t.positiveChoices,
                    value: stats.totalPositiveChoices.toLocaleString(),
                    accent: 'text-[#34d399]',
                  },
                  {
                    label: t.obstaclesAvoided,
                    value: stats.totalObstaclesAvoided.toLocaleString(),
                  },
                  {
                    label: t.positiveRatio,
                    value: `${positivePct}%`,
                    accent: 'text-[#6ee7b7]',
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between py-2 border-b border-white/8 text-sm"
                  >
                    <span className="text-[#94a3b8]">{row.label}</span>
                    <span
                      className={`font-mono-num font-bold ${
                        row.accent ?? 'text-white'
                      }`}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                <h3 className="text-sm font-bold text-[#e5c976]">
                  {t.unlockedTitles}
                </h3>
                {unlockedTitles.length === 0 ? (
                  <p className="text-xs text-[#94a3b8]">{t.noTitlesYet}</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6ee7b7] font-semibold">
                    {unlockedTitles.map((item, idx) => (
                      <span key={item.id}>
                        {idx > 0 && (
                          <span
                            className="text-white/30 mx-1.5"
                            aria-hidden="true"
                          >
                            ·
                          </span>
                        )}
                        {lang === 'ar'
                          ? item.unlockTitleAr
                          : item.unlockTitleEn}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
