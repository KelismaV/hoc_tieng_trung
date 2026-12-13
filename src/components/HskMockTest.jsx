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
  Volume2,
  Loader2,
  Zap,
  ShieldCheck,
  Filter,
} from 'lucide-react';
import { speakChinese } from '../utils/speech';
import {
  generateDynamicExam,
  getExamHistory,
  updateExamHistory,
} from '../utils/examGenerator';

const LEVEL_CARDS = [
  {
    level: 'hsk1',
    name: 'HSK 1',
    desc: '150 từ cơ bản • Nghe hiểu & Đọc hiểu',
    stdInfo: '40 phút • 50 câu',
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    level: 'hsk2',
    name: 'HSK 2',
    desc: 'Trộn kiến thức HSK 1–2 • Nghe & Đọc',
    stdInfo: '45 phút • 60 câu',
    gradient: 'from-sky-500 to-blue-600',
  },
  {
    level: 'hsk3',
    name: 'HSK 3',
    desc: 'Trộn HSK 1–3 • Đủ 3 phần Nghe, Đọc, Viết',
    stdInfo: '55 phút • 70 câu',
    gradient: 'from-violet-500 to-purple-600',
  },
  {
    level: 'hsk4',
    name: 'HSK 4',
    desc: 'Tổng hợp HSK 1–4 • Đủ 3 phần Nghe, Đọc, Viết',
    stdInfo: '60 phút • 80 câu',
    gradient: 'from-rose-500 to-pink-600',
  },
];

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function HskMockTest({ speechRate, onCompleteExam, onRecordMistakes }) {
  const [selectedMode, setSelectedMode] = useState('quick'); // quick | standard
  const [generating, setGenerating] = useState(false);
  const [activeExam, setActiveExam] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [answers, setAnswers] = useState({});
  const [orderAnswers, setOrderAnswers] = useState({});
  const [typedAnswers, setTypedAnswers] = useState({});
  const [listenPlays, setListenPlays] = useState({}); // { qId: count }
  const [activeSectionFilter, setActiveSectionFilter] = useState('all');
  const [showWrongOnly, setShowWrongOnly] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [historyStats, setHistoryStats] = useState(() => getExamHistory());

  const isQuestionCorrect = (q) => {
    if (q.type === 'mcq') {
      return answers[q.id] === q.answer;
    }
    if (q.type === 'order') {
      const built = (orderAnswers[q.id] || []).map((t) => t.text).join('');
      return built === q.tokens.join('');
    }
    if (q.type === 'type_hanzi') {
      const clean = (s) => (s || '').replace(/\s+/g, '').trim();
      return clean(typedAnswers[q.id]) === clean(q.answer);
    }
    return false;
  };

  const handleSubmit = () => {
    if (!activeExam || submitted) return;
    setSubmitted(true);
    setActiveSectionFilter('all');

    const correctWordIds = [];
    const wrongWordIds = [];
    const wrongWordObjects = [];

    activeExam.questions.forEach((q) => {
      if (!q.wordRef) return;
      if (isQuestionCorrect(q)) {
        correctWordIds.push(q.wordRef.id);
      } else {
        wrongWordIds.push(q.wordRef.id);
        wrongWordObjects.push({
          word: q.wordRef,
          level: q.wordRef._level || activeExam.level,
          unitId: q.wordRef._unitId || `${activeExam.level}-u1`,
        });
      }
    });

    const updatedHist = updateExamHistory(correctWordIds, wrongWordIds);
    setHistoryStats(updatedHist);

    if (wrongWordObjects.length > 0 && onRecordMistakes) {
      onRecordMistakes(wrongWordObjects);
    }

    const correctCount = activeExam.questions.filter(isQuestionCorrect).length;
    const score = Math.round((correctCount / activeExam.questions.length) * 100);
    if (score >= 60) {
      onCompleteExam(activeExam.mode === 'standard' ? 150 : 80);
    }
  };

  useEffect(() => {
    if (!activeExam || submitted) return;
    if (secondsLeft <= 0) {
      handleSubmit();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, submitted, secondsLeft]);

  const startDynamicExam = async (level) => {
    setGenerating(true);
    try {
      const exam = await generateDynamicExam(level, selectedMode);
      setActiveExam(exam);
      setSecondsLeft(exam.durationMinutes * 60);
      setAnswers({});
      setOrderAnswers({});
      setTypedAnswers({});
      setListenPlays({});
      setActiveSectionFilter('all');
      setShowWrongOnly(false);
      setSubmitted(false);
    } finally {
      setGenerating(false);
    }
  };

  const handlePlayListening = (q) => {
    const used = listenPlays[q.id] || 0;
    const max = q.maxPlays || 2;
    if (!submitted && used >= max) return;
    if (!submitted) {
      setListenPlays((prev) => ({ ...prev, [q.id]: used + 1 }));
    }
    speakChinese(q.speechText, speechRate);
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
  if (!activeExam) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full mb-2">
                <ClipboardCheck className="w-3.5 h-3.5" />
                Dynamic Exam Generator • Không lặp đề
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Phòng thi thử HSK 1 – 4 thông minh
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Mỗi lần thi sinh một đề ngẫu nhiên mới từ kho 1.200 từ vựng & ngữ pháp, ưu tiên câu chưa làm hoặc hay sai, và tự động đẩy từ sai vào Sổ tay SRS.
              </p>
            </div>
          </div>

          {/* Anti-repeat stats */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200">
            <span>📚 Đã luyện qua đề thi: <strong>{historyStats.seenWordIds.length}</strong> từ</span>
            <span>•</span>
            <span>⚠️ Từ cần phục thù (hay sai): <strong className="text-rose-600">{historyStats.wrongWordIds.length}</strong> từ</span>
          </div>

          {/* Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setSelectedMode('quick')}
              className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-start gap-3 ${
                selectedMode === 'quick'
                  ? 'border-indigo-600 bg-indigo-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="p-2 rounded-xl bg-indigo-600 text-white shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="font-extrabold text-slate-900 text-sm">Thi nhanh (15 phút — 25 câu)</div>
                <div className="text-xs text-slate-600 mt-0.5">Phù hợp luyện phản xạ hàng ngày, đầy đủ các kỹ năng.</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode('standard')}
              className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-start gap-3 ${
                selectedMode === 'standard'
                  ? 'border-rose-600 bg-rose-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="p-2 rounded-xl bg-rose-600 text-white shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="font-extrabold text-slate-900 text-sm">Thi chuẩn đề thật (40–60 phút — 50–80 câu)</div>
                <div className="text-xs text-slate-600 mt-0.5">Mô phỏng áp lực thời gian & số câu chuẩn HSK thực tế.</div>
              </div>
            </button>
          </div>
        </div>

        {generating ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            <div className="font-bold text-sm">Đang khởi tạo đề thi ngẫu nhiên mới...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {LEVEL_CARDS.map((card) => (
              <div
                key={card.level}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className={`bg-gradient-to-r ${card.gradient} text-white p-4 flex items-center justify-between`}>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                        {card.name}
                      </span>
                      <h2 className="text-lg font-extrabold mt-1">Đề thi động {card.name}</h2>
                    </div>
                    <div className="flex items-center gap-1.5 bg-white/20 px-3 py-1.5 rounded-xl text-xs font-bold">
                      <Timer className="w-4 h-4" />
                      <span>{selectedMode === 'quick' ? '15 phút • 25 câu' : card.stdInfo}</span>
                    </div>
                  </div>
                  <div className="p-4 text-sm text-slate-600">{card.desc}</div>
                </div>
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => startDynamicExam(card.level)}
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Bắt đầu thi {card.name}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ACTIVE EXAM / RESULT VIEW
  const totalQ = activeExam.questions.length;
  const correctQ = activeExam.questions.filter(isQuestionCorrect).length;
  const scorePercent = Math.round((correctQ / totalQ) * 100);
  const sections = [...new Set(activeExam.questions.map((q) => q.section))];

  const visibleQuestions = activeExam.questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => activeSectionFilter === 'all' || q.section === activeSectionFilter)
    .filter(({ q }) => !submitted || !showWrongOnly || !isQuestionCorrect(q));

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Sticky Exam Top Bar */}
      <div className="sticky top-14 sm:top-16 z-20 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveExam(null)}
              aria-label="Thoát phòng thi"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-[11px] font-bold text-indigo-600 uppercase">
                {activeExam.level} • {totalQ} câu
              </div>
              <div className="font-extrabold text-slate-900 text-sm sm:text-base">{activeExam.title}</div>
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-mono font-extrabold text-xs sm:text-sm border shrink-0 ${
              submitted
                ? 'bg-slate-100 text-slate-700 border-slate-200'
                : secondsLeft < 120
                  ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>{submitted ? 'Đã nộp' : formatTime(secondsLeft)}</span>
          </div>
        </div>

        {/* Section Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSectionFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              activeSectionFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tất cả ({totalQ})
          </button>
          {sections.map((sec) => {
            const count = activeExam.questions.filter((q) => q.section === sec).length;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSectionFilter(sec)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  activeSectionFilter === sec
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sec} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Result Banner */}
      {submitted && (
        <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-white/15 text-amber-300 mb-2">
                <Award className="w-4 h-4" />
                {scorePercent >= 60
                  ? `ĐẠT CHUẨN (+${activeExam.mode === 'standard' ? 150 : 80} XP)`
                  : 'CHƯA ĐẠT (Cần ≥ 60%)'}
              </div>
              <h2 className="text-2xl font-extrabold">
                Kết quả: {correctQ}/{totalQ} câu đúng ({scorePercent}%)
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Các từ làm sai đã được tự động đưa vào Sổ tay ôn tập SRS để bạn ôn lại.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startDynamicExam(activeExam.level)}
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Đề mới khác
              </button>
              <button
                type="button"
                onClick={() => setActiveExam(null)}
                className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-bold cursor-pointer"
              >
                Về chọn đề
              </button>
            </div>
          </div>

          {/* Section Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-white/10">
            {sections.map((sec) => {
              const secQs = activeExam.questions.filter((q) => q.section === sec);
              const secCorrect = secQs.filter(isQuestionCorrect).length;
              const pct = Math.round((secCorrect / secQs.length) * 100);
              return (
                <div key={sec} className="bg-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{sec}</span>
                  <span className="font-extrabold text-amber-300">
                    {secCorrect}/{secQs.length} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>

          {/* Wrong-only filter */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setShowWrongOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                showWrongOnly ? 'bg-rose-500 text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{showWrongOnly ? 'Đang lọc: Chỉ câu sai' : 'Chỉ xem câu làm sai'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Questions */}
      <div className="space-y-4">
        {visibleQuestions.map(({ q, idx }) => {
          const correct = submitted ? isQuestionCorrect(q) : null;
          const usedPlays = listenPlays[q.id] || 0;
          const maxPlays = q.maxPlays || 2;
          const playsExhausted = !submitted && usedPlays >= maxPlays;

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
                <div className="space-y-1.5 flex-1">
                  <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                    {q.section}
                  </span>
                  <div className="font-bold text-slate-900 text-sm whitespace-pre-line">
                    Câu {idx + 1}: {q.prompt}
                  </div>
                </div>

                {q.speechText && (
                  <button
                    type="button"
                    disabled={playsExhausted}
                    onClick={() => handlePlayListening(q)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border shrink-0 transition ${
                      playsExhausted
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                        : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 cursor-pointer'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>
                      {submitted
                        ? 'Nghe lại'
                        : playsExhausted
                          ? 'Hết lượt (2/2)'
                          : `Nghe (${maxPlays - usedPlays}/${maxPlays})`}
                    </span>
                  </button>
                )}
              </div>

              {q.passageText && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 font-hanzi text-base leading-relaxed text-slate-900">
                  {q.passageText}
                </div>
              )}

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
                        className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition cursor-pointer ${cls}`}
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

              {q.type === 'type_hanzi' && (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div>
                      Pinyin: <strong className="text-indigo-700 text-sm">{q.pinyinHint}</strong>
                    </div>
                    <div>
                      Nghĩa: <strong>{q.meaningHint}</strong>
                    </div>
                    {q.contextHint && <div className="text-slate-500">Ngữ cảnh: {q.contextHint}</div>}
                  </div>
                  <input
                    type="text"
                    disabled={submitted}
                    value={typedAnswers[q.id] || ''}
                    onChange={(e) =>
                      setTypedAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Gõ chữ Hán tương ứng..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 focus:outline-none font-hanzi text-lg"
                  />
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
