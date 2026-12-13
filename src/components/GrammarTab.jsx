import { BookMarked } from 'lucide-react';
import SpeakButton from './SpeakButton';

const PART_COLORS = [
  'bg-rose-50 border-rose-200 text-rose-800',
  'bg-indigo-50 border-indigo-200 text-indigo-800',
  'bg-emerald-50 border-emerald-200 text-emerald-800',
  'bg-amber-50 border-amber-200 text-amber-800',
];

export default function GrammarTab({ grammarPoints, speechRate }) {
  if (!grammarPoints || grammarPoints.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
        Chưa có điểm ngữ pháp cho Unit này.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {grammarPoints.map((gp, idx) => (
        <div
          key={gp.id}
          className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-sm"
        >
          {/* Title & Formula */}
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
              <BookMarked className="w-3.5 h-3.5" />
              Ngữ pháp {idx + 1}
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">{gp.title}</h3>
            <div className="p-3.5 rounded-xl bg-slate-900 text-amber-300 font-mono text-sm font-semibold">
              {gp.formula}
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{gp.summary}</p>
          </div>

          {/* Examples with Structure Breakdown */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Ví dụ & Phân tích cấu trúc câu
            </div>
            {gp.examples.map((ex, eIdx) => (
              <div
                key={eIdx}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-hanzi text-xl font-bold text-slate-900">{ex.zh}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{ex.py}</div>
                    <div className="text-sm font-medium text-indigo-700 mt-1">{ex.vi}</div>
                  </div>
                  <SpeakButton text={ex.zh} rate={speechRate} label="Đọc câu" size="sm" />
                </div>

                {/* Color-coded structure blocks */}
                {ex.parts && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {ex.parts.map((part, pIdx) => (
                      <div
                        key={pIdx}
                        className={`px-2.5 py-1.5 rounded-lg border text-center ${
                          PART_COLORS[pIdx % PART_COLORS.length]
                        }`}
                      >
                        <div className="font-hanzi text-sm font-bold">{part.text}</div>
                        <div className="text-[10px] font-semibold opacity-80">{part.role}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
