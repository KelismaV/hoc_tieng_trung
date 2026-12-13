import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Sparkles, ArrowRight } from 'lucide-react';
import SpeakButton from './SpeakButton';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuizQuestions(unit) {
  const words = unit.words;
  const questions = [];

  // 1. Listen & Pick (2 questions)
  const listenTargets = shuffle(words).slice(0, 2);
  listenTargets.forEach((target, idx) => {
    const distractors = shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3);
    const options = shuffle([target, ...distractors]).map((w) => ({
      label: `${w.hanzi} — ${w.meaning}`,
      value: w.id,
    }));
    questions.push({
      id: `listen-${idx}`,
      type: 'listen',
      prompt: 'Nghe phát âm và chọn từ vựng tương ứng:',
      speechText: target.hanzi,
      targetWord: target,
      options,
      answer: target.id,
    });
  });

  // 2. Fill in the blank (2 questions)
  const fillTargets = shuffle(words.filter((w) => w.example.zh.includes(w.hanzi))).slice(0, 2);
  fillTargets.forEach((target, idx) => {
    const blanked = target.example.zh.replace(target.hanzi, '（ ____ ）');
    const distractors = shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3);
    const options = shuffle([target, ...distractors]).map((w) => ({
      label: `${w.hanzi} (${w.pinyin})`,
      value: w.id,
    }));
    questions.push({
      id: `fill-${idx}`,
      type: 'fill',
      prompt: 'Chọn từ thích hợp điền vào chỗ trống:',
      sentence: blanked,
      translation: target.example.vi,
      targetWord: target,
      options,
      answer: target.id,
    });
  });

  // 3. Sentence Ordering (from unit.sentenceExercises, up to 2)
  const sentences = (unit.sentenceExercises || []).slice(0, 2);
  sentences.forEach((ex, idx) => {
    const tokensWithId = ex.tokens.map((t, i) => ({ id: `${idx}-${i}`, text: t }));
    let shuffledTokens = shuffle(tokensWithId);
    if (ex.tokens.length > 1 && shuffledTokens.map((t) => t.text).join('') === ex.tokens.join('')) {
      shuffledTokens = [...shuffledTokens.slice(1), shuffledTokens[0]];
    }
    questions.push({
      id: `order-${idx}`,
      type: 'order',
      prompt: 'Sắp xếp các từ sau thành câu hoàn chỉnh:',
      meaning: ex.meaning,
      speechText: ex.tokens.join(''),
      correctTokens: ex.tokens,
      shuffledTokens,
    });
  });

  // 4. Matching Pairs (4 pairs)
  const pairWords = shuffle(words).slice(0, 4);
  questions.push({
    id: 'match-0',
    type: 'match',
    prompt: 'Ghép cặp chữ Hán với nghĩa tiếng Việt tương ứng:',
    pairs: pairWords,
    leftItems: shuffle(pairWords.map((w) => ({ id: w.id, text: w.hanzi, pinyin: w.pinyin }))),
    rightItems: shuffle(pairWords.map((w) => ({ id: w.id, text: w.meaning }))),
  });

  return questions;
}

