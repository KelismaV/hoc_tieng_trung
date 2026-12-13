import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Navbar from './components/Navbar';
import LearningPath from './components/LearningPath';
import PinyinStage from './components/PinyinStage';
import UnitWorkspace from './components/UnitWorkspace';
import SrsReviewCenter from './components/SrsReviewCenter';
import GradedReading from './components/GradedReading';
import HskMockTest from './components/HskMockTest';
import SettingsModal from './components/SettingsModal';
import StageChallengeModal from './components/StageChallengeModal';
import {
  ROADMAP_STAGES,
  loadLevelData,
  loadGrammarData,
  loadReadingData,
  loadMockTestsData,
} from './utils/dataLoader';
import {
  getInitialState,
  saveState,
  awardXpAndStreak,
  updateSrsItem,
  recordWordMistake,
  enrollUnitWordsInSrs,
  getDueSrsItems,
} from './utils/storage';

// Ordered list of all Unit IDs for sequential unlocking
const ORDERED_UNIT_IDS = ROADMAP_STAGES.flatMap((s) => s.unitsMeta.map((u) => u.id));

export default function App() {
  const [appState, setAppState] = useState(() => getInitialState());
  const [activeTab, setActiveTab] = useState('path'); // path | reading | mock | srs
  const [activeUnitRef, setActiveUnitRef] = useState(null); // { level, unitId }
  const [loadedData, setLoadedData] = useState(null); // { levelData, grammarMap }
  const [readingData, setReadingData] = useState(null);
  const [mockTestsData, setMockTestsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState(null);

  useEffect(() => {
    saveState(appState);
  }, [appState]);

  const handleOpenUnit = async (level, unitId) => {
    setLoading(true);
    try {
      const [levelData, grammarMap] = await Promise.all([
        loadLevelData(level),
        level === 'pinyin' ? Promise.resolve({}) : loadGrammarData(),
      ]);
      setLoadedData({ levelData, grammarMap });
      setActiveUnitRef({ level, unitId });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseUnit = () => {
    setActiveUnitRef(null);
    setLoadedData(null);
  };

  const handleToggleSpeechRate = () => {
    setAppState((prev) => ({
      ...prev,
      speechRate: prev.speechRate === 1.0 ? 0.7 : 1.0,
    }));
  };

  const handleToggleTestUnlock = () => {
    setAppState((prev) => ({
      ...prev,
      testUnlockAll: !prev.testUnlockAll,
    }));
  };

  const handleCompleteStage0 = (unitId, score, xpGain) => {
    setAppState((prev) => {
      let next = awardXpAndStreak(prev, xpGain);
      const completed = prev.completedUnits.includes(unitId)
        ? prev.completedUnits
        : [...prev.completedUnits, unitId];
      const unlocked = prev.unlockedUnits.includes('hsk1-u1')
        ? prev.unlockedUnits
        : [...prev.unlockedUnits, 'hsk1-u1'];
      return {
        ...next,
        completedUnits: completed,
        unlockedUnits: unlocked,
        unitScores: {
          ...prev.unitScores,
          [unitId]: Math.max(prev.unitScores[unitId] || 0, score),
        },
      };
    });
  };

  const handleCompleteUnit = (unitId, words, level, score) => {
    setAppState((prev) => {
      let next = enrollUnitWordsInSrs(prev, words, level, unitId);
      if (score >= 80) {
        next = awardXpAndStreak(next, 60);
        const completed = next.completedUnits.includes(unitId)
          ? next.completedUnits
          : [...next.completedUnits, unitId];

        // Unlock next unit in sequence
        const idx = ORDERED_UNIT_IDS.indexOf(unitId);
        const nextUnitId = idx >= 0 && idx + 1 < ORDERED_UNIT_IDS.length ? ORDERED_UNIT_IDS[idx + 1] : null;
        const unlocked =
          nextUnitId && !next.unlockedUnits.includes(nextUnitId)
            ? [...next.unlockedUnits, nextUnitId]
            : next.unlockedUnits;

        return {
          ...next,
          completedUnits: completed,
          unlockedUnits: unlocked,
          unitScores: {
            ...next.unitScores,
            [unitId]: Math.max(next.unitScores[unitId] || 0, score),
          },
        };
      }
      return next;
    });
  };

  const handleRateWord = (word, level, unitId, quality) => {
    setAppState((prev) => {
      const withSrs = updateSrsItem(prev, word, level, unitId, quality);
      return awardXpAndStreak(withSrs, 5);
    });
  };

  const handleRecordMistake = (word, level, unitId) => {
    setAppState((prev) => recordWordMistake(prev, word, level, unitId));
  };

  const handleSelectTab = async (tab) => {
    setActiveTab(tab);
    if (tab === 'path') {
      handleCloseUnit();
      return;
    }
    if (tab === 'reading' && !readingData) {
      setLoading(true);
      try {
        const d = await loadReadingData();
        setReadingData(d);
      } finally {
        setLoading(false);
      }
    }
    if (tab === 'mock' && !mockTestsData) {
      setLoading(true);
      try {
        const d = await loadMockTestsData();
        setMockTestsData(d);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCompleteExam = (xpGain) => {
    setAppState((prev) => awardXpAndStreak(prev, xpGain));
  };

  const handleStartJumpAhead = async (stage) => {
    setLoading(true);
    try {
      const levelData = await loadLevelData(stage.level);
      const allWords = levelData.units.flatMap((u) => u.words);
      setActiveChallenge({
        type: 'jump',
        level: stage.level,
        title: `Thi vượt cấp ${stage.level.toUpperCase()}`,
        words: allWords,
        unitIds: stage.unitsMeta.map((u) => u.id),
        xpReward: 150,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStartCheckpoint = async (stage, fromUnit, toUnit, checkpointId) => {
    setLoading(true);
    try {
      const levelData = await loadLevelData(stage.level);
      const targetUnits = levelData.units.filter(
        (u) => u.unitNumber >= fromUnit && u.unitNumber <= toUnit
      );
      const words = targetUnits.flatMap((u) => u.words);
      setActiveChallenge({
        type: 'checkpoint',
        level: stage.level,
        checkpointId,
        title: `Checkpoint ${stage.level.toUpperCase()} (Unit ${fromUnit}–${toUnit})`,
        words,
        xpReward: 100,
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePassChallenge = (challenge) => {
    setAppState((prev) => {
      let next = awardXpAndStreak(prev, challenge.xpReward);
      if (challenge.type === 'jump' && challenge.unitIds) {
        const mergedUnlocked = Array.from(
          new Set([...(next.unlockedUnits || []), ...challenge.unitIds])
        );
        next = { ...next, unlockedUnits: mergedUnlocked };
      } else if (challenge.type === 'checkpoint' && challenge.checkpointId) {
        const mergedCps = Array.from(
          new Set([...(next.completedCheckpoints || []), challenge.checkpointId])
        );
        next = { ...next, completedCheckpoints: mergedCps };
      }
      return next;
    });
  };

  const handleResetState = () => {
    localStorage.removeItem('mandarin_path_progress_v1');
    setAppState(getInitialState());
    setActiveUnitRef(null);
    setActiveTab('path');
  };

  const dueCount = getDueSrsItems(appState.srsItems).length;

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-24 text-slate-500 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <span className="text-sm font-medium">Đang tải dữ liệu bài học (Lazy Load)...</span>
        </div>
      );
    }

    if (activeTab === 'reading' && readingData) {
      return (
        <GradedReading
          data={readingData}
          speechRate={appState.speechRate}
          srsItems={appState.srsItems}
          onSaveToSrs={handleRateWord}
        />
      );
    }

    if (activeTab === 'mock' && mockTestsData) {
      return (
        <HskMockTest
          data={mockTestsData}
          speechRate={appState.speechRate}
          onCompleteExam={handleCompleteExam}
        />
      );
    }

    if (activeTab === 'srs') {
      return (
        <SrsReviewCenter
          srsItems={appState.srsItems}
          speechRate={appState.speechRate}
          onRateItem={handleRateWord}
          onGoToPath={() => {
            setActiveTab('path');
            handleCloseUnit();
          }}
        />
      );
    }

    if (activeUnitRef && loadedData) {
      if (activeUnitRef.level === 'pinyin') {
        return (
          <PinyinStage
            data={loadedData.levelData}
            speechRate={appState.speechRate}
            onBack={handleCloseUnit}
            onCompleteStage={handleCompleteStage0}
          />
        );
      }

      const unit = loadedData.levelData.units.find((u) => u.id === activeUnitRef.unitId);
      if (unit) {
        const grammarPoints = (unit.grammarIds || [])
          .map((gid) => loadedData.grammarMap[gid])
          .filter(Boolean);

        return (
          <UnitWorkspace
            levelTitle={loadedData.levelData.title}
            level={activeUnitRef.level}
            unit={unit}
            grammarPoints={grammarPoints}
            speechRate={appState.speechRate}
            onBack={handleCloseUnit}
            onRateWord={handleRateWord}
            onRecordMistake={handleRecordMistake}
            onCompleteUnit={handleCompleteUnit}
          />
        );
      }
    }

    return (
      <LearningPath
        unlockedUnits={appState.unlockedUnits}
        completedUnits={appState.completedUnits}
        completedCheckpoints={appState.completedCheckpoints}
        unitScores={appState.unitScores}
        testUnlockAll={appState.testUnlockAll}
        onToggleTestUnlock={handleToggleTestUnlock}
        onOpenUnit={handleOpenUnit}
        onStartJumpAhead={handleStartJumpAhead}
        onStartCheckpoint={handleStartCheckpoint}
        srsCount={Object.keys(appState.srsItems).length}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        xp={appState.xp}
        streak={appState.streak}
        dueCount={dueCount}
        speechRate={appState.speechRate}
        onToggleSpeechRate={handleToggleSpeechRate}
        testUnlockAll={appState.testUnlockAll}
        onToggleTestUnlock={handleToggleTestUnlock}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <main className="flex-1 pb-24 md:pb-16">{renderContent()}</main>
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        appState={appState}
        onImportState={(imported) => setAppState(imported)}
        onResetState={handleResetState}
        onToggleSpeechRate={handleToggleSpeechRate}
        onToggleTestUnlock={handleToggleTestUnlock}
      />
      {activeChallenge && (
        <StageChallengeModal
          challenge={activeChallenge}
          speechRate={appState.speechRate}
          onClose={() => setActiveChallenge(null)}
          onPass={handlePassChallenge}
        />
      )}
    </div>
  );
}
