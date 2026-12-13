import { useEffect, useState } from 'react';
import {
  Timer,
  ClipboardCheck,
  Play,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  ArrowLeft,
} from 'lucide-react';
import SpeakButton from './SpeakButton';

const LEVEL_STYLES = {
  hsk1: 'from-emerald-500 to-teal-600',
  hsk2: 'from-sky-500 to-blue-600',
  hsk3: 'from-violet-500 to-purple-600',
  hsk4: 'from-rose-500 to-pink-600',
};

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function HskMockTest({ data, speechRate, onCompleteExam }) {
  const [selectedExam, setSelectedExam] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [answers, setAnswers] = useState({});
  const [orderAnswers, setOrderAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const isQuestionCorrect = (q) => {
    if (q.type === 'mcq') {
      return answers[q.id] === q.answer;
    }
    if (q.type === 'order') {
      const built = (orderAnswers[q.id] || []).map((t) => t.text).join('');
      return built === q.tokens.join('');
    }
    return false;
  };

  const handleSubmit = () => {
    if (!selectedExam || submitted) return;
    setSubmitted(true);
    const correct = selectedExam.questions.filter(isQuestionCorrect).length;
    const score = Math.round((correct / selectedExam.questions.length) * 100);
    if (score >= 60) {
      onCompleteExam(80);
    }
  };

  useEffect(() => {
    if (!selectedExam || submitted) return;
    if (secondsLeft <= 0) {
      handleSubmit();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExam, submitted, secondsLeft]);

  const startExam = (exam) => {
    setSelectedExam(exam);
    setSecondsLeft(exam.durationMinutes * 60);
    setAnswers({});
    setOrderAnswers({});
    setSubmitted(false);
  };

  const handleToggleOrderToken = (qId, token, idx) => {
    if (submitted) return;
    const key = `${idx}-${token}`;
    setOrderAnswers((prev) => {
      const curr = prev[qId] || [];
      const exists = curr.some((t) => t.key === key);
      if (exists) {
        return { ...prev, [qId]: curr.filter((t) => t.key !== key) };
      }
      return { ...prev, [qId]: [...curr, { key, text: token }] };
    });
  };

  // LOBBY VIEW
  if (!selectedExam) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full mb-2">
            <ClipboardCheck className="w-3.5 h-3.5" />
            Phòng thi thử HSK chuẩn
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Thi thử HSK 1 – 4 có tính giờ
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Mô phỏng cấu trúc đề thi thật (Nghe hiểu, Đọc hiểu, Sắp xếp câu/Viết) với đồng hồ đếm ngược và chấm điểm tự động kèm giải thích chi tiết.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.exams.map((exam) => {
            const sections = [...new Set(exam.questions.map((q) => q.section))];
            return (
              <div
                key={exam.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`bg-gradient-to-r ${
                      LEVEL_STYLES[exam.level] || LEVEL_STYLES.hsk1
                    } text-white p-4 flex items-center justify-between`}
                  >
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                        {exam.level.toUpperCase()}
                      </span>
                      <h2 className="text-lg font-extrabold mt-1">{exam.title}</h2>
                    </div>
                    <div className="flex items-center gap-1.5 bg-white/20 px-3 py-1.5 rounded-xl text-xs font-bold">
                      <Timer className="w-4 h-4" />
                      <span>{exam.durationMinutes} phút</span>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                    <p className="text-sm text-slate-600">{exam.description}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {sections.map((sec) => (
                        <span
                          key={sec}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"
                        >
                          {sec}
                        </span>
                      ))}
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                        {exam.questions.length} câu hỏi
                      </span>
                    </div>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => startExam(exam)}
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Bắt đầu làm bài
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ACTIVE EXAM / RESULT VIEW
  const totalQ = selectedExam.questions.length;
  const correctQ = selectedExam.questions.filter(isQuestionCorrect).length;
  const scorePercent = Math.round((correctQ / totalQ) * 100);
  const sections = [...new Set(selectedExam.questions.map((q) => q.section))];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Sticky Exam Top Bar */}
      <div className="sticky top-16 z-20 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedExam(null)}
            aria-label="Thoát phòng thi"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs font-bold text-indigo-600 uppercase">{selectedExam.level}</div>
            <div className="font-extrabold text-slate-900 text-sm sm:text-base">{selectedExam.title}</div>
          </div>
        </div>

        <div
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono font-extrabold text-sm border ${
            submitted
              ? 'bg-slate-100 text-slate-700 border-slate-200'
              : secondsLeft < 120
                ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
          }`}
        >
          <Timer className="w-4 h-4" />
          <span>{submitted ? 'Đã nộp bài' : formatTime(secondsLeft)}</span>
        </div>
      </div>

      {/* Result Banner (after submit) */}
      {submitted && (
        <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-white/15 text-amber-300 mb-2">
                <Award className="w-4 h-4" />
                {scorePercent >= 60 ? 'ĐẠT CHUẨN (+80 XP)' : 'CHƯA ĐẠT (Cần ≥ 60%)'}
              </div>
              <h2 className="text-2xl font-extrabold">
                Kết quả: {correctQ}/{totalQ} câu đúng ({scorePercent}%)
              </h2>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => startExam(selectedExam)}
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Thi lại
              </button>
              <button
                type="button"
                onClick={() => setSelectedExam(null)}
                className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-bold cursor-pointer"
              >
                Chọn đề khác
              </button>
            </div>
          </div>

          {/* Section Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-white/10">
            {sections.map((sec) => {
              const secQs = selectedExam.questions.filter((q) => q.section === sec);
              const secCorrect = secQs.filter(isQuestionCorrect).length;
              return (
                <div key={sec} className="bg-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{sec}</span>
                  <span className="font-extrabold text-amber-300">
                    {secCorrect}/{secQs.length}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Questions */}
      <div className="space-y-5">
        {selectedExam.questions.map((q, idx) => {
          const correct = submitted ? isQuestionCorrect(q) : null;
          return (
            <div
              key={q.id}
              className={`bg-white rounded-2xl border p-5 space-y-4 ${
                submitted
                  ? correct
                    ? 'border-emerald-300'
                    : 'border-rose-300'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                    {q.section}
                  </span>
                  <div className="font-bold text-slate-900 text-sm whitespace-pre-line">
                    Câu {idx + 1}: {q.prompt}
                  </div>
                </div>
                {q.speechText && (
                  <SpeakButton text={q.speechText} rate={speechRate} label="Nghe đề" size="sm" className="shrink-0" />
                )}
              </div>

              {q.type === 'mcq' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const picked = answers[q.id] === opt.value;
                    let cls = 'bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-800';
                    if (submitted) {
                      if (opt.value === q.answer) {
                        cls = 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold';
                      } else if (picked) {
                        cls = 'bg-rose-50 border-rose-400 text-rose-700';
                      }
                    } else if (picked) {
                      cls = 'bg-indigo-50 border-indigo-500 text-indigo-900 font-bold';
                    }
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          if (!submitted) setAnswers((p) => ({ ...p, [q.id]: opt.value }));
                        }}
                        className={`p-3 rounded-xl border text-left text-sm transition cursor-pointer ${cls}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === 'order' && (
                <div className="space-y-3">
                  <div className="min-h-[50px] p-3 rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 flex flex-wrap gap-2 items-center">
                    {(orderAnswers[q.id] || []).length === 0 ? (
                      <span className="text-xs text-slate-400">Chạm các từ bên dưới để sắp xếp câu...</span>
                    ) : (
                      (orderAnswers[q.id] || []).map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => {
                            if (submitted) return;
                            setOrderAnswers((prev) => ({
                              ...prev,
                              [q.id]: (prev[q.id] || []).filter((x) => x.key !== t.key),
                            }));
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-hanzi font-bold text-base cursor-pointer"
                        >
                          {t.text}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {q.shuffledTokens.map((tok, tIdx) => {
                      const key = `${tIdx}-${tok}`;
                      const used = (orderAnswers[q.id] || []).some((x) => x.key === key);
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={used || submitted}
                          onClick={() => handleToggleOrderToken(q.id, tok, tIdx)}
                          className={`px-3 py-1.5 rounded-lg border font-hanzi font-bold text-base transition ${
                            used
                              ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-default'
                              : 'bg-white hover:bg-indigo-50 text-slate-900 border-slate-300 cursor-pointer'
                          }`}
                        >
                          {tok}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && !correct && (
                    <div className="text-xs text-rose-700 font-semibold">
                      Đáp án đúng: <span className="font-hanzi font-bold">{q.tokens.join('')}</span>
                    </div>
                  )}
                </div>
              )}

              {submitted && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                    correct ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                  }`}
                >
                  {correct ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-bold">{correct ? 'Chính xác! ' : 'Chưa đúng. '}</span>
                    <span>{q.explanation}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!submitted && (
        <button
          type="button"
          onClick={handleSubmit}
          className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base shadow-sm cursor-pointer"
        >
          Nộp bài thi & Chấm điểm ngay
        </button>
      )}
    </div>
  );
}