export default function UnitQuizTab({
  unit,
  speechRate,
  onQuizComplete,
  onRecordMistake,
  onBackToPath,
}) {
  const [seed, setSeed] = useState(0);
  const questions = useMemo(() => buildQuizQuestions(unit), [unit, seed]);

  const [answers, setAnswers] = useState({}); // for listen & fill
  const [orderSelected, setOrderSelected] = useState({}); // { qId: [{id, text}] }

  // Matching state
  const [matchLeftPicked, setMatchLeftPicked] = useState(null);
  const [matchedIds, setMatchedIds] = useState([]);
  const [matchMistakes, setMatchMistakes] = useState(0);

  const [submitted, setSubmitted] = useState(false);

  const handlePickOption = (qId, val) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const handleToggleToken = (qId, tokenObj) => {
    if (submitted) return;
    setOrderSelected((prev) => {
      const current = prev[qId] || [];
      const exists = current.some((t) => t.id === tokenObj.id);
      if (exists) {
        return { ...prev, [qId]: current.filter((t) => t.id !== tokenObj.id) };
      }
      return { ...prev, [qId]: [...current, tokenObj] };
    });
  };

  const handlePickMatchLeft = (id) => {
    if (submitted || matchedIds.includes(id)) return;
    setMatchLeftPicked(id);
  };

  const handlePickMatchRight = (rightId) => {
    if (submitted || !matchLeftPicked || matchedIds.includes(rightId)) return;
    if (matchLeftPicked === rightId) {
      setMatchedIds((prev) => [...prev, rightId]);
      setMatchLeftPicked(null);
    } else {
      setMatchMistakes((m) => m + 1);
      const wrongWord = unit.words.find((w) => w.id === matchLeftPicked);
      if (wrongWord) onRecordMistake(wrongWord);
      setMatchLeftPicked(null);
    }
  };

  const checkQuestionCorrect = (q) => {
    if (q.type === 'listen' || q.type === 'fill') {
      return answers[q.id] === q.answer;
    }
    if (q.type === 'order') {
      const built = (orderSelected[q.id] || []).map((t) => t.text).join('');
      const target = q.correctTokens.join('');
      return built === target;
    }
    if (q.type === 'match') {
      return matchedIds.length === q.pairs.length;
    }
    return false;
  };

  const handleSubmit = () => {
    // Record mistakes into SRS
    questions.forEach((q) => {
      if ((q.type === 'listen' || q.type === 'fill') && answers[q.id] !== q.answer) {
        onRecordMistake(q.targetWord);
      }
    });

    const correctCount = questions.filter(checkQuestionCorrect).length;
    const score = Math.round((correctCount / questions.length) * 100);
    setSubmitted(true);
    onQuizComplete(score);
  };

  const handleRetry = () => {
    setAnswers({});
    setOrderSelected({});
    setMatchLeftPicked(null);
    setMatchedIds([]);
    setMatchMistakes(0);
    setSubmitted(false);
    setSeed((s) => s + 1);
  };

  const correctCount = questions.filter(checkQuestionCorrect).length;
  const scorePercent = Math.round((correctCount / questions.length) * 100);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-amber-950 text-sm">🏆 Thử thách mở khóa (Unit Boss Quiz)</h3>
          <p className="text-xs text-amber-800 mt-0.5">
            Đạt tối thiểu <strong>80%</strong> điểm để mở khóa Unit tiếp theo & nhận +60 XP. Các từ làm sai sẽ tự động thêm vào Sổ tay SRS.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {questions.map((q, idx) => {
          const isCorrect = submitted ? checkQuestionCorrect(q) : null;

          return (
            <div
              key={q.id}
              className={`bg-white rounded-2xl border p-5 space-y-4 ${
                submitted
                  ? isCorrect
                    ? 'border-emerald-300'
                    : 'border-rose-300'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="font-bold text-slate-900 text-sm">
                  Câu {idx + 1}: {q.prompt}
                </div>
                {q.speechText && (
                  <SpeakButton text={q.speechText} rate={speechRate} label="Nghe" size="sm" />
                )}
              </div>

              {/* LISTEN or FILL */}
              {(q.type === 'listen' || q.type === 'fill') && (
                <div className="space-y-3">
                  {q.type === 'fill' && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-hanzi text-lg font-bold text-slate-900">{q.sentence}</div>
                      <div className="text-xs text-slate-500 mt-1">{q.translation}</div>
                    </div>
                  )}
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
                          onClick={() => handlePickOption(q.id, opt.value)}
                          className={`p-3 rounded-xl border text-left text-sm transition cursor-pointer ${cls}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SENTENCE ORDERING */}
              {q.type === 'order' && (
                <div className="space-y-3">
                  <div className="text-xs text-slate-500">Nghĩa: {q.meaning}</div>
                  {/* Dropzone */}
                  <div className="min-h-[52px] p-3 rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 flex flex-wrap gap-2 items-center">
                    {(orderSelected[q.id] || []).length === 0 ? (
                      <span className="text-xs text-slate-400">Chạm các từ bên dưới để ghép câu...</span>
                    ) : (
                      (orderSelected[q.id] || []).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleToggleToken(q.id, t)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-hanzi font-bold text-base shadow-sm cursor-pointer"
                        >
                          {t.text}
                        </button>
                      ))
                    )}
                  </div>
                  {/* Available tokens */}
                  <div className="flex flex-wrap gap-2">
                    {q.shuffledTokens.map((t) => {
                      const used = (orderSelected[q.id] || []).some((x) => x.id === t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={used || submitted}
                          onClick={() => handleToggleToken(q.id, t)}
                          className={`px-3 py-1.5 rounded-lg border font-hanzi font-bold text-base transition ${
                            used
                              ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-default'
                              : 'bg-white hover:bg-indigo-50 text-slate-900 border-slate-300 cursor-pointer'
                          }`}
                        >
                          {t.text}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && !isCorrect && (
                    <div className="text-xs text-rose-700 font-medium">
                      Đáp án đúng: <span className="font-hanzi font-bold">{q.correctTokens.join('')}</span>
                    </div>
                  )}
                </div>
              )}

              {/* MATCHING PAIRS */}
              {q.type === 'match' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      {q.leftItems.map((item) => {
                        const matched = matchedIds.includes(item.id);
                        const picked = matchLeftPicked === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={matched || submitted}
                            onClick={() => handlePickMatchLeft(item.id)}
                            className={`w-full p-2.5 rounded-xl border text-left transition ${
                              matched
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 opacity-70'
                                : picked
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-slate-50 hover:bg-indigo-50 border-slate-200 text-slate-900 cursor-pointer'
                            }`}
                          >
                            <span className="font-hanzi font-bold text-base">{item.text}</span>
                            <span className={`ml-2 text-xs ${picked ? 'text-indigo-100' : 'text-slate-400'}`}>
                              {item.pinyin}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                      {q.rightItems.map((item) => {
                        const matched = matchedIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={matched || submitted}
                            onClick={() => handlePickMatchRight(item.id)}
                            className={`w-full p-2.5 rounded-xl border text-left text-sm transition ${
                              matched
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 opacity-70'
                                : 'bg-white hover:bg-indigo-50 border-slate-200 text-slate-800 cursor-pointer'
                            }`}
                          >
                            {item.text}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="text-xs text-slate-500">
                    Đã ghép: {matchedIds.length}/{q.pairs.length} • Số lần chọn nhầm: {matchMistakes}
                  </div>
                </div>
              )}

              {submitted && (
                <div
                  className={`flex items-center gap-1.5 text-xs font-bold ${
                    isCorrect ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Chính xác!
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" /> Chưa chính xác
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit / Result Bar */}
      {!submitted ? (
        <button
          type="button"
          onClick={handleSubmit}
          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-sm transition cursor-pointer"
        >
          Nộp bài kiểm tra Unit
        </button>
      ) : (
        <div className="p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span>
                Điểm số: {correctCount}/{questions.length} ({scorePercent}%)
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {scorePercent >= 80
                ? '🎉 Chúc mừng! Bạn đã chinh phục Unit Boss Quiz (≥ 80%), nhận +60 XP và mở khóa Unit tiếp theo!'
                : 'Bạn cần đạt tối thiểu 80% để mở khóa Unit tiếp theo. Hãy ôn lại và thử lại nhé!'}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRetry}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Làm lại
            </button>
            <button
              type="button"
              onClick={onBackToPath}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Về lộ trình</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
