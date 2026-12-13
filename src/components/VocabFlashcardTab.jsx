import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Layers,
  List,
  BookmarkPlus,
  Headphones,
  Square,
} from 'lucide-react';
import SpeakButton from './SpeakButton';
import ColoredPinyin from './ColoredPinyin';
import { speakChinese } from '../utils/speech';

export default function VocabFlashcardTab({ words, speechRate, onRateWord }) {
  const [viewMode, setViewMode] = useState('card'); // card | list
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [passiveListening, setPassiveListening] = useState(false);
  const timerRef = useRef(null);

  const current = words[index];

  // Hands-free passive listening: speaks current word, auto-advances after 3 seconds
  useEffect(() => {
    if (!passiveListening || words.length === 0) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const activeWord = words[index];
    speakChinese(activeWord.hanzi, speechRate);

    timerRef.current = setTimeout(() => {
      setFlipped(false);
      setIndex((prev) => (prev + 1) % words.length);
    }, 3000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [passiveListening, index, words, speechRate]);

  const togglePassiveListening = () => {
    if (passiveListening) {
      setPassiveListening(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      setFlipped(false);
      setPassiveListening(true);
    }
  };

  const handleNext = () => {
    setFlipped(false);
    setIndex((prev) => (prev + 1) % words.length);
  };

  const handlePrev = () => {
    setFlipped(false);
    setIndex((prev) => (prev - 1 + words.length) % words.length);
  };

  const handleQuickSrs = (quality) => {
    onRateWord(current, quality);
    handleNext();
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher & Passive Listening */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-slate-600 font-medium">
          Từ vựng Unit: <span className="font-bold text-slate-900">{words.length} từ</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePassiveListening}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              passiveListening
                ? 'bg-rose-600 text-white border-rose-600 animate-pulse shadow-sm'
                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
            }`}
          >
            {passiveListening ? <Square className="w-3.5 h-3.5 fill-current" /> : <Headphones className="w-3.5 h-3.5" />}
            <span>{passiveListening ? `Đang nghe (${index + 1}/${words.length})` : 'Nghe toàn bộ từ vựng (3s)'}</span>
          </button>

          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'card' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Flashcard
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Danh sách
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'card' ? (
        <div className="space-y-4">
          {/* Card Progress */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Thẻ {index + 1} / {words.length}</span>
            <span className="flex items-center gap-2">
              <span className="tone-1 font-semibold">ˉ Thanh 1</span>
              <span className="tone-2 font-semibold">ˊ Thanh 2</span>
              <span className="tone-3 font-semibold">ˇ Thanh 3</span>
              <span className="tone-4 font-semibold">ˋ Thanh 4</span>
            </span>
          </div>

          {/* Flip Card */}
          <div
            onClick={() => setFlipped(!flipped)}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={`relative w-full min-h-[320px] transition-transform duration-500 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col items-center justify-center text-center">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                  Chạm để xem nghĩa & chiết tự
                </div>
                <div className="font-hanzi text-5xl sm:text-7xl font-bold text-slate-900 mb-3 text-center break-words max-w-full">
                  {current.hanzi}
                </div>
                <ColoredPinyin pinyin={current.pinyin} className="text-2xl font-bold mb-5" />
                <SpeakButton
                  text={current.hanzi}
                  rate={speechRate}
                  label="Nghe phát âm"
                  size="md"
                />
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-white rounded-3xl border-2 border-indigo-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-hanzi text-3xl font-bold text-slate-900">{current.hanzi}</span>
                        <ColoredPinyin pinyin={current.pinyin} className="text-lg font-bold" />
                      </div>
                      <div className="text-xl font-extrabold text-indigo-700 mt-1">{current.meaning}</div>
                    </div>
                    <SpeakButton text={current.hanzi} rate={speechRate} size="sm" />
                  </div>

                  {/* Chiết tự & Bộ thủ */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                    <div className="text-xs font-bold text-amber-800">
                      Bộ thủ cấu tạo: <span className="font-hanzi">{current.radicals}</span>
                    </div>
                    <div className="text-xs text-slate-700 leading-relaxed">{current.etymology}</div>
                  </div>

                  {/* Ví dụ */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-hanzi text-base font-bold text-slate-900">{current.example.zh}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{current.example.py}</div>
                      <div className="text-xs font-medium text-slate-700 mt-0.5">{current.example.vi}</div>
                    </div>
                    <SpeakButton text={current.example.zh} rate={speechRate} label="Câu" size="sm" />
                  </div>
                </div>

                <div className="text-center text-[11px] text-slate-400 pt-2">
                  Chạm lại thẻ để lật mặt trước
                </div>
              </div>
            </div>
          </div>

          {/* Controls & Quick SRS */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setFlipped(!flipped)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                Lật thẻ
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <BookmarkPlus className="w-3.5 h-3.5" /> Lưu SRS:
              </span>
              <button
                type="button"
                onClick={() => handleQuickSrs(0)}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 cursor-pointer"
              >
                Chưa nhớ
              </button>
              <button
                type="button"
                onClick={() => handleQuickSrs(2)}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 cursor-pointer"
              >
                Đã nhớ
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* List View */
        <div className="grid grid-cols-1 gap-3">
          {words.map((w, idx) => (
            <div
              key={w.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                  <span className="font-hanzi text-2xl font-bold text-slate-900">{w.hanzi}</span>
                  <ColoredPinyin pinyin={w.pinyin} className="text-base font-bold" />
                  <span className="text-sm font-bold text-indigo-700">— {w.meaning}</span>
                </div>
                <div className="text-xs text-slate-500">
                  <span className="font-semibold text-amber-700">Bộ thủ:</span> {w.radicals} • {w.etymology}
                </div>
                <div className="text-xs text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg inline-block mt-1">
                  <span className="font-hanzi font-semibold">{w.example.zh}</span> ({w.example.py}) — {w.example.vi}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <SpeakButton text={w.hanzi} rate={speechRate} label="Từ" size="sm" />
                <SpeakButton text={w.example.zh} rate={speechRate} label="Câu" size="sm" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
