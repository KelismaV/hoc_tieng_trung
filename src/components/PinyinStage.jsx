import { useState } from 'react';
import { ArrowLeft, CheckCircle2, XCircle, Sparkles, Music, BookOpen, HelpCircle } from 'lucide-react';
import { speakChinese } from '../utils/speech';
import { pinyinAudioMap, PINYIN_COMBINATION_ROWS, getAudioCharForPinyin } from '../data/pinyin';
import SpeakButton from './SpeakButton';
import ColoredPinyin from './ColoredPinyin';

const TONE_SVG_PATHS = {
  1: 'M 10 20 L 90 20',
  2: 'M 10 65 L 90 20',
  3: 'M 10 45 L 45 75 L 90 30',
  4: 'M 10 18 L 90 75',
  5: 'M 35 50 L 65 50',
};

const TONE_COLORS = {
  1: '#e11d48',
  2: '#d97706',
  3: '#059669',
  4: '#2563eb',
  5: '#64748b',
};

export default function PinyinStage({ data, speechRate, onBack, onCompleteStage }) {
  const [tab, setTab] = useState('chart'); // chart | tones | sandhi | quiz
  const [chartTab, setChartTab] = useState('initials'); // initials | finals | combo
  const [selectedSound, setSelectedSound] = useState(data.initials[0]);
  const [finalFilter, setFinalFilter] = useState('Tất cả');
  const [selectedCombo, setSelectedCombo] = useState(null); // { syllable, hanzi }

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const handleSelectSound = (item) => {
    setSelectedSound(item);
    const audioChar = getAudioCharForPinyin(item.symbol);
    speakChinese(audioChar, speechRate);
  };

  const handleSelectCombo = (syllable, hanzi) => {
    setSelectedCombo({ syllable, hanzi });
    speakChinese(hanzi, speechRate);
  };

  const finalGroups = ['Tất cả', 'Đơn', 'Kép', 'Mũi', 'Đặc biệt'];
  const filteredFinals =
    finalFilter === 'Tất cả'
      ? data.finals
      : data.finals.filter((f) => f.group === finalFilter);

  const handleSelectOption = (qId, val) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    const correctCount = data.quiz.filter((q) => quizAnswers[q.id] === q.answer).length;
    const score = Math.round((correctCount / data.quiz.length) * 100);
    if (score >= 60) {
      onCompleteStage('pinyin-u1', score, 40);
    }
  };

  const handleRetryQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const correctCount = data.quiz.filter((q) => quizAnswers[q.id] === q.answer).length;
  const scorePercent = Math.round((correctCount / data.quiz.length) * 100);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Về lộ trình"
            title="Về lộ trình"
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Chặng 0 • Nhập môn</span>
            <h1 className="text-xl font-extrabold text-slate-900">{data.title}</h1>
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        {[
          { id: 'chart', label: 'Bảng Pinyin', icon: BookOpen },
          { id: 'tones', label: '4 Thanh điệu', icon: Music },
          { id: 'sandhi', label: 'Biến điệu', icon: Sparkles },
          { id: 'quiz', label: 'Kiểm tra Chặng 0', icon: HelpCircle },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 min-w-[130px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold transition cursor-pointer ${
                active
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PINYIN CHART (3 independent sub-tabs: Thanh mẫu / Vận mẫu / Bảng ghép vần) */}
      {tab === 'chart' && (
        <div className="space-y-5">
          {/* Sub-tabs inside Bảng Pinyin */}
          <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setChartTab('initials');
                setSelectedSound(data.initials[0]);
              }}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                chartTab === 'initials'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Thanh mẫu (23)
            </button>
            <button
              type="button"
              onClick={() => {
                setChartTab('finals');
                setSelectedSound(data.finals[0]);
              }}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                chartTab === 'finals'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vận mẫu (24)
            </button>
            <button
              type="button"
              onClick={() => setChartTab('combo')}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                chartTab === 'combo'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bảng ghép vần
            </button>
          </div>

          {/* Selected Sound Inspector (for Initials & Finals) */}
          {chartTab !== 'combo' && selectedSound && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white border border-amber-200 shadow-sm flex flex-col items-center justify-center shrink-0">
                  <span className="text-2xl font-extrabold text-amber-600">{selectedSound.symbol}</span>
                  {selectedSound.ipa && (
                    <span className="text-[11px] text-slate-400 font-mono">{selectedSound.ipa}</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">
                      Âm đọc chuẩn: {pinyinAudioMap[selectedSound.symbol]?.reading || selectedSound.symbol}
                    </span>
                    {selectedSound.group && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                        Vận mẫu {selectedSound.group}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 mt-1">
                    {pinyinAudioMap[selectedSound.symbol]?.vietHint || selectedSound.tip}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedSound.tip}</p>
                </div>
              </div>
              <SpeakButton
                text={getAudioCharForPinyin(selectedSound.symbol)}
                rate={speechRate}
                label="Nghe âm chuẩn"
                size="lg"
                className="shrink-0"
              />
            </div>
          )}

          {/* SUB-TAB 1: 23 INITIALS (No pre-combined final on tiles!) */}
          {chartTab === 'initials' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="font-bold text-slate-900">Bảng Thanh mẫu (23 phụ âm đầu)</h2>
                <span className="text-xs text-slate-500">Chạm từng thanh mẫu để nghe phát âm chuẩn & xem khẩu hình</span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
                {data.initials.map((item) => {
                  const isSelected = selectedSound?.symbol === item.symbol;
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => handleSelectSound(item)}
                      className={`py-4 px-2 rounded-xl border text-center transition cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-slate-50 hover:bg-amber-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      <div className="text-xl font-extrabold">{item.symbol}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 2: 24 FINALS (No pre-combined initial on tiles!) */}
          {chartTab === 'finals' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900">Bảng Vận mẫu (24 nguyên âm & vần)</h2>
                <div className="flex flex-wrap gap-1.5">
                  {finalGroups.map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setFinalFilter(grp)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        finalFilter === grp
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
                {filteredFinals.map((item) => {
                  const isSelected = selectedSound?.symbol === item.symbol;
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => handleSelectSound(item)}
                      className={`py-4 px-2 rounded-xl border text-center transition cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-slate-50 hover:bg-amber-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      <div className="text-xl font-extrabold">{item.symbol}</div>
                      <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-amber-100' : 'text-slate-400'}`}>
                        {item.group}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 3: FULL PINYIN COMBINATION CHART */}
          {chartTab === 'combo' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-900">Bảng ghép vần Pinyin (Tra cứu)</h2>
                  <p className="text-xs text-slate-500">Chạm vào bất kỳ âm tiết nào để nghe phát âm chuẩn.</p>
                </div>
                {selectedCombo && (
                  <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                    Đang đọc: {selectedCombo.syllable} ({selectedCombo.hanzi})
                  </div>
                )}
              </div>

              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {PINYIN_COMBINATION_ROWS.map((row) => (
                  <div
                    key={row.initial}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-2.5"
                  >
                    <div className="w-10 h-10 rounded-lg bg-slate-900 text-white font-extrabold flex items-center justify-center shrink-0 text-sm">
                      {row.initial}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(row.syllables).map(([fin, hanzi]) => {
                        const syl = `${row.initial}${fin}`;
                        const active = selectedCombo?.syllable === syl;
                        return (
                          <button
                            key={syl}
                            type="button"
                            onClick={() => handleSelectCombo(syl, hanzi)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
                              active
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'bg-white hover:bg-amber-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            {syl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TONES */}
      {tab === 'tones' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.tones.map((t) => (
            <div
              key={t.tone}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full mb-1.5"
                    style={{
                      backgroundColor: `${TONE_COLORS[t.tone]}15`,
                      color: TONE_COLORS[t.tone],
                    }}
                  >
                    {t.contour}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">{t.name}</h3>
                  <p className="text-sm text-slate-600 mt-1">{t.description}</p>
                </div>
                <svg viewBox="0 0 100 90" className="w-20 h-16 bg-slate-50 rounded-xl border border-slate-100 shrink-0">
                  <line x1="8" y1="20" x2="92" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="8" y1="50" x2="92" y2="50" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="8" y1="75" x2="92" y2="75" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <path
                    d={TONE_SVG_PATHS[t.tone]}
                    fill="none"
                    stroke={TONE_COLORS[t.tone]}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                {t.examples.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => speakChinese(ex.hanzi, speechRate)}
                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 text-center transition cursor-pointer group"
                  >
                    <div className="font-hanzi text-xl font-bold text-slate-900 group-hover:text-indigo-700">
                      {ex.hanzi}
                    </div>
                    <div className="text-xs font-semibold">
                      <ColoredPinyin pinyin={ex.pinyin} className="text-xs justify-center" />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{ex.meaning}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: TONE SANDHI */}
      {tab === 'sandhi' && (
        <div className="space-y-4">
          {data.toneSandhi.map((rule) => (
            <div key={rule.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{rule.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{rule.rule}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {rule.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-hanzi text-2xl font-bold text-slate-900">{ex.hanzi}</div>
                      <div className="text-xs text-slate-400 line-through">{ex.writtenPinyin}</div>
                      <div className="text-sm font-bold text-emerald-700">
                        → <ColoredPinyin pinyin={ex.spokenPinyin} className="text-sm" />
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{ex.meaning}</div>
                    </div>
                    <SpeakButton text={ex.hanzi} rate={speechRate} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: STAGE 0 QUIZ */}
      {tab === 'quiz' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6">
          <div>
            <h2 className="font-bold text-slate-900 text-lg">Kiểm tra Phát âm & Biến điệu</h2>
            <p className="text-sm text-slate-500">Đạt từ 60% trở lên để hoàn thành Chặng 0 và nhận +40 XP.</p>
          </div>

          <div className="space-y-5">
            {data.quiz.map((q, idx) => {
              const selected = quizAnswers[q.id];
              const isCorrect = selected === q.answer;
              return (
                <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="font-semibold text-slate-900 text-sm">
                      Câu {idx + 1}: {q.prompt}
                    </div>
                    {q.speechText && (
                      <SpeakButton text={q.speechText} rate={speechRate} label="Nghe" size="sm" />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const isPicked = selected === opt.value;
                      let btnStyle = 'bg-white border-slate-200 hover:border-amber-400 text-slate-800';
                      if (quizSubmitted) {
                        if (opt.value === q.answer) {
                          btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold';
                        } else if (isPicked) {
                          btnStyle = 'bg-rose-50 border-rose-400 text-rose-700';
                        }
                      } else if (isPicked) {
                        btnStyle = 'bg-amber-50 border-amber-500 text-amber-900 font-bold';
                      }

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSelectOption(q.id, opt.value)}
                          className={`p-3 rounded-xl border text-left text-sm transition cursor-pointer ${btnStyle}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {quizSubmitted && (
                    <div
                      className={`text-xs flex items-start gap-1.5 pt-1 ${
                        isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!quizSubmitted ? (
            <button
              type="button"
              disabled={Object.keys(quizAnswers).length < data.quiz.length}
              onClick={handleSubmitQuiz}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold transition cursor-pointer"
            >
              Nộp bài kiểm tra ({Object.keys(quizAnswers).length}/{data.quiz.length})
            </button>
          ) : (
            <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-base">
                  Kết quả: {correctCount}/{data.quiz.length} câu đúng ({scorePercent}%)
                </div>
                <div className="text-xs text-slate-300">
                  {scorePercent >= 60
                    ? 'Tuyệt vời! Bạn đã hoàn thành Chặng 0 (+40 XP).'
                    : 'Bạn cần đạt ít nhất 60% để qua bài. Hãy thử lại nhé!'}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleRetryQuiz}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold cursor-pointer"
                >
                  Làm lại
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-sm font-bold cursor-pointer"
                >
                  Về lộ trình
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
