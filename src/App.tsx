import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ENVIRONMENTS,
  SECOND_CHANCE_VALUES_COST,
  STAGES,
} from './game/config';
import { GameEngine } from './game/GameEngine';
import { SaveManager } from './game/SaveManager';
import type {
  CharacterCustomization,
  CharacterId,
  CustomizePreviewAngle,
  EnvironmentId,
  GameSettings,
  GameState,
  HUDState,
  MenuModal,
  RunSummary,
  SaveData,
  ShopItemDef,
} from './game/types';
import { getTranslations } from './i18n/translations';
import { AchievementsModal } from './components/AchievementsModal';
import { AppearanceHubModal } from './components/AppearanceHubModal';
import { CustomizationPanel } from './components/CustomizationPanel';
import { EnvironmentModal } from './components/EnvironmentModal';
import { GameOverModal } from './components/GameOverModal';
import { GameplayHUD } from './components/GameplayHUD';
import { MainMenu } from './components/MainMenu';
import { MissionsModal } from './components/MissionsModal';
import { PauseModal } from './components/PauseModal';
import { SecondChanceModal } from './components/SecondChanceModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StatsModal } from './components/StatsModal';
import { TutorialOverlay } from './components/TutorialOverlay';

const INITIAL_HUD: HUDState = {
  gameState: 'title',
  countdownValue: 3,
  valuesScore: 0,
  distance: 0,
  multiplier: 1,
  permanentMultiplier: 1.0,
  streak: 0,
  speed: 55,
  speedRatio: 0,
  speedLinesIntensity: 0,
  stage: STAGES[0],
  currentZone: ENVIRONMENTS[0],
  activePowerUps: [],
  activeMissions: [],
  activeMission: null,
  recentFeedback: null,
  streakCelebration: null,
  vehicleWarnings: [],
  stumbleActive: false,
  chaserActive: false,
  chaserPositivesRemaining: 3,
  hoverboardReady: true,
  hoverboardActive: false,
  hoverboardCharges: 3,
  revivesUsed: 0,
  secondChanceTimeLeft: 0,
  crashCause: null,
  recentRunValues: [],
  tutorialActive: false,
  tutorialStep: 'done',
  playerLane: 0,
  playerAction: 'idle',
  hasShield: false,
  hasSecondChance: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [saveData, setSaveData] = useState<SaveData>(() => SaveManager.load());
  const [gameState, setGameState] = useState<GameState>('title');
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);
  const [activeModal, setActiveModal] = useState<MenuModal>('none');
  const [customizePreviewAngle, setCustomizePreviewAngle] =
    useState<CustomizePreviewAngle>('front');
  const [pauseSettingsOpen, setPauseSettingsOpen] = useState(false);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  const lang = saveData.settings.language;
  const t = getTranslations(lang);

  // Keep document lang & RTL/LTR direction in sync
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Mount Three.js WebGL GameEngine ONCE in isolated container outside HUD overlays
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const initialSave = SaveManager.load();
    const engine = new GameEngine(mountEl, initialSave, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onStateChange: (nextState) => setGameState(nextState),
      onSaveUpdated: (updatedSave) => setSaveData(updatedSave),
      onRunComplete: (summary, updatedSave) => {
        setRunSummary(summary);
        setSaveData(updatedSave);
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startRun(true);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard Enter/Space start handshake on Title Screen when no modal is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        gameState === 'title' &&
        activeModal === 'none' &&
        (e.code === 'Enter' || e.code === 'Space')
      ) {
        e.preventDefault();
        engineRef.current?.audio.playClick();
        setRunSummary(null);
        engineRef.current?.startRun(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState, activeModal]);

  const handlePlay = useCallback(() => {
    engineRef.current?.audio.playClick();
    setActiveModal('none');
    setPauseSettingsOpen(false);
    setRunSummary(null);
    engineRef.current?.startRun(false);
  }, []);

  const handleStartTraining = useCallback(() => {
    engineRef.current?.audio.playClick();
    setActiveModal('none');
    setPauseSettingsOpen(false);
    setRunSummary(null);
    engineRef.current?.startRun(false, true);
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.audio.playClick();
    setPauseSettingsOpen(false);
    setRunSummary(null);
    engineRef.current?.startRun(false);
  }, []);

  const handleOpenModal = useCallback((modal: MenuModal) => {
    engineRef.current?.audio.playClick();
    setActiveModal(modal);
    const shouldFaceFront =
      modal === 'customize' || modal === 'appearance' || modal === 'shop';
    if (shouldFaceFront) {
      setCustomizePreviewAngle('front');
    }
    engineRef.current?.setCustomizeCamera(shouldFaceFront);
  }, []);

  const handlePreviewAngleChange = useCallback(
    (angle: CustomizePreviewAngle) => {
      engineRef.current?.audio.playClick();
      setCustomizePreviewAngle(angle);
      engineRef.current?.setCustomizePreviewAngle(angle);
    },
    []
  );

  const handleCloseModal = useCallback(() => {
    engineRef.current?.audio.playClick();
    setActiveModal('none');
    engineRef.current?.setCustomizeCamera(false);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSaveData((prev) => {
      const next = SaveManager.updateSettings(prev, patch);
      engineRef.current?.updateSettings(next.settings);
      return next;
    });
  }, []);

  const handleSelectCharacter = useCallback((characterId: CharacterId) => {
    engineRef.current?.audio.playClick();
    setSaveData((prev) => {
      const next = SaveManager.selectCharacter(prev, characterId);
      engineRef.current?.updateCustomization(next.customization);
      return next;
    });
  }, []);

  const handleUpdateCustomization = useCallback(
    (patch: Partial<CharacterCustomization>) => {
      engineRef.current?.audio.playClick();
      setSaveData((prev) => {
        const next = SaveManager.updateCustomization(prev, patch);
        engineRef.current?.updateCustomization(next.customization);
        return next;
      });
    },
    []
  );

  const handleSelectEnvironment = useCallback((envId: EnvironmentId) => {
    engineRef.current?.audio.playClick();
    setSaveData((prev) => {
      const next: SaveData = { ...prev, selectedEnvironment: envId };
      SaveManager.save(next);
      engineRef.current?.setEnvironment(envId);
      return next;
    });
  }, []);

  const handleSelectTitle = useCallback((achievementId: string) => {
    engineRef.current?.audio.playClick();
    setSaveData((prev) => {
      const next: SaveData = { ...prev, selectedTitleId: achievementId };
      SaveManager.save(next);
      return next;
    });
  }, []);

  const handleClaimDailyReward = useCallback(() => {
    setSaveData((prev) => {
      const res = SaveManager.claimDailyReward(prev);
      if (res.claimed) {
        engineRef.current?.audio.playAchievement();
        engineRef.current?.updateSaveData(res.next);
      }
      return res.next;
    });
  }, []);

  const handleClaimDailyChallenge = useCallback((challengeId: string) => {
    setSaveData((prev) => {
      const res = SaveManager.claimDailyChallenge(prev, challengeId);
      if (res.claimed) {
        engineRef.current?.audio.playAchievement();
        engineRef.current?.updateSaveData(res.next);
      }
      return res.next;
    });
  }, []);

  const handleBuyOrEquipShopItem = useCallback((item: ShopItemDef) => {
    setSaveData((prev) => {
      const res = SaveManager.purchaseShopItem(prev, item.id);
      if (res.success) {
        engineRef.current?.audio.playAchievement();
        engineRef.current?.updateSaveData(res.next);
      } else {
        engineRef.current?.audio.playClick();
      }
      return res.next;
    });
  }, []);

  const handleSecondChanceUseValues = useCallback(() => {
    setSaveData((prev) => {
      const res = SaveManager.spendValuesBalance(
        prev,
        SECOND_CHANCE_VALUES_COST
      );
      if (res.ok) {
        engineRef.current?.updateSaveData(res.next);
        engineRef.current?.reviveWithSecondChance('values');
      }
      return res.next;
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = SaveManager.reset();
    setSaveData(fresh);
    engineRef.current?.updateSaveData(fresh);
  }, []);

  const handleReturnToMenu = useCallback(() => {
    engineRef.current?.audio.playClick();
    setPauseSettingsOpen(false);
    setRunSummary(null);
    engineRef.current?.returnToMenu();
  }, []);

  const a11yClasses = [
    saveData.settings.largeText ? 'a11y-large-text' : '',
    saveData.settings.highContrast ? 'a11y-high-contrast' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <main
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className={`relative w-full h-full overflow-hidden bg-[#0b1116] ${a11yClasses}`}
    >
      {/* Isolated WebGL Canvas Mount Container (never unmounted on HUD updates) */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 w-full h-full z-0"
      />

      {/* Main Menu Overlay */}
      {gameState === 'title' && activeModal === 'none' && (
        <MainMenu
          t={t}
          lang={lang}
          save={saveData}
          onPlay={handlePlay}
          onStartTraining={handleStartTraining}
          onSelectCharacter={handleSelectCharacter}
          onOpenModal={handleOpenModal}
        />
      )}

      {/* Stage 3 «الغفلة» Dramatic Blackout Fall Vignette (leaves center runner completely clear) */}
      {gameState === 'crashing' && (hud.chaserStage ?? 0) >= 3 && (
        <div
          aria-hidden="true"
          data-testid="shadow-loss-vignette"
          className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-500"
          style={{
            boxShadow:
              'inset 0 0 170px rgba(2, 1, 6, 0.92), inset 0 0 65px rgba(127, 29, 29, 0.45)',
          }}
        />
      )}

      {/* Live Gameplay HUD */}
      {(gameState === 'playing' || gameState === 'recovering') && (
        <GameplayHUD
          hud={hud}
          t={t}
          lang={lang}
          muted={saveData.settings.muted}
          showTouchControls={saveData.settings.showTouchControls}
          onPause={() => engineRef.current?.pause()}
          onToggleMute={() =>
            handleUpdateSettings({ muted: !saveData.settings.muted })
          }
          onActivateHoverboard={() => engineRef.current?.activateHoverboard()}
          onMoveLeft={() => engineRef.current?.inputMoveLeft()}
          onMoveRight={() => engineRef.current?.inputMoveRight()}
          onJump={() => engineRef.current?.inputJump()}
          onSlide={() => engineRef.current?.inputSlide()}
          onForceJumpVariant={(v) => engineRef.current?.forceJumpVariant(v)}
          onForceRollVariant={(v) => engineRef.current?.forceRollVariant(v)}
          onToggleDebugOverlay={(enabled) =>
            engineRef.current?.setDebugOverlayEnabled(enabled)
          }
          onRestartWithSeed={(seed) =>
            engineRef.current?.setSeedAndRestart(seed)
          }
          onRunFairnessSelfTest={() =>
            engineRef.current?.runFairnessSelfTestNow() ?? null
          }
          onToggleAutoplayBot={(enabled, mult) =>
            engineRef.current?.setAutoplayBot(enabled, mult)
          }
        />
      )}

      {/* Interactive Skippable Quick Training Banner */}
      {(gameState === 'playing' || gameState === 'recovering') &&
        hud.tutorialActive &&
        hud.tutorialStep !== 'done' && (
          <TutorialOverlay
            t={t}
            step={hud.tutorialStep}
            onSkip={() => engineRef.current?.skipTutorial()}
          />
        )}

      {/* Two-Stage Revive Modal (Stage 1: Values Question, Stage 2: 25 Values Balance) */}
      {gameState === 'second_chance' && (
        <SecondChanceModal
          t={t}
          lang={lang}
          timeLeft={hud.secondChanceTimeLeft}
          revivesUsed={hud.revivesUsed}
          valuesBalance={saveData.valuesBalance}
          runValuesEarned={hud.valuesScore}
          crashCause={hud.crashCause}
          recentRunValues={hud.recentRunValues}
          onUseValues={handleSecondChanceUseValues}
          onQuizOpenChange={(open) =>
            engineRef.current?.setSecondChanceQuizOpen(open)
          }
          onQuizSuccess={() =>
            engineRef.current?.reviveWithSecondChance('quiz')
          }
          onQuizFail={() => engineRef.current?.declineSecondChance()}
          onSkip={() => engineRef.current?.declineSecondChance()}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && !pauseSettingsOpen && (
        <PauseModal
          t={t}
          onResume={() => engineRef.current?.resume()}
          onRestart={handleRestart}
          onOpenSettings={() => setPauseSettingsOpen(true)}
          onExit={handleReturnToMenu}
        />
      )}

      {/* Pause-triggered Settings */}
      {gameState === 'paused' && pauseSettingsOpen && (
        <SettingsModal
          t={t}
          settings={saveData.settings}
          onUpdate={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setPauseSettingsOpen(false)}
        />
      )}

      {/* Journey Summary / Game Over Modal */}
      {gameState === 'gameover' && runSummary && (
        <GameOverModal
          summary={runSummary}
          t={t}
          lang={lang}
          onRestart={handleRestart}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {/* Unified Hub 1: Challenges & Values (Daily Challenges, Missions, Achievements, Stats) */}
      {gameState === 'title' &&
        (activeModal === 'challenges' || activeModal === 'missions') && (
          <MissionsModal
            t={t}
            lang={lang}
            save={saveData}
            initialTab={activeModal === 'missions' ? 'missions' : 'daily'}
            onClaimDailyReward={handleClaimDailyReward}
            onClaimDailyChallenge={handleClaimDailyChallenge}
            onSelectTitle={handleSelectTitle}
            onClose={handleCloseModal}
          />
        )}

      {/* Unified Hub 2: Appearance & Settings (Cosmetics, 3D Customize, 5 Worlds, Settings & Accessibility) */}
      {gameState === 'title' && activeModal === 'appearance' && (
        <AppearanceHubModal
          t={t}
          lang={lang}
          save={saveData}
          onBuyOrEquip={handleBuyOrEquipShopItem}
          onOpenCustomize={() => handleOpenModal('customize')}
          onSelectEnvironment={handleSelectEnvironment}
          onUpdateSettings={handleUpdateSettings}
          onReplayTutorial={handleStartTraining}
          onResetProgress={handleResetProgress}
          onClose={handleCloseModal}
        />
      )}

      {/* Direct Sub-Modals (Live 3D Rear-View Customize + Standalone Fallbacks) */}
      {gameState === 'title' && activeModal === 'customize' && (
        <CustomizationPanel
          t={t}
          lang={lang}
          customization={saveData.customization}
          previewAngle={customizePreviewAngle}
          onPreviewAngleChange={handlePreviewAngleChange}
          onSelectCharacter={handleSelectCharacter}
          onChange={handleUpdateCustomization}
          onClose={handleCloseModal}
        />
      )}

      {gameState === 'title' && activeModal === 'shop' && (
        <ShopModal
          t={t}
          lang={lang}
          save={saveData}
          onBuyOrEquip={handleBuyOrEquipShopItem}
          onClose={handleCloseModal}
        />
      )}

      {gameState === 'title' && activeModal === 'environments' && (
        <EnvironmentModal
          t={t}
          lang={lang}
          save={saveData}
          onSelect={handleSelectEnvironment}
          onClose={handleCloseModal}
        />
      )}

      {gameState === 'title' && activeModal === 'achievements' && (
        <AchievementsModal
          t={t}
          lang={lang}
          save={saveData}
          onSelectTitle={handleSelectTitle}
          onClose={handleCloseModal}
        />
      )}

      {gameState === 'title' && activeModal === 'stats' && (
        <StatsModal
          t={t}
          lang={lang}
          save={saveData}
          onClose={handleCloseModal}
        />
      )}

      {gameState === 'title' && activeModal === 'settings' && (
        <SettingsModal
          t={t}
          settings={saveData.settings}
          onUpdate={handleUpdateSettings}
          onReplayTutorial={handleStartTraining}
          onResetProgress={handleResetProgress}
          onClose={handleCloseModal}
        />
      )}
    </main>
  );
}
