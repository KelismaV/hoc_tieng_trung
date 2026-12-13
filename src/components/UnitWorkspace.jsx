import { useState } from 'react';
import { ArrowLeft, BookOpen, MessageSquare, Dumbbell, Trophy } from 'lucide-react';
import VocabFlashcardTab from './VocabFlashcardTab';
import MiniDialogueTab from './MiniDialogueTab';
import ProgressivePracticeTab from './ProgressivePracticeTab';
import UnitQuizTab from './UnitQuizTab';

export default function UnitWorkspace({
  levelTitle,
  level,
  unit,
  grammarPoints,
  speechRate,
  onBack,
  onRateWord,
  onRecordMistake,
  onCompleteUnit,
}) {
  const [activeTab, setActiveTab] = useState('vocab'); // vocab | dialogue | practice | boss

  const tabs = [
    { id: 'vocab', label: '1. Từ vựng', icon: BookOpen },
    { id: 'dialogue', label: '2. Hội thoại', icon: MessageSquare },
    { id: 'practice', label: '3. Luyện tập', icon: Dumbbell },
    { id: 'boss', label: '4. Thử thách', icon: Trophy },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Về lộ trình"
            title="Về lộ trình"
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              {levelTitle} • Unit {unit.unitNumber}
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">{unit.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{unit.description}</p>
          </div>
        </div>
      </div>

      {/* 4-Step Progressive Tab Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Step Content */}
      {activeTab === 'vocab' && (
        <VocabFlashcardTab
          words={unit.words}
          speechRate={speechRate}
          onRateWord={(word, quality) => onRateWord(word, level, unit.id, quality)}
        />
      )}

      {activeTab === 'dialogue' && (
        <MiniDialogueTab
          unit={unit}
          grammarPoints={grammarPoints}
          speechRate={speechRate}
        />
      )}

      {activeTab === 'practice' && (
        <ProgressivePracticeTab
          unit={unit}
          speechRate={speechRate}
          onRecordMistake={(word) => onRecordMistake(word, level, unit.id)}
        />
      )}

      {activeTab === 'boss' && (
        <UnitQuizTab
          unit={unit}
          speechRate={speechRate}
          onRecordMistake={(word) => onRecordMistake(word, level, unit.id)}
          onQuizComplete={(score) => onCompleteUnit(unit.id, unit.words, level, score)}
          onBackToPath={onBack}
        />
      )}
    </div>
  );
}
