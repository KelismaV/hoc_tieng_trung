import { useMemo, useState } from 'react';
import { X, Trophy, Zap, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import SpeakButton from './SpeakButton';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateChallengeQuestions(words, count) {
  const pool = shuffle(words);
  const targets = pool.slice(0, Math.min(count, pool.length));
  return targets.map((target, idx) => {
    const distractors = shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3);
    const mode = idx % 3; // 0: listen -> hanzi, 1: hanzi -> meaning, 2: fill blank
    return {
      id: `ch-${idx}-${target.id}`,
      mode,
      target,
      prompt:
        mode === 0
          ? 'Nghe âm thanh và chọn từ đúng:'
          : mode === 1
            ? `Từ "${target.hanzi}" (${target.pinyin}) có nghĩa là gì?`
            : `Điền từ thích hợp: ${target.example?.zh?.replace(target.hanzi, '（ ___ ）') || target.hanzi}`,
      options: shuffle([target, ...distractors]).map((w) => ({
        value: w.id,
        label: mode === 1 ? w.meaning : `${w.hanzi} (${w.pinyin})`,
      })),
    };
  });
}

export default function StageChallengeModal({
  challenge, // { type: 'checkpoint' | 'jump', level, title, words, checkpointId?, xpReward }
  speechRate,
  onClose,
  onPass,
}) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const totalCount = challenge.type === 'jump' ? 15 : 10;
  const questions = useMemo(
    () => generateChallengeQuestions(challenge.words, totalCount),
    [challenge.words, totalCount]
  );

  const correctCount = questions.filter((q) => answers[q.id] === q.target.id).length;
  const scorePercent = Math.round((correctCount / questions.length) * 100);
  const passed = scorePercent >= 80;

  const handleSubmit = () => {
    setSubmitted(true);
    if (passed) {
      onPass(challenge);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0 ${
                challenge.type === 'jump' ? 'bg-amber-500' : 'bg-indigo-600'
              }`}
            >
              {challenge.type === 'jump' ? <Zap className="w-5 h-5" /> : <Trophy className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {challenge.type === 'jump' ? 'Thi vượt cấp (15 câu)' : 'Cổng kiểm tra tổng hợp (10 câu)'}
              </div>
              <h2 className="font-extrabold text-slate-900 text-base sm:text-lg">{challenge.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Questions Scroll Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
            Đạt tối thiểu <strong>80%</strong> ({Math.ceil(questions.length * 0.8)}/{questions.length} câu) để{' '}
            {challenge.type === 'jump'
              ? `mở khóa toàn bộ Unit của ${challenge.level.toUpperCase()} và nhận +${challenge.xpReward} XP!`
              : `mở khóa Rương kho báu Checkpoint và nhận +${challenge.xpReward} XP!`}
          </div>

          {questions.map((q, idx) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.target.id;
            return (
              <div key={q.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-slate-900 text-sm">
                    Câu {idx + 1}: {q.prompt}
                  </div>
                  {q.mode === 0 && (
                    <SpeakButton text={q.target.hanzi} rate={speechRate} label="Nghe" size="sm" className="shrink-0" />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const selected = picked === opt.value;
                    let cls = 'bg-white border-slate-200 hover:border-indigo-400 text-slate-800';
                    if (submitted) {
                      if (opt.value === q.target.id) cls = 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold';
                      else if (selected) cls = 'bg-rose-50 border-rose-400 text-rose-700';
                    } else if (selected) {
                      cls = 'bg-indigo-50 border-indigo-500 text-indigo-900 font-bold';
                    }
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt.value }))}
                        className={`p-2.5 rounded-xl border text-left text-xs sm:text-sm transition cursor-pointer ${cls}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <div className={`text-xs font-bold flex items-center gap-1 ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span>
                      {isCorrect
                        ? 'Chính xác!'
                        : `Đáp án đúng: ${q.target.hanzi} (${q.target.pinyin}) — ${q.target.meaning}`}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-white">
          {!submitted ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
            >
              Nộp bài ({Object.keys(answers).length}/{questions.length} câu)
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className={`w-5 h-5 ${passed ? 'text-amber-500' : 'text-slate-400'}`} />
                <span className="font-extrabold text-slate-900 text-sm">
                  Kết quả: {correctCount}/{questions.length} ({scorePercent}%) —{' '}
                  {passed ? `ĐẠT (+${challenge.xpReward} XP)!` : 'Chưa đạt (cần ≥ 80%)'}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
