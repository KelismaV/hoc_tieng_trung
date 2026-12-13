import { useState } from 'react';
import { CheckCircle2, Lock, Play, BookOpen, Award, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { ROADMAP_STAGES } from '../utils/dataLoader';

const COLOR_MAP = {
  amber: {
    banner: 'from-amber-500 to-orange-500',
    ring: 'ring-amber-400',
    btn: 'bg-amber-500 hover:bg-amber-600 text-white',
    badge: 'bg-amber-100 text-amber-800',
  },
  emerald: {
    banner: 'from-emerald-500 to-teal-600',
    ring: 'ring-emerald-400',
    btn: 'bg-emerald-500 hover:bg-emerald-600 text-white',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  sky: {
    banner: 'from-sky-500 to-blue-600',
    ring: 'ring-sky-400',
    btn: 'bg-sky-500 hover:bg-sky-600 text-white',
    badge: 'bg-sky-100 text-sky-800',
  },
  violet: {
    banner: 'from-violet-500 to-purple-600',
    ring: 'ring-violet-400',
    btn: 'bg-violet-500 hover:bg-violet-600 text-white',
    badge: 'bg-violet-100 text-violet-800',
  },
  rose: {
    banner: 'from-rose-500 to-pink-600',
    ring: 'ring-rose-400',
    btn: 'bg-rose-500 hover:bg-rose-600 text-white',
    badge: 'bg-rose-100 text-rose-800',
  },
};

export default function LearningPath({
  unlockedUnits,
  completedUnits,
  unitScores,
  testUnlockAll,
  onToggleTestUnlock,
  onOpenUnit,
  srsCount,
}) {
  const totalCompleted = completedUnits.length;
  const totalUnitsCount = ROADMAP_STAGES.reduce((acc, s) => acc + s.unitsMeta.length, 0);
  const [expandedStages, setExpandedStages] = useState({
    'stage-0': true,
    hsk1: true,
    hsk2: true,
    hsk3: true,
    hsk4: true,
  });

  const toggleStage = (stageId) => {
    setExpandedStages((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
      {/* Hero Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Lộ trình chuẩn Nhập môn → HSK 4 (~1.200 từ)
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Bản đồ học tiếng Trung
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Hoàn thành từng Unit (Từ vựng, Luyện viết, Ngữ pháp & Kiểm tra) để mở khóa chặng tiếp theo.
          </p>
        </div>
        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
          <div className="text-right">
            <div className="text-2xl font-extrabold text-slate-900">
              {totalCompleted} <span className="text-sm font-medium text-slate-500">/ {totalUnitsCount} Units</span>
            </div>
            <div className="text-xs text-slate-500">{srsCount} từ trong sổ tay SRS</div>
          </div>
          <button
            type="button"
            onClick={onToggleTestUnlock}
            className="md:hidden text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
          >
            {testUnlockAll ? '🔓 Đang mở khóa Test' : '🔒 Theo lộ trình'}
          </button>
        </div>
      </div>

      {/* Stages */}
      <div className="space-y-8">
        {ROADMAP_STAGES.map((stage) => {
          const theme = COLOR_MAP[stage.color] || COLOR_MAP.emerald;
          const isExpanded = !!expandedStages[stage.id];
          const stageDoneCount = stage.unitsMeta.filter((u) => completedUnits.includes(u.id)).length;

          return (
            <section key={stage.id} className="space-y-4">
              {/* Stage Banner */}
              <button
                type="button"
                onClick={() => toggleStage(stage.id)}
                className={`w-full text-left rounded-2xl bg-gradient-to-r ${theme.banner} text-white p-5 shadow-sm flex items-center justify-between gap-4 cursor-pointer hover:opacity-95 transition`}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-bold">
                      {stage.badge}
                    </span>
                    <span className="text-xs text-white/90 font-semibold">
                      {stageDoneCount}/{stage.unitsMeta.length} Units
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold">{stage.title}</h2>
                  <p className="text-xs sm:text-sm text-white/90 mt-0.5">{stage.subtitle}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {stage.targetWords > 0 && (
                    <div className="hidden sm:flex flex-col items-end bg-white/15 px-3.5 py-2 rounded-xl">
                      <span className="text-xs text-white/80">Mục tiêu</span>
                      <span className="font-extrabold text-base">{stage.targetWords} từ</span>
                    </div>
                  )}
                  <div className="p-1.5 rounded-xl bg-white/15">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </button>

              {/* Duolingo-style Unit Nodes */}
              {isExpanded && (
              <div className="relative pl-6 sm:pl-8 space-y-4 before:content-[''] before:absolute before:left-[19px] sm:before:left-[23px] before:top-4 before:bottom-4 before:w-0.5 before:bg-slate-200">
                {stage.unitsMeta.map((unit) => {
                  const isCompleted = completedUnits.includes(unit.id);
                  const isUnlocked = testUnlockAll || unlockedUnits.includes(unit.id) || isCompleted;
                  const score = unitScores[unit.id];

                  return (
                    <div key={unit.id} className="relative flex items-center gap-4">
                      {/* Node circle */}
                      <div
                        className={`relative z-10 -ml-6 sm:-ml-8 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-bold border-4 border-slate-50 shadow-sm shrink-0 ${
                          isCompleted
                            ? 'bg-emerald-500 text-white'
                            : isUnlocked
                              ? `${theme.btn} ring-4 ${theme.ring}/30`
                              : 'bg-slate-200 text-slate-400'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : isUnlocked ? (
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                      </div>

                      {/* Unit Card */}
                      <div
                        className={`flex-1 bg-white rounded-2xl border p-4 sm:p-5 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isUnlocked
                            ? 'border-slate-200 hover:border-slate-300 shadow-sm'
                            : 'border-slate-200/70 opacity-70 bg-slate-50/70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${theme.badge}`}>
                              {stage.level === 'pinyin' ? 'Chặng 0' : `Unit ${unit.unitNumber}`}
                            </span>
                            {isCompleted && score !== undefined && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                <Award className="w-3 h-3" /> Đạt {score}%
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-slate-900 mt-1">{unit.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {stage.level === 'pinyin'
                              ? 'Thanh mẫu • Vận mẫu • 4 Thanh điệu • Biến điệu • Quiz'
                              : `${unit.wordCount || 15} từ vựng & chiết tự • Luyện viết nét • 2 điểm ngữ pháp • Quiz`}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => onOpenUnit(stage.level, unit.id)}
                          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition shrink-0 flex items-center justify-center gap-1.5 ${
                            isUnlocked
                              ? `${theme.btn} cursor-pointer shadow-sm active:scale-95`
                              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>{isCompleted ? 'Ôn lại Unit' : isUnlocked ? 'Vào học' : 'Đã khóa'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
