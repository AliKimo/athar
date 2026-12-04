import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ENVIRONMENTS,
  getCharacterPreset,
  SECOND_CHANCE_VALUES_COST,
  STAGES,
} from './game/config';
import { GameEngine } from './game/GameEngine';
import { resolveCustomizePreviewAngle } from './game/rules';
import { SaveManager } from './game/SaveManager';
import type {
  CharacterCustomization,
  CharacterId,
  CustomizePreviewAngle,
  EnvironmentId,
  GameSettings,
  GameState,
  HUDState,
  JumpVariant,
  MenuModal,
  RollVariant,
  RunSummary,
  SaveData,
  StoreConsumableId,
  UpgradeableSkillId,
} from './game/types';
import { getTranslations } from './i18n/translations';
import { GameOverModal } from './components/GameOverModal';
import { GameplayHUD } from './components/GameplayHUD';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { SecondChanceModal } from './components/SecondChanceModal';
import { TutorialOverlay } from './components/TutorialOverlay';

const AchievementsModal = lazy(() =>
  import('./components/AchievementsModal').then((m) => ({
    default: m.AchievementsModal,
  }))
);
const AppearanceHubModal = lazy(() =>
  import('./components/AppearanceHubModal').then((m) => ({
    default: m.AppearanceHubModal,
  }))
);
const CustomizationPanel = lazy(() =>
  import('./components/CustomizationPanel').then((m) => ({
    default: m.CustomizationPanel,
  }))
);
const EnvironmentModal = lazy(() =>
  import('./components/EnvironmentModal').then((m) => ({
    default: m.EnvironmentModal,
  }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  }))
);
const ShopModal = lazy(() =>
  import('./components/ShopModal').then((m) => ({
    default: m.ShopModal,
  }))
);
const StatsModal = lazy(() =>
  import('./components/StatsModal').then((m) => ({
    default: m.StatsModal,
  }))
);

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
  headstartReady: false,
  headstartCharges: 0,
  headstartTimeLeft: 0,
  reviveTickets: 0,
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
  const saveDataRef = useRef<SaveData>(saveData);
  saveDataRef.current = saveData;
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
    setActiveModal('none');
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
    if (modal === 'customize') {
      // Ensure hidden legacy "none" accessory or backpack is normalized before editing
      setSaveData((prev) => {
        const needsFix =
          prev.customization.accessory === 'none' ||
          prev.customization.backpack !== 'none';
        if (!needsFix) return prev;
        const preset = getCharacterPreset(prev.customization.characterId);
        const next = SaveManager.updateCustomization(prev, {
          accessory:
            prev.customization.accessory === 'none'
              ? preset.customization.accessory
              : prev.customization.accessory,
          backpack: 'none',
        });
        engineRef.current?.updateCustomization(next.customization);
        return next;
      });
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
    setCustomizePreviewAngle('front');
    engineRef.current?.setCustomizePreviewAngle('front');
    setSaveData((prev) => {
      let next = SaveManager.selectCharacter(prev, characterId);
      if (next.customization.accessory === 'none') {
        const preset = getCharacterPreset(characterId);
        next = SaveManager.updateCustomization(next, {
          accessory: preset.customization.accessory,
          backpack: 'none',
        });
      }
      engineRef.current?.updateCustomization(next.customization);
      return next;
    });
  }, []);

  const handleUpdateCustomization = useCallback(
    (patch: Partial<CharacterCustomization>) => {
      engineRef.current?.audio.playClick();
      setCustomizePreviewAngle((prevAngle) => {
        const nextAngle = resolveCustomizePreviewAngle(patch, prevAngle);
        if (nextAngle !== prevAngle) {
          engineRef.current?.setCustomizePreviewAngle(nextAngle);
        }
        return nextAngle;
      });
      setSaveData((prev) => {
        const next = SaveManager.updateCustomization(prev, patch);
        engineRef.current?.updateCustomization(next.customization);
        return next;
      });
    },
    []
  );

  const handleResetCharacterCustomization = useCallback(() => {
    engineRef.current?.audio.playClick();
    setCustomizePreviewAngle('front');
    engineRef.current?.setCustomizePreviewAngle('front');
    setSaveData((prev) => {
      const next = SaveManager.resetCharacterCustomization(prev);
      engineRef.current?.updateCustomization(next.customization);
      return next;
    });
  }, []);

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

  const handleUpgradeSkill = useCallback((skillId: UpgradeableSkillId): boolean => {
    const res = SaveManager.upgradeSkill(saveDataRef.current, skillId);
    if (res.success) {
      saveDataRef.current = res.next;
      setSaveData(res.next);
      engineRef.current?.audio.playAchievement();
      engineRef.current?.updateSaveData(res.next);
    } else {
      engineRef.current?.audio.playClick();
    }
    return res.success;
  }, []);

  const handleBuyConsumable = useCallback(
    (consumableId: StoreConsumableId): boolean => {
      const res = SaveManager.buyStoreConsumable(
        saveDataRef.current,
        consumableId
      );
      if (res.success) {
        saveDataRef.current = res.next;
        setSaveData(res.next);
        engineRef.current?.audio.playAchievement();
        engineRef.current?.updateSaveData(res.next);
      } else {
        engineRef.current?.audio.playClick();
      }
      return res.success;
    },
    []
  );

  const handleOpenStoreFromGameOver = useCallback(() => {
    engineRef.current?.audio.playClick();
    setActiveModal('shop');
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

  const handleSecondChanceUseTicket = useCallback(() => {
    engineRef.current?.reviveWithSecondChance('ticket');
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = SaveManager.reset();
    setSaveData(fresh);
    engineRef.current?.updateSaveData(fresh);
  }, []);

  const handleReturnToMenu = useCallback(() => {
    engineRef.current?.audio.playClick();
    setActiveModal('none');
    setPauseSettingsOpen(false);
    setRunSummary(null);
    engineRef.current?.returnToMenu();
  }, []);

  const handlePause = useCallback(() => engineRef.current?.pause(), []);
  const handleResume = useCallback(() => engineRef.current?.resume(), []);
  const handleToggleMute = useCallback(() => {
    setSaveData((prev) => {
      const next = SaveManager.updateSettings(prev, {
        muted: !prev.settings.muted,
      });
      engineRef.current?.updateSettings(next.settings);
      return next;
    });
  }, []);
  const handleActivateHoverboard = useCallback(
    () => engineRef.current?.activateHoverboard(),
    []
  );
  const handleActivateHeadstart = useCallback(
    () => engineRef.current?.activateHeadstart(),
    []
  );
  const handleMoveLeft = useCallback(
    () => engineRef.current?.inputMoveLeft(),
    []
  );
  const handleMoveRight = useCallback(
    () => engineRef.current?.inputMoveRight(),
    []
  );
  const handleJump = useCallback(() => engineRef.current?.inputJump(), []);
  const handleSlide = useCallback(() => engineRef.current?.inputSlide(), []);
  const handleForceJumpVariant = useCallback(
    (v: JumpVariant) => engineRef.current?.forceJumpVariant(v),
    []
  );
  const handleForceRollVariant = useCallback(
    (v: RollVariant) => engineRef.current?.forceRollVariant(v),
    []
  );
  const handleToggleDebugOverlay = useCallback(
    (enabled: boolean) => engineRef.current?.setDebugOverlayEnabled(enabled),
    []
  );
  const handleRestartWithSeed = useCallback(
    (seed: number) => engineRef.current?.setSeedAndRestart(seed),
    []
  );
  const handleRunFairnessSelfTest = useCallback(
    () => engineRef.current?.runFairnessSelfTestNow() ?? null,
    []
  );
  const handleToggleAutoplayBot = useCallback(
    (enabled: boolean, mult?: number) =>
      engineRef.current?.setAutoplayBot(enabled, mult),
    []
  );
  const handleSkipTutorial = useCallback(
    () => engineRef.current?.skipTutorial(),
    []
  );
  const handleQuizOpenChange = useCallback(
    (open: boolean) => engineRef.current?.setSecondChanceQuizOpen(open),
    []
  );
  const handleQuizSuccess = useCallback(
    () => engineRef.current?.reviveWithSecondChance('quiz'),
    []
  );
  const handleDeclineSecondChance = useCallback(
    () => engineRef.current?.declineSecondChance(),
    []
  );
  const handleOpenPauseSettings = useCallback(
    () => setPauseSettingsOpen(true),
    []
  );
  const handleClosePauseSettings = useCallback(
    () => setPauseSettingsOpen(false),
    []
  );
  const handleOpenCustomize = useCallback(
    () => handleOpenModal('customize'),
    [handleOpenModal]
  );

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
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onActivateHoverboard={handleActivateHoverboard}
          onActivateHeadstart={handleActivateHeadstart}
          onMoveLeft={handleMoveLeft}
          onMoveRight={handleMoveRight}
          onJump={handleJump}
          onSlide={handleSlide}
          onForceJumpVariant={handleForceJumpVariant}
          onForceRollVariant={handleForceRollVariant}
          onToggleDebugOverlay={handleToggleDebugOverlay}
          onRestartWithSeed={handleRestartWithSeed}
          onRunFairnessSelfTest={handleRunFairnessSelfTest}
          onToggleAutoplayBot={handleToggleAutoplayBot}
        />
      )}

      {/* Interactive Skippable Quick Training Banner */}
      {(gameState === 'playing' || gameState === 'recovering') &&
        hud.tutorialActive &&
        hud.tutorialStep !== 'done' && (
          <TutorialOverlay
            t={t}
            step={hud.tutorialStep}
            onSkip={handleSkipTutorial}
          />
        )}

      {/* Multi-Option Revive Modal (Revive Ticket, Values Question, or 25 Values Balance) */}
      {gameState === 'second_chance' && (
        <SecondChanceModal
          t={t}
          lang={lang}
          timeLeft={hud.secondChanceTimeLeft}
          revivesUsed={hud.revivesUsed}
          reviveTickets={hud.reviveTickets}
          valuesBalance={saveData.valuesBalance}
          runValuesEarned={hud.valuesScore}
          crashCause={hud.crashCause}
          recentRunValues={hud.recentRunValues}
          onUseTicket={handleSecondChanceUseTicket}
          onUseValues={handleSecondChanceUseValues}
          onQuizOpenChange={handleQuizOpenChange}
          onQuizSuccess={handleQuizSuccess}
          onQuizFail={handleDeclineSecondChance}
          onSkip={handleDeclineSecondChance}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && !pauseSettingsOpen && (
        <PauseModal
          t={t}
          onResume={handleResume}
          onRestart={handleRestart}
          onOpenSettings={handleOpenPauseSettings}
          onExit={handleReturnToMenu}
        />
      )}

      {/* Journey Summary / Game Over Modal */}
      {gameState === 'gameover' && runSummary && (
        <GameOverModal
          summary={runSummary}
          t={t}
          lang={lang}
          onRestart={handleRestart}
          onOpenStore={handleOpenStoreFromGameOver}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {/* Pause-triggered Settings */}
        {gameState === 'paused' && pauseSettingsOpen && (
          <SettingsModal
            t={t}
            settings={saveData.settings}
            onUpdate={handleUpdateSettings}
            onResetProgress={handleResetProgress}
            onClose={handleClosePauseSettings}
          />
        )}

        {/* Unified Hub: Appearance & Settings (3D Character Customization + Settings & Accessibility) */}
        {gameState === 'title' && activeModal === 'appearance' && (
          <AppearanceHubModal
            t={t}
            save={saveData}
            onOpenCustomize={handleOpenCustomize}
            onUpdateSettings={handleUpdateSettings}
            onReplayTutorial={handleStartTraining}
            onResetProgress={handleResetProgress}
            onClose={handleCloseModal}
          />
        )}

        {/* Direct Sub-Modals (Live 3D Full-Body Customize + Standalone Fallbacks) */}
        {gameState === 'title' && activeModal === 'customize' && (
          <CustomizationPanel
            t={t}
            lang={lang}
            customization={saveData.customization}
            previewAngle={customizePreviewAngle}
            onPreviewAngleChange={handlePreviewAngleChange}
            onSelectCharacter={handleSelectCharacter}
            onChange={handleUpdateCustomization}
            onResetCharacter={handleResetCharacterCustomization}
            onClose={handleCloseModal}
          />
        )}

        {(gameState === 'title' || gameState === 'gameover') &&
          activeModal === 'shop' && (
            <ShopModal
              t={t}
              lang={lang}
              save={saveData}
              onUpgradeSkill={handleUpgradeSkill}
              onBuyConsumable={handleBuyConsumable}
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
      </Suspense>
    </main>
  );
}
