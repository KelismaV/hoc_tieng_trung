import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Sparkles, PenTool, Keyboard, HelpCircle } from 'lucide-react';
import SpeakButton from './SpeakButton';
import WritingPracticeTab from './WritingPracticeTab';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function ProgressivePracticeTab({ unit, speechRate, onRecordMistake }) {
  const [stage, setStage] = useState('easy'); // easy | medium | hard
  const words = unit.words || [];

  // Stage 1 (Easy): 1) Listen -> Pick Hanzi, 2) Look Hanzi -> Pick Meaning
  const easyQuestions = useMemo(() => {
    const picked = shuffle(words).slice(0, 4);
    return picked.map((target, idx) => {
      const distractors = shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3);
      const isListen = idx % 2 === 0;
      return {
        id: `easy-${idx}`,
        mode: isListen ? 'listen' : 'meaning',
        target,
        prompt: isListen
          ? 'Nghe âm thanh và chọn chữ Hán đúng:'
          : `Chữ "${target.hanzi}" (${target.pinyin}) có nghĩa là gì?`,
        options: shuffle([target, ...distractors]).map((w) => ({
          value: w.id,
          label: isListen ? `${w.hanzi} (${w.pinyin})` : w.meaning,
        })),
      };
    });
  }, [words]);

  // Stage 2 (Medium): 1) Sentence Ordering, 2) Fill in the blank
  const mediumQuestions = useMemo(() => {
    const fillTargets = shuffle(words.filter((w) => w.example?.zh?.includes(w.hanzi))).slice(0, 2);
    const fills = fillTargets.map((target, idx) => {
      const distractors = shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3);
      return {
        id: `med-fill-${idx}`,
        type: 'fill',
        target,
        sentence: target.example.zh.replace(target.hanzi, '（ ____ ）'),
        translation: target.example.vi,
        options: shuffle([target, ...distractors]).map((w) => ({
          value: w.id,
          label: `${w.hanzi} (${w.pinyin})`,
        })),
      };
    });

    const orders = (unit.sentenceExercises || []).slice(0, 2).map((ex, idx) => {
      const tokensWithId = ex.tokens.map((t, i) => ({ id: `${idx}-${i}`, text: t }));
      let shuffled = shuffle(tokensWithId);
      if (ex.tokens.length > 1 && shuffled.map((t) => t.text).join('') === ex.tokens.join('')) {
        shuffled = [...shuffled.slice(1), shuffled[0]];
      }
      return {
        id: `med-ord-${idx}`,
        type: 'order',
        meaning: ex.meaning,
        speechText: ex.tokens.join(''),
        correctTokens: ex.tokens,
        shuffledTokens: shuffled,
      };
    });

    return [...orders, ...fills];
  }, [unit, words]);

  // Stage 3 (Hard): Active Recall (Vietnamese -> Type Chinese) + 4 hardest Hanzi writing
  const hardRecall = useMemo(() => {
    const ex = unit.sentenceExercises?.[0];
    if (ex) {
      return {
        vi: ex.meaning,
        zh: ex.tokens.join(''),
        py: ex.pinyin,
        hints: shuffle(ex.tokens),
      };
    }
    const w = words[0];
    return {
      vi: w?.example?.vi || w?.meaning || '',
      zh: w?.example?.zh || w?.hanzi || '',
      py: w?.example?.py || w?.pinyin || '',
      hints: Array.from(w?.example?.zh || w?.hanzi || ''),
    };
  }, [unit, words]);

  const hardestWords = useMemo(() => {
    // Pick up to 4 words with longest/most complex Hanzi
    return [...words]
      .sort((a, b) => b.hanzi.length - a.hanzi.length)
      .slice(0, 4);
  }, [words]);

  // Interactive states
  const [easyAnswers, setEasyAnswers] = useState({});
  const [medFillAnswers, setMedFillAnswers] = useState({});
  const [medOrderAnswers, setMedOrderAnswers] = useState({});
  const [recallInput, setRecallInput] = useState('');
  const [recallChecked, setRecallChecked] = useState(null); // true | false | null

  const handleEasyPick = (q, val) => {
    setEasyAnswers((prev) => ({ ...prev, [q.id]: val }));
    if (val !== q.target.id) onRecordMistake(q.target);
  };

  const handleMedFillPick = (q, val) => {
    setMedFillAnswers((prev) => ({ ...prev, [q.id]: val }));
    if (val !== q.target.id) onRecordMistake(q.target);
  };

  const handleToggleOrder = (qId, tokenObj) => {
    setMedOrderAnswers((prev) => {
      const curr = prev[qId] || [];
      const exists = curr.some((t) => t.id === tokenObj.id);
      return {
        ...prev,
        [qId]: exists ? curr.filter((t) => t.id !== tokenObj.id) : [...curr, tokenObj],
      };
    });
  };

  const handleCheckRecall = () => {
    const normalize = (s) => s.replace(/[。，！？\s.,!?]/g, '').trim();
    const ok = normalize(recallInput) === normalize(hardRecall.zh);
    setRecallChecked(ok);
  };

  return (
    <div className="space-y-6">
      {/* Difficulty Progression Bar */}
      <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl">
        {[
          { id: 'easy', label: 'Dễ: Nghe & Nghĩa', color: 'text-emerald-700' },
          { id: 'medium', label: 'TB: Ghép & Điền từ', color: 'text-amber-700' },
          { id: 'hard', label: 'Khó: Phản xạ & Viết', color: 'text-rose-700' },
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStage(st.id)}
            className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              stage === st.id
                ? `bg-white ${st.color} shadow-sm`
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* STAGE 1: EASY */}
      {stage === 'easy' && (
        <div className="space-y-4">
          {easyQuestions.map((q, idx) => {
            const picked = easyAnswers[q.id];
            const isCorrect = picked === q.target.id;
            return (
              <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-slate-900 text-sm">
                    Câu {idx + 1}: {q.prompt}
                  </div>
                  {q.mode === 'listen' && (
                    <SpeakButton text={q.target.hanzi} rate={speechRate} label="Nghe" size="sm" />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const selected = picked === opt.value;
                    let cls = 'bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-800';
                    if (picked) {
                      if (opt.value === q.target.id) cls = 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold';
                      else if (selected) cls = 'bg-rose-50 border-rose-400 text-rose-700';
                    }
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleEasyPick(q, opt.value)}
                        className={`p-3 rounded-xl border text-left text-sm transition cursor-pointer ${cls}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {picked && (
                  <div className={`text-xs font-bold flex items-center gap-1 ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span>{isCorrect ? 'Chính xác!' : `Đáp án đúng: ${q.target.hanzi} — ${q.target.meaning}`}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* STAGE 2: MEDIUM */}
      {stage === 'medium' && (
        <div className="space-y-4">
          {mediumQuestions.map((q, idx) => {
            if (q.type === 'order') {
              const built = (medOrderAnswers[q.id] || []).map((t) => t.text).join('');
              const isMatch = built === q.correctTokens.join('');
              return (
                <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-slate-900 text-sm">
                      Bài {idx + 1} (Ghép câu): {q.meaning}
                    </div>
                    <SpeakButton text={q.speechText} rate={speechRate} label="Nghe gợi ý" size="sm" />
                  </div>
                  <div className="min-h-[48px] p-3 rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 flex flex-wrap gap-2">
                    {(medOrderAnswers[q.id] || []).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleToggleOrder(q.id, t)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-hanzi font-bold text-base cursor-pointer"
                      >
                        {t.text}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {q.shuffledTokens.map((t) => {
                      const used = (medOrderAnswers[q.id] || []).some((x) => x.id === t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={used}
                          onClick={() => handleToggleOrder(q.id, t)}
                          className={`px-3 py-1.5 rounded-lg border font-hanzi font-bold text-base ${
                            used ? 'bg-slate-100 text-slate-300 border-slate-200' : 'bg-white hover:bg-indigo-50 border-slate-300 cursor-pointer'
                          }`}
                        >
                          {t.text}
                        </button>
                      );
                    })}
                  </div>
                  {built.length > 0 && isMatch && (
                    <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Hoàn hảo!
                    </div>
                  )}
                </div>
              );
            }

            const picked = medFillAnswers[q.id];
            const isCorrect = picked === q.target.id;
            return (
              <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="font-bold text-slate-900 text-sm">
                  Bài {idx + 1} (Điền từ vào chỗ trống):
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-hanzi text-lg font-bold text-slate-900">{q.sentence}</div>
                  <div className="text-xs text-slate-500 mt-1">{q.translation}</div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const selected = picked === opt.value;
                    let cls = 'bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-800';
                    if (picked) {
                      if (opt.value === q.target.id) cls = 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold';
                      else if (selected) cls = 'bg-rose-50 border-rose-400 text-rose-700';
                    }
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleMedFillPick(q, opt.value)}
                        className={`p-3 rounded-xl border text-left text-sm transition cursor-pointer ${cls}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {picked && (
                  <div className={`text-xs font-bold flex items-center gap-1 ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span>{isCorrect ? 'Chính xác!' : `Đáp án: ${q.target.hanzi}`}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* STAGE 3: HARD (Active Chinese typing + HanziWriter) */}
      {stage === 'hard' && (
        <div className="space-y-6">
          {/* Active Recall Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
                <Keyboard className="w-3.5 h-3.5" />
                Phản xạ chủ động (Việt → Trung)
              </div>
              <SpeakButton text={hardRecall.zh} rate={speechRate} label="Nghe mẫu" size="sm" />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 font-semibold">Hãy viết câu tiếng Trung cho nghĩa sau:</div>
              <div className="text-base font-extrabold text-slate-900 mt-1">{hardRecall.vi}</div>
            </div>

            <input
              type="text"
              value={recallInput}
              onChange={(e) => {
                setRecallInput(e.target.value);
                setRecallChecked(null);
              }}
              placeholder="Gõ chữ Hán hoặc bấm các từ gợi ý bên dưới..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-indigo-500 focus:outline-none font-hanzi text-lg"
            />

            {/* Keyboard word hints */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5" /> Gợi ý:
              </span>
              {hardRecall.hints.map((tok, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setRecallInput((prev) => prev + tok);
                    setRecallChecked(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-800 font-hanzi font-bold text-sm cursor-pointer"
                >
                  {tok}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setRecallInput('');
                  setRecallChecked(null);
                }}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                Xóa
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCheckRecall}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
              >
                Kiểm tra câu
              </button>
              {recallChecked !== null && (
                <span className={`text-xs font-bold flex items-center gap-1 ${recallChecked ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {recallChecked ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Chính xác! ({hardRecall.py})
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" /> Đáp án: {hardRecall.zh} ({hardRecall.py})
                    </>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* HanziWriter for 4 hardest words */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <PenTool className="w-4 h-4 text-indigo-600" />
              <span>Tập viết {hardestWords.length} từ trọng tâm của Unit (HanziWriter Offline)</span>
            </div>
            <WritingPracticeTab words={hardestWords} speechRate={speechRate} />
          </div>
        </div>
      )}
    </div>
  );
}
